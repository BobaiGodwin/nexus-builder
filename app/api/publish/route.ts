import { put } from "@vercel/blob";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
const allowedTypes = new Set(["heading", "paragraph", "button", "image", "section"]);

function validImageSource(value: unknown) {
  if (typeof value !== "string" || value.length > 3_100_000) return false;
  if (!value) return true;
  if (value.startsWith("data:image/")) return /^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i.test(value);
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || typeof body.slug !== "string" ||
      !/^[a-z0-9]{8,32}$/i.test(body.slug) || typeof body.siteName !== "string" ||
      body.siteName.length > 100 || !Array.isArray(body.pages) ||
      body.pages.length < 1 || body.pages.length > 30) {
      return NextResponse.json({ error: "Invalid website data." }, { status: 400 });
    }

    const pages = body.pages.map((page: any) => {
      if (!page || typeof page.id !== "string" || typeof page.name !== "string" ||
        page.name.length > 60 || !Array.isArray(page.blocks) ||
        page.blocks.length < 1 || page.blocks.length > 100) {
        throw new Error("Invalid page data.");
      }

      const blocks = page.blocks.map((block: any) => {
        if (!block || !Number.isFinite(block.id) || !allowedTypes.has(block.type) ||
          typeof block.label !== "string" || block.label.length > 2000 ||
          (block.type === "image" && !validImageSource(block.src ?? "")) ||
          (block.type === "section" && (!block.data || typeof block.data !== "object" ||
            JSON.stringify(block.data).length > 500_000))) {
          throw new Error("Invalid page element.");
        }
        const style = block.style && typeof block.style === "object" ? block.style : {};
        return {
          id: block.id,
          type: block.type,
          label: block.label,
          src: block.type === "image" ? (block.src ?? "") : undefined,
          data: block.type === "section" ? block.data : undefined,
          style: {
            color: typeof style.color === "string" && /^#[0-9a-f]{3,8}$/i.test(style.color) ? style.color : undefined,
            backgroundColor: typeof style.backgroundColor === "string" && /^#[0-9a-f]{3,8}$/i.test(style.backgroundColor) ? style.backgroundColor : undefined,
            fontSize: Number.isFinite(style.fontSize) ? Math.min(96, Math.max(8, style.fontSize)) : undefined,
            textAlign: ["left", "center", "right"].includes(style.textAlign) ? style.textAlign : "center",
            padding: Number.isFinite(style.padding) ? Math.min(64, Math.max(0, style.padding)) : 8,
          },
        };
      });
      return {
        id: page.id.slice(0, 80),
        name: page.name.trim(),
        slug: typeof page.slug === "string" ? page.slug.slice(0, 120) : undefined,
        blocks,
      };
    });

    const payload = JSON.stringify({
      siteName: body.siteName.trim(),
      pages,
      publishedAt: new Date().toISOString(),
    });
    if (payload.length > 3_500_000) {
      return NextResponse.json({ error: "This website is too large to publish. Reduce image sizes and try again." }, { status: 413 });
    }

    const blob = await put("sites/" + body.slug + ".json", payload, {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
      cacheControlMaxAge: 60,
    });
    return NextResponse.json({ slug: body.slug, url: blob.url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Publishing failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
