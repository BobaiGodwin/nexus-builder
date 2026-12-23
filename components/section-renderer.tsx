"use client";

import React from "react";

type Data = Record<string, any>;

function Value({ value }: { value: any }) {
  if (value == null || typeof value === "boolean") return null;
  if (typeof value === "string" || typeof value === "number") return <span>{String(value)}</span>;
  if (Array.isArray(value)) return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{value.map((item, i) => <article key={i} className="rounded-xl border border-slate-200 bg-white p-5 text-slate-800 shadow-sm"><Value value={item} /></article>)}</div>;
  if (typeof value !== "object") return null;
  const title = value.title || value.name || value.heading || value.label || value.logo;
  const body = value.description || value.text || value.body || value.quote || value.content;
  const image = value.image || value.imageUrl || value.src;
  const href = value.href || value.link;
  return <div className="space-y-3">
    {image && typeof image === "string" && /^https?:\/\//i.test(image) && <img src={image} alt={title || "Section image"} className="max-h-72 w-full rounded-lg object-cover transition-transform duration-500 hover:scale-[1.02]" />}
    {title && <h3 className="text-xl font-semibold">{title}</h3>}
    {body && <p className="whitespace-pre-line leading-7 opacity-80">{body}</p>}
    {href && typeof href === "string" && /^(https?:|mailto:|tel:|#)/i.test(href) && <a href={href} className="inline-flex rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">{value.label || "Learn more"}</a>}
    {Object.entries(value).filter(([key, item]) => !["title","name","heading","label","logo","description","text","body","quote","content","image","imageUrl","src","href","link","url","alt"].includes(key) && item != null && typeof item !== "boolean").map(([key, item]) => <div key={key} className="text-sm"><Value value={item} /></div>)}
  </div>;
}

export function SectionRenderer({ section, siteName }: { section: Data; siteName?: string }) {
  const type = String(section?.type || "content").toLowerCase();
  const content: Data = section?.content && typeof section.content === "object" ? section.content : {};
  const theme = section?.theme || {};
  const primary = theme.primaryColor || "#171717";
  const accent = content.accentColor || theme.accentColor || "#4f46e5";
  const background = section?.style?.backgroundColor || content.background || theme.backgroundColor || "#ffffff";
  const foreground = content.textColor || theme.textColor || "#171717";
  const heading = content.heading || content.title || content.headline || content.logo || siteName || type;
  const description = content.description || content.subtitle || content.text || content.tagline || "";
  const image = content.image || content.imageUrl || "";
  const listKey = ["projects", "items", "steps", "stats", "socialLinks"].find((key) => Array.isArray(content[key]));
  const primaryButton = content.primaryButton;
  const secondaryButton = content.secondaryButton;

  return <section id={section.id || undefined} className="w-full px-6 py-14 sm:px-10 sm:py-20" style={{ backgroundColor: background, color: foreground, fontFamily: theme.fontFamily || undefined }}>
    {type === "navbar" ? <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-5"><strong className="text-xl">{content.logo || heading}</strong><nav className="flex flex-wrap items-center gap-5 text-sm">{(content.links || []).map((item: any, i: number) => <a key={i} href={item.href || "#"} className="hover:opacity-60">{item.label || item.title}</a>)}{content.cta && <a href="#contact" className="rounded-full px-4 py-2 text-white" style={{ backgroundColor: accent }}>{content.cta}</a>}</nav></div>
    : type === "hero" ? <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-2"><div className="space-y-6"><p className="text-xs font-bold uppercase tracking-[.2em]" style={{ color: accent }}>{content.eyebrow}</p><h1 className="text-4xl font-bold leading-tight sm:text-6xl" style={{ color: primary }}>{heading}</h1><p className="text-lg leading-8 opacity-80">{description}</p><div className="flex flex-wrap gap-3">{primaryButton && <a href={primaryButton.href || "#contact"} className="rounded-full px-6 py-3 text-sm font-semibold text-white" style={{ backgroundColor: accent }}>{primaryButton.label || "Get started"}</a>}{secondaryButton && <a href={secondaryButton.href || "#contact"} className="rounded-full border px-6 py-3 text-sm font-semibold">{secondaryButton.label || "Learn more"}</a>}</div></div>{image && <img src={image} alt={content.imageAlt || heading} className="max-h-[480px] w-full rounded-2xl object-cover" />}</div>
    : type === "marquee" ? <div className="nexus-marquee overflow-hidden whitespace-nowrap text-center text-lg font-bold tracking-widest"><span>{content.text || heading}</span></div>
    : <div className="mx-auto max-w-6xl space-y-8"><div className="mx-auto max-w-3xl space-y-4 text-center"><p className="text-xs font-bold uppercase tracking-[.2em]" style={{ color: accent }}>{content.eyebrow}</p><h2 className="text-3xl font-bold sm:text-4xl" style={{ color: primary }}>{heading}</h2>{description && <p className="leading-8 opacity-75">{description}</p>}</div>{image && <img src={image} alt={content.imageAlt || heading} className="mx-auto max-h-96 w-full rounded-2xl object-cover" />}{listKey && <Value value={content[listKey]} />}<div className="mx-auto max-w-3xl text-center"><Value value={Object.fromEntries(Object.entries(content).filter(([key, value]) => !["projects","items","steps","stats","socialLinks","links","heading","title","headline","logo","description","subtitle","text","tagline","eyebrow","image","imageUrl","imageAlt","background","textColor","accentColor","layout","style"].includes(key) && value != null && typeof value !== "boolean"))} /></div>{type === "footer" && <p className="pt-6 text-center text-xs opacity-60">{content.copyright || ""}</p>}</div>}
  </section>;
}
