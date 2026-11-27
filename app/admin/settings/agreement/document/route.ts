import { sellerContext } from "@/lib/seller-products/server";
import { privateHeaders } from "@/lib/auth/seller-route";
import { runWorkspaceOperation, workspaceError, workspaceFailure } from "@/lib/seller-workspace/server";
import { isObject } from "@/lib/seller-workspace/validation";

export async function GET(request: Request) {
  const version = new URL(request.url).searchParams.get("version");
  if (version && !["current", "previous"].includes(version)) return workspaceError(400, "Unknown agreement version");
  const context = await sellerContext();
  if (context instanceof Response) return context;
  try {
    const current = await runWorkspaceOperation("currentAgreement", {}, undefined, context.token, context.id);
    const published = isObject(current) && isObject(current.currentPublished) ? current.currentPublished : null;
    let id: unknown = published?.id;
    if (version === "previous") {
      const accepted = await runWorkspaceOperation("acceptedAgreements", {}, undefined, context.token, context.id);
      const previousId = published?.previousVersionId;
      id = Array.isArray(accepted) ? accepted.filter(isObject).find(row => row.agreementVersionId === previousId)?.agreementVersionId : undefined;
    }
    if (!Number.isSafeInteger(id) || Number(id) <= 0) return workspaceError(404, "The service has not supplied this agreement document.");
    return new Response(null, { status: 307, headers: { ...privateHeaders, Location: `/api/seller/export?kind=agreementPdf&id=${id}` } });
  } catch (error) { return workspaceFailure(error); }
}
