import { list } from "@vercel/blob";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SectionRenderer } from "../../../components/section-renderer";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  if (!/^[a-z0-9]{8,32}$/i.test(params.slug)) return {};
  try {
    const pathname = "sites/" + params.slug + ".json";
    const { blobs } = await list({ prefix: pathname, limit: 1 });
    const blob = blobs.find((item) => item.pathname === pathname);
    if (!blob) return {};
    const response = await fetch(blob.url, { cache: "no-store" });
    if (!response.ok) return {};
    const site = await response.json();
    const firstSection = site.pages?.flatMap((page: any) => page.blocks || []).find((block: any) => block.type === "section");
    const seo = firstSection?.data?.siteMeta?.seo || {};
    return {
      title: typeof seo.title === "string" ? seo.title : site.siteName,
      description: typeof seo.description === "string" ? seo.description : undefined,
      keywords: Array.isArray(seo.keywords) ? seo.keywords.filter((item: unknown) => typeof item === "string") : undefined,
    };
  } catch { return {}; }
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
type SitePage = { id: string; name: string; blocks: Block[] };

export default async function PublishedSite({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams?: { page?: string };
}) {
  if (!/^[a-z0-9]{8,32}$/i.test(params.slug)) notFound();

  const pathname = "sites/" + params.slug + ".json";
  const { blobs } = await list({ prefix: pathname, limit: 1...[truncated]                  {page.name}
                </a>
              ))}
            </nav>
          )}
        </div>
      </header>}
      <section className="mx-auto flex min-h-[75vh] max-w-5xl flex-col items-center px-5 py-16 sm:py-24">
        <div className="w-full max-w-3xl space-y-5">
          {activePage.blocks.map((block) => {
            const style = {
              color: block.style?.color,
              backgroundColor: block.style?.backgroundColor,
              fontSize: block.style?.fontSize,
              textAlign: block.style?.textAlign ?? "center" as const,
              padding: block.style?.padding ?? 8,
            };
            if (block.type === "section") return <div key={block.id} className="-mx-5 w-[calc(100%+2.5rem)] text-left"><SectionRenderer section={block.data ?? { type: "about", content: { title: block.label } }} siteName={site.siteName} /></div>;
            if (block.type === "heading") return <h1 key={block.id} style={style} className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">{block.label}</h1>;
            if (block.type === "paragraph") return <p key={block.id} style={style} className="mx-auto max-w-2xl text-base leading-7 text-slate-600">{block.label}</p>;
            if (block.type === "button") return <div key={block.id} className="text-center" style={{ padding: style.padding }}><span style={{ color: block.style?.color ?? "#fff", backgroundColor: block.style?.backgroundColor ?? "#4338ca", fontSize: block.style?.fontSize }} className="inline-flex rounded-lg px-6 py-3 font-semibold">{block.label}</span></div>;
            if (block.type === "image") return block.src ? <img key={block.id} src={block.src} alt={block.label} style={{ backgroundColor: block.style?.backgroundColor }} className="mx-auto max-h-[520px] w-full rounded-xl object-cover" /> : null;
            return null;
          })}
        </div>
      </section>
      <footer className="border-t border-slate-100 px-5 py-5 text-center text-xs tex...[truncated]