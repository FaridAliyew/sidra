import { agreementPdf } from "../../../_components/seller-agreement-model";

export function GET(request: Request) {
  const version = new URL(request.url).searchParams.get("version");
  if (version && !["current", "previous"].includes(version)) return new Response("Unknown agreement version", { status: 400 });
  return new Response(agreementPdf(version === "previous" ? "previous" : "current"), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="sidra-sample-agreement-${version === "previous" ? "v2.1" : "v2.3"}.pdf"`, "Cache-Control": "no-store" } });
}
