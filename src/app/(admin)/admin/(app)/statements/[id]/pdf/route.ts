import { requireAdmin } from "@/lib/auth/dal";
import { statementPdfResponse } from "@/lib/statements/pdf-download";

export async function GET(_request: Request, ctx: RouteContext<"/admin/statements/[id]/pdf">) {
  await requireAdmin();
  const { id } = await ctx.params;
  return statementPdfResponse(id);
}
