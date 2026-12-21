import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { idSchema } from "@/lib/validation/properties";

/**
 * Streams a statement's stored PDF. The row is read with the signed-in user's client first,
 * so RLS decides who may have it (an admin, or the owner once it's issued); only then is
 * the private file fetched with the secret key. Anything else is a plain 404.
 */
export async function statementPdfResponse(id: string): Promise<Response> {
  const notFound = new Response("Not found", { status: 404 });
  if (!idSchema.safeParse(id).success) return notFound;
  const supabase = await createClient();
  const { data } = await supabase.from("statements").select("pdf_path, number").eq("id", id).neq("status", "draft").maybeSingle();
  if (!data?.pdf_path) return notFound;

  const { data: file, error } = await createAdminClient().storage.from("statements").download(data.pdf_path);
  if (error || !file) {
    console.error("statement pdf download failed", error?.name);
    return notFound;
  }
  return new Response(file, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="PlaceKeeper-${data.number}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
