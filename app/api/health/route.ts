export function GET() {
  return Response.json({ status: "ok", mode: "mock", emailEnabled: false });
}
