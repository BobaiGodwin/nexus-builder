import { list } from "@vercel/blob";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SectionRenderer } from "../../../components/section-renderer";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function loadSite(slug: string) {
  const pathname = "sites/" + slug + ".json";
  const { blobs } = await list({ prefix: pathname, limit: 1 });
  const blob = blobs.find((item) => item.pathname === pathname);
  if (!blob) return null;
  const response = await fetch(blob.url, { cache: "no-store" });
  if (!response.ok) return null;
  return await response.json();
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  if (!/^[a-z0-9]{8,32}$/i.test(params.slug)) return {};
  try {
    const site = await loadSite(params.slug);
    const firstSection = site?.pages?.flatMap((page: any) => page.blocks || []).find((block: any) => block.type === "section");
    const seo = firstSection?.data?.siteMeta?.seo || {};
    return {
      title: typeof seo.title === "string" ? seo.title : site?.siteName,
      description: typeof seo.description === "string" ? seo.description : undefined,
      keywords: Array.isArray(seo.keywords) ? seo.keywords.filter((item: unknown) => typeof item === "string") : undefined,
    };
  } catch {
    return {};
  }
}

type Block = {
  id: number;
  type: "heading" | "paragraph" | "button" | "image" | "section";
  label: string;
  src?: string;
  data?: Record<string, any>;
  style?: {
    color?: string;
    backgroundColor?: string;
    fontSize?: number;
    textAlign?: "left" | "center" | "right";
    padding?: number;
  };
};
type SitePage = { id: string; name: string; slug?: string; blocks: Block[] };

export default async function PublishedSite({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams?: { page?: string };
}) {
  if (!/^[a-z0-9]{8,32}$/i.test(params.slug)) notFound();
  let site: { siteName: string; pages: SitePage[] };
  try {
    const loaded = await loadSite(params.slug);
    if (!loaded?.pages?.length) notFound();
    site = loaded;
  } catch {
    notFound();
  }

  const activePage = site.pages.find((item) => item.id === searchParams?.page) ?? site.pages[0];
  const hasNavbar = activePage.blocks.some((block) => block.type === "section" && block.data?.type === "navbar");

  return (
    <main className="min-h-screen scroll-smooth bg-white text-slate-900">
      {(site.pages.length > 1 || !hasNavbar) && <header className="border-b border-slate-200 px-5 py-4">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <a href={"/site/" + params.slug} className="text-lg font-bold tracking-tight">{site.siteName || "Untitled website"}</a>
          {site.pages.length > 1 && <nav aria-label="Website navigation" className="flex flex-wrap gap-2">
            {site.pages.map((page) => <a key={page.id} href={"/site/" + params.slug + "?page=" + encodeURIComponent(page.id)}
              className={"rounded-lg px-3 py-2 text-sm font-medium " + (page.id === activePage.id ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50")}>
              {page.name}
            </a>)}
          </nav>}
        </div>
      </header>}
      <div className="min-h-[75vh]">
        {activePage.blocks.map((block) => {
          const style = {
            color: block.style?.color,
            backgroundColor: block.style?.backgroundColor,
            fontSize: block.style?.fontSize,
            textAlign: block.style?.textAlign ?? "center" as const,
            padding: block.style?.padding ?? 8,
          };
          if (block.type === "section") return <SectionRenderer key={block.id} section={block.data ?? { type: "about", content: { heading: block.label } }} siteName={site.siteName} />;
          if (block.type === "heading") return <div key={block.id} className="mx-auto max-w-5xl px-6 py-8"><h1 style={style} className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">{block.label}</h1></div>;
          if (block.type === "paragraph") return <div key={block.id} className="mx-auto max-w-5xl px-6 py-4"><p style={style} className="max-w-2xl text-base leading-7 text-slate-600">{block.label}</p></div>;
          if (block.type === "button") return <div key={block.id} className="px-6 py-4 text-center" style={{ padding: style.padding }}><span style={{ color: block.style?.color ?? "#fff", backgroundColor: block.style?.backgroundColor ?? "#4338ca", fontSize: block.style?.fontSize }} className="inline-flex rounded-lg px-6 py-3 font-semibold">{block.label}</span></div>;
          if (block.type === "image") return block.src ? <img key={block.id} src={block.src} alt={block.label} style={{ backgroundColor: block.style?.backgroundColor }} className="mx-auto max-h-[520px] w-full object-cover" /> : null;
          return null;
        })}
      </div>
      <footer className="border-t border-slate-100 px-5 py-5 text-center text-xs text-slate-400">Published with Nexus Builder</footer>
    </main>
  );
}
