import { list } from "@vercel/blob";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Block = {
  id: number;
  type: "heading" | "paragraph" | "button" | "image";
  label: string;
  src?: string;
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
  const { blobs } = await list({ prefix: pathname, limit: 1 });
  const blob = blobs.find((item) => item.pathname === pathname);
  if (!blob) notFound();

  let site: { siteName: string; pages: SitePage[] };
  try {
    const response = await fetch(blob.url, { cache: "no-store" });
    if (!response.ok) notFound();
    site = await response.json();
  } catch {
    notFound();
  }
  if (!site.pages?.length) notFound();

  const activePage = site.pages.find((item) => item.id === searchParams?.page) ?? site.pages[0];

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <header className="border-b border-slate-200 px-5 py-4">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <a href={"/site/" + params.slug} className="text-lg font-bold tracking-tight">{site.siteName || "Untitled website"}</a>
          {site.pages.length > 1 && (
            <nav aria-label="Website navigation" className="flex flex-wrap gap-2">
              {site.pages.map((page) => (
                <a key={page.id} href={"/site/" + params.slug + "?page=" + encodeURIComponent(page.id)}
                  className={"rounded-lg px-3 py-2 text-sm font-medium " + (page.id === activePage.id ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50")}>
                  {page.name}
                </a>
              ))}
            </nav>
          )}
        </div>
      </header>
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
            if (block.type === "heading") return <h1 key={block.id} style={style} className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">{block.label}</h1>;
            if (block.type === "paragraph") return <p key={block.id} style={style} className="mx-auto max-w-2xl text-base leading-7 text-slate-600">{block.label}</p>;
            if (block.type === "button") return <div key={block.id} className="text-center" style={{ padding: style.padding }}><span style={{ color: block.style?.color ?? "#fff", backgroundColor: block.style?.backgroundColor ?? "#4338ca", fontSize: block.style?.fontSize }} className="inline-flex rounded-lg px-6 py-3 font-semibold">{block.label}</span></div>;
            if (block.type === "image") return block.src ? <img key={block.id} src={block.src} alt={block.label} style={{ backgroundColor: block.style?.backgroundColor }} className="mx-auto max-h-[520px] w-full rounded-xl object-cover" /> : null;
            return null;
          })}
        </div>
      </section>
      <footer className="border-t border-slate-100 px-5 py-5 text-center text-xs text-slate-400">Published with Nexus Builder</footer>
    </main>
  );
}
