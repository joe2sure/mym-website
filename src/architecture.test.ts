import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * Executable architecture rules. They guard the modular-monolith structure so it cannot erode as the code grows
 * (the same boundaries are also enforced at edit time by ESLint).
 */
const SRC = fileURLToPath(new URL(".", import.meta.url));

type Source = { path: string; layer: string; module: string | null; text: string };

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
}

const sources: Source[] = walk(SRC)
  .filter((f) => /\.(ts|tsx)$/.test(f))
  .map((f) => ({ f, rel: relative(SRC, f).split(sep) }))
  .filter(({ rel }) => !rel.includes("__tests__") && rel[0] !== "test" && !/\.test\.tsx?$/.test(rel.at(-1)!))
  .map(({ f, rel }) => ({ path: rel.join("/"), layer: rel[0], module: rel[0] === "modules" ? rel[1] : null, text: readFileSync(f, "utf8") }));

const importsOf = (s: Source): string[] => [...s.text.matchAll(/(?:from|import)\s+["']([^"']+)["']/g)].map((m) => m[1]);
const offenders = (list: string[]) => list.sort();

describe("architecture", () => {
  it("finds the source tree (guards against this test silently checking nothing)", () => {
    expect(sources.length).toBeGreaterThan(50);
    expect(new Set(sources.map((s) => s.layer))).toEqual(new Set(["app", "core", "modules", "store"]));
  });

  it("core is the bottom layer: it never imports modules, the store or app", () => {
    const bad = sources
      .filter((s) => s.layer === "core")
      .flatMap((s) => importsOf(s).filter((i) => /^@\/(modules|store|app)(\/|$)/.test(i)).map((i) => `${s.path} → ${i}`));
    expect(offenders(bad)).toEqual([]);
  });

  it("modules are consumed only through their public entry (@/modules/<name>), and use relative paths internally", () => {
    const bad = sources.flatMap((s) =>
      importsOf(s)
        .filter((i) => /^@\/modules\/[\w-]+\/.+/.test(i))
        .map((i) => `${s.path} → ${i}`),
    );
    expect(offenders(bad)).toEqual([]);
  });

  it("every module has a public entry (index.ts)", () => {
    const mods = new Set(sources.filter((s) => s.module).map((s) => s.module!));
    const withIndex = new Set(sources.filter((s) => s.module && s.path === `modules/${s.module}/index.ts`).map((s) => s.module!));
    expect([...mods].filter((m) => !withIndex.has(m)).sort()).toEqual([]);
  });

  it("modules form an acyclic dependency graph (type-only imports don't count)", () => {
    const graph = new Map<string, Set<string>>();
    for (const s of sources.filter((x) => x.module)) {
      const deps = graph.get(s.module!) ?? new Set<string>();
      for (const m of s.text.matchAll(/import\s+(type\s+)?([\s\S]*?)\s+from\s+["']@\/modules\/([\w-]+)["']/g)) {
        const [, typeKeyword, clause, target] = m;
        if (target === s.module || typeKeyword) continue;
        const named = clause.match(/\{([^}]*)\}/)?.[1];
        const onlyTypeNames = named !== undefined && clause.replace(/\{[^}]*\}/, "").replace(/[\s,]/g, "") === "" && named.split(",").filter((n) => n.trim()).every((n) => n.trim().startsWith("type "));
        if (!onlyTypeNames) deps.add(target);
      }
      graph.set(s.module!, deps);
    }

    const cycles: string[] = [];
    const state = new Map<string, 1 | 2>();
    const visit = (node: string, trail: string[]) => {
      state.set(node, 1);
      for (const next of graph.get(node) ?? []) {
        if (state.get(next) === 1) cycles.push([...trail, node, next].join(" → "));
        else if (!state.has(next)) visit(next, [...trail, node]);
      }
      state.set(node, 2);
    };
    for (const node of graph.keys()) if (!state.has(node)) visit(node, []);
    expect(cycles).toEqual([]);
  });

  it("only the auth and visits modules touch browser storage", () => {
    const bad = sources.filter((s) => /\b(localStorage|sessionStorage)\b/.test(s.text) && !(s.module === "auth" || s.module === "visits")).map((s) => s.path);
    expect(offenders(bad)).toEqual([]);
  });

  it("network access goes through the RTK Query base query: no direct fetch() outside core/api", () => {
    const bad = sources.filter((s) => /(?<![\w.])fetch\(/.test(s.text) && !s.path.startsWith("core/api/")).map((s) => s.path);
    expect(offenders(bad)).toEqual([]);
  });

  it("configuration is read in one place: process.env only appears in core/config/env.ts", () => {
    const bad = sources.filter((s) => /process\.env/.test(s.text) && s.path !== "core/config/env.ts").map((s) => s.path);
    expect(offenders(bad)).toEqual([]);
  });
});
