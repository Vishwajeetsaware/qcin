import { NextResponse } from "next/server";
import { buildFile } from "@/lib/bh-files";
import { PRODUCTS } from "@/lib/business-helper";
import { ownerDb } from "@/lib/owner";

export const runtime = "nodejs";

// Paid downloads only: the order (found by its secret token) must be verified as paid AND include the requested file.
export async function GET(req: Request) {
  const u = new URL(req.url), token = u.searchParams.get("t") ?? "", file = u.searchParams.get("f") ?? "";
  if (!/^[a-f0-9]{64}$/.test(token)) return new NextResponse("Not found", { status: 404 });
  const { data: o } = await ownerDb().from("bh_orders").select("item_id,status").eq("access_token", token).maybeSingle();
  const product = PRODUCTS.find((p) => p.id === o?.item_id);
  if (!o || o.status !== "paid" || !product?.files.includes(file)) return new NextResponse("Not available", { status: 403 });
  const f = buildFile(file, product.id === "starter-bundle");
  if (!f) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(new Uint8Array(f.body), {
    headers: { "Content-Type": f.type, "Content-Disposition": `attachment; filename="${file}"`, "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
  });
}
