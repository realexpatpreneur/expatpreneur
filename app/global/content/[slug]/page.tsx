import { redirect } from "next/navigation";

// Pages are edited in the page builder now.
export default async function OldEditor({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  redirect(`/builder/${slug}`);
}
