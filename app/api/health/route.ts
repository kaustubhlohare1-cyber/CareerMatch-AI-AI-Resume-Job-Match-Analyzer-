import { liveEnabled } from "../../../lib/analysis";

export function GET() {
  return Response.json({ status: "ok", mode: liveEnabled() ? "live" : "mock", emailEnabled: false }, {
    headers: { "Cache-Control": "no-store" },
  });
}
