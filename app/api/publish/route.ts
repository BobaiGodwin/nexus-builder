import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
export const runtime = "nodejs";
const allowedTypes = new Set(["heading", "paragraph", "button", "image", "section"]);
function validImageSource(value: unknown) {
  if (typeof value !== "string" || value.length > 3_100_000) return false;
  if (!value) return true;
  if (value.startsWith("data:image/")) return /^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i.test(value);
  try { const url = new URL(value); return url.protocol === "https:" || url.protocol === "http:"; } catch { return false; }
}
export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || typeof body.slug !== "string" || !/^[a-z0-9]{8,32}$/i.test(body.slug) ||
      typeof body.siteName !== "string" || body.siteName.length > 100 || !Array.isArray(body.pages) || body.pages.length < 1 || body.pages.length > 30) {
      return NextResponse.json({ error: "Invalid website data." }, { status: 400 });
    }
    const pages = body.pages.map((page: any) => {
      if (!page || typeof page.id !== "string" || typeof page.name !== "string" || page.name.length > 60 ||
        !Array.isArray(page.blocks) || page.blocks.length > 100) throw new Error("Invalid page data.");
      return { id: page.id.slice(0, 80), name: page.name.trim(), slug: typeof page.slug === "string" ? page.slug.slice(0, 120) : undefined, blocks: page.blocks.map((block: any) => {
        if (!block || !Number.isFinite(block.id) || !allowedTypes.has(block.type) || typeof block.label !== "string" || block.label.length > 2000 ||
          (block.type === "image" && !validImageSource(block.src ?? "")) ||
          (block.type === "section" && (!block.data || typeof block.data !== "object" || JSON.stringify(block.data).length > 500_000))) throw new Error("Invalid page element.");
        const style = block.style && typeof block.style === "object" ? block.style : {};
        return {...[truncated]