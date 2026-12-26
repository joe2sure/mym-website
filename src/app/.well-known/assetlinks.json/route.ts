import { env } from "../../../core/config/env";
import { assetLinks } from "../../../modules/app-links";

export const dynamic = "force-dynamic";

export const GET = () => Response.json(assetLinks(env.app.androidPackageName, env.app.androidCertFingerprints));

