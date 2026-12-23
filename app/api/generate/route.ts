import { NextResponse } from "next/server";
import { z } from "zod";
export const runtime = "nodejs";
export const maxDuration = 60;

const blockSchema = z.object({
  type: z.enum(["heading", "paragraph", "button", "image"]),
  label: z.string().min(1).max(700),
  style: z.object({
    color: z.string().regex(/^#[0-9a-f]{3,8}$/i).nullable().optional(),
    backgroundColor: z.string().regex(/^#[0-9a-f]{3,8}$/i).nullable().optional(),
    fontSize: z.number().int().min(8).max(72).nullable().optional(),
    textAlign: z.enum(["left", "center", "right"]).nullable().optional(),
    padding: z.number().int().min(0).max(48).nullable().optional(),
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

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "OpenAI API is not configured. Add OPENAI_API_KEY to the Vercel project environment variables." }, { status: 503 });
    }

    const model = process.env.OPENAI_MODEL || "gpt-6-luna";
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        max_output_tokens: 5000,
        store: false,
        input: [
          {
            role: "system",
            content: `You are the website designer and copywriter inside Nexus Builder, a drag-and-drop website editor. Create polished, useful website content from the user's brief. Return a complete website as structured pages and blocks.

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
- Use the current website name as context when it is meaningful, but improve it if the brief suggests a better name.`
          },
          {
            role: "user",
            content: `Current website name: ${currentSiteName || "Untitled website"}

Website brief:
${prompt}

Generate the website now.`
          }
        ],
        text: {
          format: {
            type: "json_schema",
            name: "nexus_builder_website",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              properties: {
                siteName: { type: "string" },
                pages: {
                  type: "array",
                  minItems: 1,
                  maxItems: 6,
                  items: {
                    type: "object",
                    additionalProperties: false,
                    properties: {
                      name: { type: "string" },
                      blocks: {
                        type: "array",
                        minItems: 1,
                        maxItems: 14,
                        items: {
                          type: "object",
                          additionalProperties: false,
                          properties: {
                            type: { type: "string", enum: ["heading", "paragraph", "button", "image"] },
                            label: { type: "string" },
                            style: {
                              anyOf: [
                                { type: "null" },
                                {
                                  type: "object",
                                  additionalProperties: false,
                                  properties: {
                                    color: { anyOf: [{ type: "string", pattern: "^#[0-9a-fA-F]{3,8}$" }, { type: "null" }] },
                                    backgroundColor: { anyOf: [{ type: "string", pattern: "^#[0-9a-fA-F]{3,8}$" }, { type: "null" }] },
                                    fontSize: { anyOf: [{ type: "integer", minimum: 8, maximum: 72 }, { type: "null" }] },
                                    textAlign: { anyOf: [{ type: "string", enum: ["left", "center", "right"] }, { type: "null" }] },
                                    padding: { anyOf: [{ type: "integer", minimum: 0, maximum: 48 }, { type: "null" }] }
                                  },
                                  required: ["color", "backgroundColor", "fontSize", "textAlign", "padding"]
                                }
                              ]
                            }
                          },
                          required: ["type", "label", "style"]
                        }
                      }
                    },
                    required: ["name", "blocks"]
                  }
                }
              },
              required: ["siteName", "pages"]
            }
          }
        }
      }),
      signal: AbortSignal.timeout(55_000),
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      const providerMessage = errorBody?.error?.message || `OpenAI API request failed with status ${response.status}`;
      console.error("Nexus Builder OpenAI request failed:", String(providerMessage).slice(0, 300));
      if (response.status === 401 || response.status === 403) {
        return NextResponse.json({ error: "OpenAI rejected the API key. Check that the key is valid and belongs to a project with API access." }, { status: 503 });
      }
      if (response.status === 429) {
        return NextResponse.json({ error: "OpenAI API quota or rate limit reached. Check your API billing and usage limits." }, { status: 429 });
      }
      if (response.status === 400) {
        return NextResponse.json({ error: "OpenAI could not process this generation request. Try a shorter or clearer website description." }, { status: 400 });
      }
      return NextResponse.json({ error: "OpenAI could not generate the website right now. Please try again." }, { status: 502 });
    }

    const result = await response.json();
    const generatedText = result.output
      ?.flatMap((item: { content?: Array<{ type?: string; text?: string }> }) => item.content || [])
      .find((item: { type?: string }) => item.type === "output_text")?.text;

    if (!generatedText) {
      return NextResponse.json({ error: "OpenAI returned no website content. Try again with a more specific description." }, { status: 502 });
    }

    let output: z.infer<typeof websiteSchema>;
    try {
      output = websiteSchema.parse(JSON.parse(generatedText));
    } catch {
      return NextResponse.json({ error: "OpenAI returned an invalid website structure. Please try again." }, { status: 502 });
    }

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
          style: block.style ? Object.fromEntries(Object.entries(block.style).filter(([, value]) => value !== null)) : undefined,
        })),
      })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown OpenAI generation error";
    console.error("Nexus Builder AI generation failed:", message.slice(0, 300));
    if (/timeout|aborted/i.test(message)) {
      return NextResponse.json({ error: "Website generation took too long. Try a shorter description." }, { status: 504 });
    }
    return NextResponse.json({ error: "AI generation failed. Please try again." }, { status: 502 });
  }
}
