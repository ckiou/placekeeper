import { requireOwner } from "@/lib/auth/dal";
import { statementPdfResponse } from "@/lib/statements/pdf-download";

export async function GET(_request: Request, ctx: RouteContext<"/portal/statements/[id]/pdf">) {
  await requireOwner();
  const { id } = await ctx.params;
  return statementPdfResponse(id);
}
