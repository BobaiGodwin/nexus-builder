import React from "react";

type AnyRecord = Record<string, any>;
const pick = (obj: AnyRecord, keys: string[]) => {
  for (const key of keys) if (typeof obj?.[key] === "string" && obj[key].trim()) return obj[key];
  return "";
};
const titleCase = (value: string) => value.replace(/([A-Z])/g, " $1").replace(/[-_]/g, " ").replace(/^./, (s) => s.toUpperCase());

function TextValue({ value }: { value: any }) {
  if (value == null || typeof value === "boolean") return null;
  if (typeof value === "string" || typeof value === "number") return <span>{String(value)}</span>;
  if (Array.isArray(value)) return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{value.map((item, i) => <div key={i} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><TextValue value={item} /></div>)}</div>;
  if (typeof value === "object") {
    const image = pick(value, ["image", "imageUrl", "image_url", "src"]);
    const heading = pick(value, ["title", "name", "heading", "label"]);
    const description = pick(value, ["description", "text", "body", "quote", "content", "subtitle"]);
    const link = pick(value, ["href", "link"]);
    return <div className="space-y-3">
      {image && /^https?:\/\//i.test(image) && <img src={image} alt={heading || "Section image"} className="max-h-72 w-full rounded-lg object-cover transition-transform duration-500 hover:scale-[1.02]" />}
      {heading && <h3 className="text-xl font-semibold">{heading}</h3>}
      {description && <p className="whitespace-pre-line leading-7 opacity-80">{description}</p>}
      {link && /^(https?:|mailto:|tel:|#)/i.test(link) && <a href={link} className="inline-flex rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Learn more</a>}
      {Object.entries(value).filter(([key, val]) => !["image","imageUrl","image_url","src","url","title","name","heading","label","description","text","body","quote","content","subtitle","href","link"].includes(key) && val != null && typeof val !== "boolean")...[truncated]  }
  return null;
}

export function SectionRenderer({ section, siteName }: { section: AnyRecord; siteName?: string }) {
  const type = String(section?.type || "content").toLowerCase();
  const content = section?.content && typeof section.content === "object" ? section.content : section;
  const theme = section?.theme || {};
  const primary = theme.primaryColor || theme.primary || "#172554";
  const accent = content.accentColor || theme.accentColor || theme.accent || "#4f46e5";
  const background = section?.style?.backgroundColor || content.background || theme.backgroundColor || theme.background || "#ffffff";
  const foreground = content.textColor || theme.textColor || theme.text || "#172033";
  const title = pick(content, ["title", "heading", "headline", "name", "logo"]) || (type === "navbar" ? siteName : titleCase(type));
  const subtitle = pick(content, ["subtitle", "subheading", "description", "tagline", "text", "intro"]);
  const image = pick(content, ["image", "imageUrl", "image_url", "src"]);
  const cta = pick(content, ["buttonText", "ctaText", "button", "cta", "action"]);
  const primaryButton = content.primaryButton && typeof content.primaryButton === "object" ? content.primaryButton : null;
  const secondaryButton = content.secondaryButton && typeof content.secondaryButton === "object" ? content.secondaryButton : null;
  const listData = Object.entries(content).find(([key, value]) => Array.isArray(value) && !["links"].includes(key));
  const isDark = ["hero", "footer", "contact"].includes(type);
  return <section id={section.id || undefined} className="w-full overflow-hidden px-6 py-14 sm:px-10 sm:py-20" style={{ backgroundColor: background, color: foreground, fontFamily: theme.fontFamily || undefined }}>
    {type === "navbar" ? <div id={section.id || undefined} className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4"><strong className="text-xl">{title || siteName}</strong><div className="flex flex-wrap items-center gap-4 text-sm"...[truncated]  </section>;
}
