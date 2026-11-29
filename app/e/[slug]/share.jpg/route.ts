import sharp from "sharp";
import { shareCard } from "@/lib/share-card";

// The preview card for a shared public event, as a JPEG small enough for
// WhatsApp (about 100 KB rather than 1.4 MB as PNG).
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const png = Buffer.from(await (await shareCard(slug)).arrayBuffer());
  const jpeg = await sharp(png).jpeg({ quality: 76, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
