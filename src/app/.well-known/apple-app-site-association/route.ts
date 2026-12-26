import { env } from "../../../core/config/env";
import { appleAppSiteAssociation } from "../../../modules/app-links";
// import { env } from "@/core/config/env";
// import { appleAppSiteAssociation } from "@/modules/app-links";



export const dynamic = "force-dynamic";

export const GET = () => Response.json(appleAppSiteAssociation(env.app.appleTeamId, env.app.appleBundleId));
