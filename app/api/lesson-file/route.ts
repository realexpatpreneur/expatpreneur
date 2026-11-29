import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isPdf, type Attachment } from "@/lib/course";

// Hands out a lesson's stored file, only to somebody the lesson is open
// to. When the course does not allow downloads, only a PDF is served,
// only to the reader inside the lesson, and never as a download: opening
// this address directly is refused.
export async function GET(req: NextRequest) {
  const lessonId = req.nextUrl.searchParams.get("lesson") ?? "";
  const index = Number(req.nextUrl.searchParams.get("i") ?? "-1");
  const wantsDownload = req.nextUrl.searchParams.get("download") === "1";
  if (!/^[0-9a-f-]{36}$/.test(lessonId) || !(index >= 0)) {
    return new NextResponse("Not found", { status: 404 });
  }

  // The reader's own session decides whether the lesson is theirs to see.
  const supabase = await createClient();
  const { data: lesson } = await supabase
    .from("lessons")
    .select("id, course_id, attachments")
    .eq("id", lessonId)
    .maybeSingle();
  if (!lesson) return new NextResponse("Not found", { status: 404 });

  const file = ((lesson.attachments ?? []) as Attachment[])[index];
  if (!file?.path) return new NextResponse("Not found", { status: 404 });

  const { data: course } = await supabase
    .from("courses")
    .select("allow_downloads")
    .eq("id", lesson.course_id)
    .maybeSingle();
  const allowed = Boolean(course?.allow_downloads);

  if (!allowed) {
    const fromReader = req.headers.get("x-ep-reader") === "1";
    if (!isPdf(file) || !fromReader || wantsDownload) {
      return new NextResponse("The educator keeps this file to read inside the lesson.", { status: 403 });
    }
  }

  const admin = createAdminClient();
  const { data: blob, error } = await admin.storage.from("course-files").download(file.path);
  if (error || !blob) return new NextResponse("Not found", { status: 404 });

  const safeName = file.name.replace(/[^\w.\- ]+/g, "_");
  return new NextResponse(blob.stream(), {
    headers: {
      "Content-Type": isPdf(file) ? "application/pdf" : blob.type || "application/octet-stream",
      "Content-Disposition": `${allowed && wantsDownload ? "attachment" : "inline"}; filename="${safeName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}
