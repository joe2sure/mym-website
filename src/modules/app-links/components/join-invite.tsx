"use client";

import { useState } from "react";
import { AppPage } from "./app-page";

const button = "block w-full rounded-full px-6 py-3 text-sm font-semibold";

/** Seen when an invite link is tapped and the app did not open by itself. */
export function JoinInvite({ code, androidUrl, iosUrl }: { code: string | null; androidUrl: string; iosUrl: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code!);
      setCopied(true);
    } catch {
      setCopied(false); // the code is on screen, so it can still be typed
    }
  };

  return (
    <AppPage title="You're invited">
      {code ? (
        <>
          <p>Your invite code is</p>
          <p className="my-4 break-all rounded-2xl border border-black/10 bg-white px-4 py-5 font-mono text-2xl tracking-widest text-[var(--ink-text)]">{code}</p>
          <div className="space-y-3">
            <a href={`mym://join?ref=${code}`} className={`${button} bg-[var(--ink)] text-[var(--paper-text)]`}>Open in the app</a>
            <button type="button" onClick={copy} className={`${button} border border-black/15 text-[var(--ink-text)]`}>
              {copied ? "Copied" : "Copy code"}
            </button>
          </div>
          <p className="mt-6">Don&apos;t have the app yet? Install it, then enter this code when you sign up.</p>
        </>
      ) : (
        <p>This invite link has no valid code. Ask your friend to send it again.</p>
      )}
      {(androidUrl || iosUrl) && (
        <div className="mt-4 space-y-3">
          {androidUrl && <a href={androidUrl} className={`${button} bg-[var(--flame)] text-white`}>Get it for Android</a>}
          {iosUrl && <a href={iosUrl} className={`${button} bg-[var(--flame)] text-white`}>Get it for iPhone</a>}
        </div>
      )}
    </AppPage>
  );
}
