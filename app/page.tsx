"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { SectionRenderer } from "../components/section-renderer";

type BlockType = "heading" | "paragraph" | "button" | "image" | "section";
type BlockStyle = { color?: string; backgroundColor?: string; fontSize?: number; textAlign?: "left" | "center" | "right"; padding?: number };
type Block = { id: number; type: BlockType; label: string; style?: BlockStyle; src?: string; data?: Record<string, any> };
type DragPayload = { kind: "new"; type: BlockType } | { kind: "move"; id: number };
type Device = "desktop" | "tablet" | "mobile";
type SitePage = { id: string; name: string; slug?: string; blocks: Block[] };
type SavedProject = { version: 2; siteName: string; blocks: Block[]; pages: SitePage[]; activePageId: string; updatedAt: string };
type LibraryProject = SavedProject & { id: string };
const LIBRARY_KEY = "nexus-builder:projects:v1";
const ACTIVE_KEY = "nexus-builder:active-project:v1";
const STORAGE_KEY = "nexus-builder:project:v1";

const starters: Array<{ type: BlockType; label: string; icon: string }> = [
  { type: "heading", label: "Heading", icon: "T" },
  { type: "paragraph", label: "Paragraph", icon: "¶" },
  { type: "button", label: "Button", icon: "↗" },
  { type: "image", label: "Image", icon: "▧" },
];
const defaults: Record<BlockType, string> = {
  heading: "A compelling headline",
  paragraph: "Add a short description to tell your story.",
  button: "Learn more",
  image: "Image placeholder",
  section: "Website section",
};

export default function Home() {
  const [blocks, setBlocks] = useState<Block[]>([
    { id: 1, type: "heading", label: "Your next big idea starts here." },
    { id: 2, type: "paragraph", label: "A clear message about what you do, who you help, and why it matters." },
    { id: 3, type: "button", label: "Get started" },
  ]);
  const [past, setPast] = useState<Block[][]>([]);
  const [future, setFuture] = useState<Block[][]>([]);
  const [selecte...[truncated]          const restoredActive = restoredPages.find((page) => page.id === (saved.version === 2 ? saved.activePageId : "page-home")) ?? restoredPages[0];
          setPages(restoredPages); setActivePageId(restoredActive.id); setBlocks(restoredActive.blocks); setSelected(restoredActive.blocks[0]?.id ?? 0);
        }
      }
      setSaveStatus("Saved locally");
    } catch {
      setSaveStatus("Local storage unavailable");
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    setSaveStatus("Saving…");
    const timer = window.setTimeout(() => {
      try {
        const syncedPages = pages.map((page) => page.id === activePageId ? { ...page, blocks } : page);
        const project: SavedProject = { version: 2, siteName, blocks, pages: syncedPages, activePageId, updatedAt: new Date().toISOString() };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
        window.localStorage.setItem(ACTIVE_KEY, projectId);
        setProjects((current) => {
          const entry: LibraryProject = { ...project, id: projectId };
          const next = [entry, ...current.filter((item) => item.id !== projectId)];
          window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(next));
          return next;
        });
        setSaveStatus("Saved locally");
      } catch {
        setSaveStatus("Could not save locally");
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [blocks, siteName, hydrated, projectId, pages, activePageId]);

  useEffect(() => { if (hydrated) setPublishedSlug(window.localStorage.getItem("nexus-builder:published:" + projectId) ?? ""); }, [projectId, hydrated]);

  function buildChatGPTPrompt() {
    const brief = prompt.trim();
    const currentPages = pages.map((page) => {
      const currentBlocks = page.id === activePageId ? blocks : page.blocks;
      const richSections = currentBlocks.filter((block) => block.type === "section").map((block) => block.data);
   ...[truncated]- Image fields may contain public HTTP(S) URLs when the user provides them or when they are genuinely suitable public image URLs. Never invent an image URL; use an empty string or omit the field if unavailable.
- Do not invent testimonials, statistics, client names, addresses, contact details, certifications, or business facts. Use explicit placeholders for missing facts.
- Preserve existing pages and sections when revising a draft. Do not flatten rich sections into simple blocks.
- Legacy simple format remains accepted: pages[].blocks with heading, paragraph, button, image.
- Do not include HTML, CSS, JavaScript, scripts or event handlers.

Current website name: ${siteName || "Untitled website"}
${hasExistingDraft ? `EXISTING WEBSITE DRAFT (preserve and revise):
${JSON.stringify({ siteName, pages: currentPages })}
` : ""}
USER REQUEST:
${brief}`;
  }

  async function copyPromptAndOpenChatGPT() {
    if (prompt.trim().length < 10) {
      setNotice("Describe the website you want to create in at least 10 characters.");
      return;
    }
    const prepared = buildChatGPTPrompt();
    const chatWindow = window.open("https://chatgpt.com/", "_blank", "noopener,noreferrer");
    try {
      await navigator.clipboard.writeText(prepared);
      setNotice(chatWindow ? "Prompt copied. Paste it into the ChatGPT tab, generate the JSON, then paste the result below." : "Prompt copied, but your browser blocked the ChatGPT tab. Open chatgpt.com and paste the prompt.");
    } catch {
      setNotice("Clipboard access failed. Copy the prompt manually or allow clipboard access in your browser.");
    }
  }

  function importChatGPTWebsite() {
    try {
      let raw = chatgptOutput.trim();
      raw = raw.replace(/^\`\`\`(?:json)?\s*/i, "").replace(/\s*\`\`\`$/, "");
      const firstBrace = raw.indexOf("{");
      const lastBrace = raw.lastIndexOf("}");
      if (firstBrace < 0 || lastBrace <= firstBrace) throw new Error("No JSON object found. Paste ChatGPT's JSON response.");
   ...[truncated] ...item, theme: parsed.theme || {}, siteMeta: { responsive: parsed.responsive || {}, interactions: parsed.interactions || {}, seo: parsed.seo || {} } } } as Block;
            }
            if (!item || !allowed.includes(item.type) || typeof item.label !== "string" || !item.label.trim()) throw new Error("A block has an unsupported type or missing text.");
            const existingImage = item.type === "image" ? existingPage?.blocks.find((existing) => existing.type === "image" && existing.label.trim() === item.label.trim()) : undefined;
            const style = item.style && typeof item.style === "object" ? item.style : undefined;
            const safeStyle: BlockStyle | undefined = style ? {
              ...(typeof style.color === "string" && /^#[0-9a-f]{3,8}$/i.test(style.color) ? { color: style.color } : {}),
              ...(typeof style.backgroundColor === "string" && /^#[0-9a-f]{3,8}$/i.test(style.backgroundColor) ? { backgroundColor: style.backgroundColor } : {}),
              ...(Number.isInteger(style.fontSize) && style.fontSize >= 8 && style.fontSize <= 72 ? { fontSize: style.fontSize } : {}),
              ...(["left", "center", "right"].includes(style.textAlign) ? { textAlign: style.textAlign } : {}),
              ...(Number.isInteger(style.padding) && style.padding >= 0 && style.padding <= 48 ? { padding: style.padding } : {}),
            } : undefined;
            return { id, type: item.type, label: item.label.trim().slice(0, 700), style: safeStyle, ...(item.type === "image" ? { src: existingImage?.src ?? "" } : {}) } as Block;
          }),
        };
      });
      setSiteName(parsed.siteName.trim().slice(0, 80) || "Untitled website");
      setPages(importedPages);
      setActivePageId(importedPages[0].id);
      setBlocks(importedPages[0].blocks);
      setSelected(importedPages[0].blocks[0]?.id ?? 0);
      setPast([]);
      setFuture([]);
      setPreview(false);
      setChatgptOutput("");
      setPrompt("");
      const sectionCount = importedPages.reduce((total, page) => total + page.blocks.filter((block) => block.type === "section").length, 0);
      setNotice(`Imported ${importedPages.length} page${importedPages.length === 1 ? "" : "s"}${sectionCount ? ` and ${sectionCount} rich sections` : ""} from ChatGPT. Review and customize your website.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not import ChatGPT output. Check the JSON and try again.");
    }
  }

  async function publishProject() {
    if (isPublishing) return;
    setIsPublishing(true);
    const slug = publishedSlug || crypto.randomUUID().replace(/-/g, "").slice(0, 12);
    const syncedPages = pages.map((page) => page.id === activePageId ? { ...page, blocks } : page);
    try {
      const response = await fetch("/api/publish", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, siteName, pages: syncedPages }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not publish website.");
      setPublishedSlug(slug);
      window.localStorage.setItem("nexus-builder:published:" + projectId, slug);
      setNotice("Website published: " + window.location.origin + "/site/" + slug);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Publishing failed. Try again.");
    } finally { setIsPublishing(false); }
  }

  function createProject() {
    const id = `project-${Date.now()}`;
    const initialBlocks: Block[] = [
      { id: Date.now() + 1, type: "heading", label: "Your next big idea starts here." },
      { id: Date.now() + 2, type: "paragraph", label: "A clear message about what you do, who you help, and why it matters." },
      { id: Date.now() + 3, type: "button", label: "Get started" },
    ];
    const homePage: SitePage = { id: "page-hom...[truncated]    if (projectId === id) {
      if (next[0]) openProject(next[0]);
      else createProject();
    }
  }

  function switchPage(id: string) {
    const target = pages.find((page) => page.id === id);
    if (!target || id === activePageId) return;
    setPages((current) => current.map((page) => page.id === activePageId ? { ...page, blocks } : page));
    setActivePageId(id); setBlocks(target.blocks); setSelected(target.blocks[0]?.id ?? 0); setPast([]); setFuture([]);
  }

  function addPage() {
    const id = "page-" + Date.now();
    const page: SitePage = { id, name: "Page " + (pages.length + 1), blocks: [] };
    setPages((current) => [...current.map((item) => item.id === activePageId ? { ...item, blocks } : item), page]);
    setActivePageId(id); setBlocks([]); setSelected(0); setPast([]); setFuture([]);
  }

  function renamePage(id: string) {
    const page = pages.find((item) => item.id === id); if (!page) return;
    const name = window.prompt("Enter page name", page.name); if (!name || !name.trim()) return;
    setPages((current) => current.map((item) => item.id === id ? { ...item, name: name.trim() } : item));
  }

  function removePage(id: string) {
    if (pages.length <= 1) { setNotice("A website must have at least one page."); return; }
    const page = pages.find((item) => item.id === id); if (!page || !window.confirm("Delete the " + page.name + " page? This cannot be undone.")) return;
    const remaining = pages.filter((item) => item.id !== id); setPages(remaining);
    if (activePageId === id) { const next = remaining[0]; setActivePageId(next.id); setBlocks(next.blocks); setSelected(next.blocks[0]?.id ?? 0); setPast([]); setFuture([]); }
  }
  function exportProject() {
    const project: SavedProject = { version: 2, siteName, blocks, pages: pages.map((page) => page.id === activePageId ? { ...page, blocks } : page), activePageId, updatedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: "applicati...[truncated]
  const undo = useCallback(() => {
    setPast((history) => {
      if (!history.length) return history;
      const previous = history[history.length - 1];
      setFuture((redo) => [blocks, ...redo].slice(0, 50));
      setBlocks(previous);
      setPages((current) => current.map((page) => page.id === activePageId ? { ...page, blocks: previous } : page));
      setSelected((current) => previous.some((block) => block.id === current) ? current : previous[0]?.id ?? 0);
      return history.slice(0, -1);
    });
  }, [blocks, activePageId]);

  const redo = useCallback(() => {
    setFuture((history) => {
      if (!history.length) return history;
      const next = history[0];
      setPast((undoHistory) => [...undoHistory, blocks].slice(-50));
      setBlocks(next);
      setPages((current) => current.map((page) => page.id === activePageId ? { ...page, blocks: next } : page));
      setSelected((current) => next.some((block) => block.id === current) ? current : next[0]?.id ?? 0);
      return history.slice(1);
    });
  }, [blocks, activePageId]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.isContentEditable;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z" && !event.shiftKey) {
        event.preventDefault(); undo();
      } else if ((event.ctrlKey || event.metaKey) && (event.key.toLowerCase() === "y" || (event.shiftKey && event.key.toLowerCase() === "z"))) {
        event.preventDefault(); redo();
      } else if (!typing && (event.key === "Delete" || event.key === "Backspace") && activeBlock && !preview) {
        event.preventDefault(); deleteSelected();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  function addBlock(type: BlockType, index = blocks.length) {
    const...[truncated]      try {
        const parsed = new URL(src);
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new Error("Unsupported protocol");
      } catch {
        setNotice("Use a valid HTTP or HTTPS image URL.");
        return;
      }
    }
    const otherImageData = blocks.filter((block) => block.id !== id && block.src?.startsWith("data:image/")).reduce((total, block) => total + (block.src?.length ?? 0), 0);
    if (src.startsWith("data:image/") && otherImageData + src.length > 3_000_000) {
      setNotice("The combined uploaded images exceed the browser storage limit. Use smaller images or image URLs.");
      return;
    }
    const next = blocks.map((block) => block.id === id ? { ...block, src } : block);
    commitBlocks(next);
  }

  function handleImageUpload(id: number, event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { setNotice("Choose a valid image file."); event.target.value = ""; return; }
    if (file.size > 1.5 * 1024 * 1024) { setNotice("Image files must be 1.5 MB or smaller to fit browser storage."); event.target.value = ""; return; }
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === "string") { updateImageSource(id, reader.result); setNotice("Image added to this project."); } };
    reader.onerror = () => setNotice("Could not read that image file.");
    reader.readAsDataURL(file);
    event.target.value = "";
  }

  function updateBlockStyle(id: number, patch: Partial<BlockStyle>) {
    const next = blocks.map((block) => block.id === id ? { ...block, style: { ...block.style, ...patch } } : block);
    commitBlocks(next);
  }

  function updateBlock(id: number, value: string) {
    const next = blocks.map((block) => {
      if (block.id !== id) return block;
      if (block.type === "section") {
        const content = block.data?.content && typeof block.data.content === "objec...[truncated]            <label className="cursor-pointer rounded-lg border border-line px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Import<input type="file" accept="application/json,.json" onChange={importProject} className="hidden" /></label>
            <button disabled={!past.length} onClick={undo} title="Undo (Ctrl/Cmd + Z)" className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-30">↶ Undo</button>
            <button disabled={!future.length} onClick={redo} title="Redo (Ctrl/Cmd + Shift + Z)" className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-30">↷ Redo</button>
          </>}
          <button onClick={() => setPreview((value) => !value)} className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">{preview ? "Back to editor" : "Preview"}</button>
          {publishedSlug && !preview && <a href={"/site/" + publishedSlug} target="_blank" rel="noreferrer" className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-brand hover:bg-indigo-50">View live site ↗</a>}
          <button onClick={publishProject} disabled={isPublishing} className="rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-600 disabled:cursor-wait disabled:opacity-60">{isPublishing ? "Publishing…" : publishedSlug ? "Update published site" : "Publish"}</button>
        </div>
      </header>

      <div className={preview ? "grid flex-1 grid-cols-1" : "grid flex-1 grid-cols-1 lg:grid-cols-[230px_minmax(0,1fr)_280px]"}>
        {!preview && <aside className="border-b border-line bg-white p-4 lg:border-b-0 lg:border-r">
          <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Site pages</div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <div className="flex min-w-0 flex-1 flex-wrap it...[truncated]            <label className="mb-2 block text-[11px] font-semibold capitalize text-slate-600">Selected {selectedLabel}</label>
            <textarea value={activeBlock.label} onChange={(event) => updateBlock(activeBlock.id, event.target.value)} className="min-h-24 w-full rounded-lg border border-line p-3 text-xs outline-none focus:border-brand" />
            {activeBlock.type === "section" && <div className="mt-3"><label className="mb-2 block text-[10px] font-semibold text-slate-500">Section content (JSON)</label><textarea value={JSON.stringify(activeBlock.data ?? {}, null, 2)} onChange={(event) => { try { const data = JSON.parse(event.target.value); setBlocks((current) => current.map((item) => item.id === activeBlock.id ? { ...item, data } : item)); setPages((current) => current.map((page) => page.id === activePageId ? { ...page, blocks: page.blocks.map((item) => item.id === activeBlock.id ? { ...item, data } : item) } : page)); } catch { /* keep editing until valid JSON */ } }} className="min-h-56 w-full rounded-lg border border-line p-3 font-mono text-[10px] outline-none focus:border-brand" /></div>}
            {activeBlock.type === "image" && <div className="mt-3 space-y-2">
              <label className="block text-[10px] font-semibold text-slate-500">Image URL</label>
              <input type="url" value={activeBlock.src?.startsWith("data:") ? "" : activeBlock.src ?? ""} onChange={(event) => updateImageSource(activeBlock.id, event.target.value)} placeholder="https://example.com/image.jpg" className="w-full rounded-lg border border-line p-2.5 text-xs outline-none focus:border-brand" />
              <label className="block cursor-pointer rounded-lg border border-dashed border-line px-3 py-3 text-center text-[11px] font-semibold text-slate-600 hover:border-brand hover:bg-indigo-50/30">Upload image (max 1.5 MB)<input type="file" accept="image/*" onChange={(event) => handleImageUpload(activeBlock.id, event)} className="hidden" /></label>
              {activeB...[truncated]