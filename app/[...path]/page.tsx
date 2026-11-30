import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { builtPageAt, metaOf } from "@/lib/pb/pages";
import { PublicPage } from "@/components/public-page";
import { BuiltDoc } from "@/components/pb/built";

// Every page made in the page builder at an address of its own, such as
// /about-us. Addresses the site already uses never reach here.
type Params = { params: Promise<{ path: string[] }>; searchParams: Promise<Record<string, string | undefined>> };

const pathOf = (parts: string[]) => `/${parts.map((p) => decodeURIComponent(p).toLowerCase()).join("/")}`;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { path } = await params;
  const built = await builtPageAt(pathOf(path));
  if (!built) return { title: "Not found" };
  return metaOf(built.row, { title: built.row.title, alternates: { canonical: built.row.path } });
}

export default async function BuiltAddress({ params, searchParams }: Params) {
  const { path } = await params;
  const built = await builtPageAt(pathOf(path));
  if (!built) notFound();
  const query = await searchParams;
  return (
    <PublicPage>
      <BuiltDoc doc={built.doc} query={query} />
    </PublicPage>
  );
}
