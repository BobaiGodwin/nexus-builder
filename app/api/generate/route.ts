import { generateText, Output } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 60;

const blockSchema = z.object({
  type: z.enum(["heading", "paragraph", "button", "image"]),
  label: z.string().min(1).max(700),
  style: z.object({
    color: z.string().regex(/^#[0-9a-f]{3,8}$/i).optional(),
    backgroundColor: z.string().regex(/^#[0-9a-f]{3,8}$/i).optional(),
    fontSize: z.number().int().min(8).max(72).optional(),
    textAlign: z.enum(["left", "center", "right"]).optional(),
    padding: z.number().int().min(0).max(48).optional(),
  }).optional(),
});

const websiteSchema = z.object({
  siteName: z.string().min(1).max(80),
  pages: z.array(z.object({
    name: z.string().min(1).max(40),
    blocks: z.array(blockSchema).min(1).max(14),
  })).min(1).max(6),
});

const requestCounts = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") || "unknown";
  const now = Date.now();
  const current = requestCounts.get(ip);
  if (!current || current.resetAt <= now) {
    requestCounts.set(ip, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  if (current.count >= 5) return true;
  current.count += 1;
  return false;
}

export async function POST(request: Request) {
  if (isRateLimited(request)) {
    return NextResponse.json({ error: "Too many generation requests. Wait a minute and try again." }, { status: 429 });
  }

  try {
    const body = await request.json();
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    const currentSiteName = typeof body?.siteName === "string" ? body.siteName.slice(0, 80) : "";

    if (prompt.length < 10) {
      return NextResponse.json({ error: "Describe the website you want to create in at least 10 characters." }, { status: 400 });
    }
    if (prompt.length > 3000) {
      return NextResponse.json({ error: "Keep your website description under 3,000 characters." }, { status: 413 });
    }

    const { output } = await generateText({
      model: process.env.AI_GATEWAY_MODEL || "openai/gpt-5.4-mini",
      maxOutputTokens: 5000,
      maxRetries: 1,
      output: Output.object({ schema: websiteSchema }),
      system: `You are the website designer and copywriter inside Nexus Builder, a drag-and-drop website editor. Create polished, useful website content from the user's brief. Return a complete website as structured pages and blocks.

Design rules:
- Create 1 to 6 pages. Include Home and only add other pages when the brief needs them.
- Each page has 1 to 14 blocks, in the exact order they should appear.
- Use only heading, paragraph, button, and image block types.
- Write specific, persuasive, natural copy. Avoid generic filler, repeated claims, fake testimonials, invented statistics, fake addresses, fake client logos, or unsupported credentials.
- Use concise headings and paragraphs. Include clear calls to action as button blocks.
- Use image blocks only when a real visual would materially improve the page. For each image block, write a descriptive label telling the user what kind of image to add. Do not invent image URLs.
- Apply a consistent, restrained colour palette through valid hex colours. Use font sizes that suit the block type and sensible spacing. Keep text readable and use alignment deliberately.
- Make the website responsive in spirit: concise copy, clear hierarchy, and no extremely long text blocks.
- Give pages clear, short navigation names. Do not put markdown, HTML, CSS, JavaScript, or explanations in block labels.
- If the brief lacks details, make reasonable design assumptions without fabricating factual business information.
- Use the current website name as context when it is meaningful, but improve it if the brief suggests a better name.`,
      prompt: `Current website name: ${currentSiteName || "Untitled website"}

Website brief:
${prompt}

Generate the website now.`,
    });

    if (!output) {
      return NextResponse.json({ error: "The AI model did not return a usable website. Try a more specific description." }, { status: 502 });
    }

    return NextResponse.json({
      siteName: output.siteName,
      pages: output.pages.map((page) => ({
        name: page.name,
        blocks: page.blocks.map((block) => ({
          ...block,
          ...(block.type === "image" ? { src: "" } : {}),
        })),
      })),
    });
  } catch (error) {
    const statusCode = typeof error === "object" && error !== null && "statusCode" in error
      ? Number((error as { statusCode?: unknown }).statusCode)
      : 0;
    const message = error instanceof Error ? error.message : "Unknown AI generation error";
    console.error("Nexus Builder AI generation failed:", message.slice(0, 300));

    if (statusCode === 401 || /unauthorized|authentication|oidc|api.?key/i.test(message)) {
      return NextResponse.json({ error: "AI Gateway authentication is not configured. Enable Vercel OIDC for this project or add an AI Gateway API key." }, { status: 503 });
    }
    if (statusCode === 402 || /insufficient.?funds|quota_for_entity_exceeded|customer_verification_required/i.test(message)) {
      return NextResponse.json({ error: "AI Gateway credits or billing verification are required before generation can run." }, { status: 402 });
    }
    if (statusCode === 429) {
      return NextResponse.json({ error: "The AI service is receiving too many requests. Wait a moment and try again." }, { status: 429 });
    }
    return NextResponse.json({ error: "AI generation failed. Please try again." }, { status: 502 });
  }
}
