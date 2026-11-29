import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Hands out an educator's signature image, kept in a private bucket.
//   ?code=CERTIFICATE  the signature on that certificate, for anybody
//                      holding a real certificate code
//   no code            the signed-in educator's own, to preview it
// Nothing else reaches it: there is no public address for a signature.
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const supabase = await createClient();
  let path: string | null = null;
  let own = false;

  if (code) {
    if (!/^[A-Za-z0-9]{6,20}$/.test(code)) return new NextResponse("Not found", { status: 404 });
    const { data } = await supabase.rpc("certificate_lookup", { p_code: code });
    path = ((data ?? []) as { signature_path: string | null }[])[0]?.signature_path ?? null;
  } else {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return new NextResponse("Not found", { status: 404 });
    const { data } = await supabase
      .from("educator_profiles")
      .select("signature_path")
      .eq("profile_id", user.id)
      .maybeSingle();
    path = data?.signature_path ?? null;
    own = true;
  }

  if (!path) return new NextResponse("Not found", { status: 404 });

  const admin = createAdminClient();
  const { data: blob, error } = await admin.storage.from("signatures").download(path);
  if (error || !blob) return new NextResponse("Not found", { status: 404 });

  const type = /\.png$/i.test(path) ? "image/png" : /\.webp$/i.test(path) ? "image/webp" : "image/jpeg";
  return new NextResponse(blob.stream(), {
    headers: {
      "Content-Type": type,
      "Content-Disposition": "inline",
      "Cache-Control": own ? "private, no-store" : "private, max-age=600",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}
