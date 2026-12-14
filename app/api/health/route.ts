import { liveEnabled } from "../../../lib/analysis";
import { deliveryConfig } from "../../../lib/delivery";

export function GET() {
  return Response.json({ status: "ok", mode: liveEnabled() ? "live" : "mock", emailEnabled: liveEnabled() && Boolean(deliveryConfig()), publicEmail: liveEnabled() && Boolean(deliveryConfig()?.publicEmail) }, {
    headers: { "Cache-Control": "no-store" },
  });
}
