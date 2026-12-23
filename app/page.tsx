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
  const [selected, setSelected] = useState(1);
  const [siteName, setSiteName] = useState("Untitled website");
  const [prompt, setPrompt] = useState("");
  const [chatgptOutput, setChatgptOutput] = useState("");
  const [dragPayload, setDragPayload] = useState<DragPayload | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const [preview, setPreview] = useState(false);
  const [notice, setNotice] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [saveStatus, setSaveStatus] = useState("Loading project…");
  const [projects, setProjects] = useState<LibraryProject[]>([]);
  const [projectId, setProjectId] = useState("project-default");
  const [showDashboard, setShowDashboard] = useState(false);
  const [pages, setPages] = useState<SitePage[]>([{ id: "page-home", name: "Home", blocks: [] }]);
  const [activePageId, setActivePageId] = useState("page-home");
  const [publishedSlug, setPublishedSlug] = useState("");
  const [isPublishing, setIsPublishing] = useState(false);

  const activeBlock = blocks.find((block) => block.id === selected);
  const selectedLabel = useMemo(() => activeBlock?.type ?? "Nothing selected", [activeBlock]);
  const pageWidth = device === "mobile" ? "max-w-[390px]" : device === "tablet" ? "max-w-[768px]" : "max-w-5xl";

  useEffect(() => {
    try {
      const activeId = window.localStorage.getItem(ACTIVE_KEY);
      if (activeId) setProjectId(activeId);
      const libraryRaw = window.localStorage.getItem(LIBRARY_KEY);
      if (libraryRaw) {
        const library = JSON.parse(libraryRaw) as LibraryProject[];
        if (Array.isArray(library)) setProjects(library.filter((item) => item && typeof item.id === "string" && typeof item.siteName === "string" && Array.isArray(item.blocks)));
      }
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as SavedProject | { version: 1; siteName: string; blocks: Block[]; updatedAt: string };
        if ((saved.version === 1 || saved.version === 2) && typeof saved.siteName === "string" && Array.isArray(saved.blocks) &&
            saved.blocks.every((block) => Number.isFinite(block.id) &&
              ["heading", "paragraph", "button", "image", "section"].includes(block.type) &&
              typeof block.label === "string")) {
          setSiteName(saved.siteName);
          const restoredPages = saved.version === 2 && Array.isArray(saved.pages) && saved.pages.length ? saved.pages : [{ id: "page-home", name: "Home", blocks: saved.blocks }];
          const restoredActive = restoredPages.find((page) => page.id === (saved.version === 2 ? saved.activePageId : "page-home")) ?? restoredPages[0];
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
      return {
        name: page.name, slug: page.slug,
        ...(richSections.length ? { sections: richSections } : { blocks: currentBlocks.map((block) => ({
          type: block.type, label: block.label,
          ...(block.style ? { style: block.style } : {}),
          ...(block.type === "image" ? { imageStatus: block.src ? "Image already assigned; preserve this block." : "Image placeholder." } : {}),
        })) }),
      };
    });
    const hasExistingDraft = currentPages.some((page) => ("blocks" in page ? page.blocks.length : page.sections.length) > 0);
    return `You are the website architect for Nexus Builder. ${hasExistingDraft ? "The user already has a website draft. Apply the requested changes. Preserve every page, section, content field, image, theme choice and layout not explicitly changed. Return the COMPLETE revised website." : "Create a complete, polished website from the user's brief."}

Return ONLY valid JSON, without Markdown fences or commentary. Use this schema:
{
  "siteName": "Website name",
  "theme": { "primaryColor": "#172554", "accentColor": "#4f46e5", "backgroundColor": "#ffffff", "textColor": "#172033", "fontFamily": "Inter" },
  "pages": [{
    "name": "Home",
    "slug": "/",
    "sections": [
      { "type": "navbar", "content": { "title": "Brand", "links": [{ "label": "About", "href": "#about" }] } },
      { "type": "hero", "content": { "eyebrow": "Optional", "heading": "Main headline", "description": "Supporting copy", "primaryButton": { "label": "Get started", "href": "#contact" }, "image": "https://..." } },
      { "type": "marquee", "content": { "text": "Short brand statement" } },
      { "type": "portfolio", "content": { "heading": "Selected work", "projects": [{ "title": "Project name", "description": "Description", "image": "https://..." }] } },
      { "type": "about", "content": { "heading": "About", "description": "About copy" } },
      { "type": "services", "content": { "heading": "Services", "items": [{ "title": "Service", "description": "Details" }] } },
      { "type": "process", "content": { "heading": "Process", "steps": [{ "title": "Step one", "description": "Details" }] } },
      { "type": "testimonials", "content": { "heading": "Testimonials", "items": [{ "quote": "Placeholder testimonial", "name": "Client name (placeholder)" }] } },
      { "type": "contact", "content": { "heading": "Let's talk", "description": "Contact invitation" } },
      { "type": "footer", "content": { "logo": "Brand", "copyright": "Copyright notice" } }
    ]
  }]
}

Rules:
- Prefer the rich "sections" format above. Supported types: navbar, hero, marquee, portfolio, about, services, process, testimonials, contact, footer. Use 1 to 30 sections per page and 1 to 6 pages.
- Keep all meaningful content nested under each section's "content" object. Arrays such as projects, services, steps, testimonials and links must be preserved as arrays of objects.
- Theme is optional. Use valid hex colours and sensible responsive-friendly content hierarchy.
- Image fields may contain public HTTP(S) URLs when the user provides them or when genuinely suitable public image URLs exist. Never invent an image URL; omit it if unavailable.
- Do not invent testimonials, statistics, client names, addresses, contact details, certifications, or business facts. Use explicit placeholders for missing facts.
- Preserve existing pages and sections when revising a draft. Do not flatten rich sections into simple blocks.
- Legacy simple format remains accepted: pages[].blocks with heading, paragraph, button, image.
- Do not include HTML, CSS, JavaScript, scripts or event handlers.

Current website name: ${siteName || "Untitled website"}
${hasExistingDraft ? `EXISTING WEBSITE DRAFT (preserve and revise):\n${JSON.stringify({ siteName, pages: currentPages })}\n` : ""}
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
      const parsed = JSON.parse(raw.slice(firstBrace, lastBrace + 1));
      if (typeof parsed.siteName !== "string" || !Array.isArray(parsed.pages) || parsed.pages.length < 1 || parsed.pages.length > 6) {
        throw new Error("The response must contain a siteName and between 1 and 6 pages.");
      }
      const allowed = ["heading", "paragraph", "button", "image"];
      const sectionTypes = ["navbar", "hero", "marquee", "portfolio", "about", "services", "process", "testimonials", "contact", "footer"];
      const stamp = Date.now();
      const importedPages: SitePage[] = parsed.pages.map((page: any, pageIndex: number) => {
        if (!page || typeof page.name !== "string") throw new Error("Each page needs a name.");
        const isSectionPage = Array.isArray(page.sections);
        const sourceItems = isSectionPage ? page.sections : page.blocks;
        if (!Array.isArray(sourceItems) || sourceItems.length < 1 || sourceItems.length > 30) throw new Error("Each page needs between 1 and 30 blocks or sections.");
        const existingPage = pages.find((item) => item.name.trim().toLowerCase() === page.name.trim().toLowerCase());
        return {
          id: `page-${stamp}-${pageIndex}`,
          name: page.name.slice(0, 40),
          slug: typeof page.slug === "string" ? page.slug.slice(0, 120) : undefined,
          blocks: sourceItems.map((item: any, blockIndex: number) => {
            const id = stamp + pageIndex * 100 + blockIndex + 1;
            if (isSectionPage) {
              if (!item || !sectionTypes.includes(item.type) || typeof item.content !== "object" || item.content === null) throw new Error("A section has an unsupported type or invalid content. Supported sections: navbar, hero, marquee, portfolio, about, services, process, testimonials, contact, footer.");
              const label = [item.content.title, item.content.heading, item.content.headline, item.content.subtitle].find((value: any) => typeof value === "string" && value.trim()) || item.type;
              return { id, type: "section", label: String(label).slice(0, 700), data: { ...item, theme: parsed.theme || {}, siteMeta: { responsive: parsed.responsive || {}, interactions: parsed.interactions || {}, seo: parsed.seo || {} } } } as Block;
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
    const homePage: SitePage = { id: "page-home", name: "Home", blocks: initialBlocks };
    const project: LibraryProject = { id, version: 2, siteName: "Untitled website", blocks: initialBlocks, pages: [homePage], activePageId: homePage.id, updatedAt: new Date().toISOString() };
    setProjects((current) => {
      const next = [project, ...current];
      window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(next));
      return next;
    });
    setProjectId(id); window.localStorage.setItem(ACTIVE_KEY, id); setSiteName(project.siteName); setBlocks(project.blocks); setPages(project.pages); setActivePageId(project.activePageId); setPublishedSlug(""); setSelected(project.blocks[0].id);
    setPast([]); setFuture([]); setShowDashboard(false); setNotice("New project created.");
  }

  function openProject(project: LibraryProject) {
    const restoredPages = project.pages?.length ? project.pages : [{ id: "page-home", name: "Home", blocks: project.blocks }];
    const restoredPage = restoredPages.find((page) => page.id === project.activePageId) ?? restoredPages[0];
    const restoredProject = { ...project, version: 2 as const, pages: restoredPages, activePageId: restoredPage.id, blocks: restoredPage.blocks };
    setProjectId(project.id); window.localStorage.setItem(ACTIVE_KEY, project.id); setSiteName(project.siteName);
    setPages(restoredPages); setActivePageId(restoredPage.id); setBlocks(restoredPage.blocks);
    setSelected(restoredPage.blocks[0]?.id ?? 0); setPast([]); setFuture([]);
    setPublishedSlug(window.localStorage.getItem("nexus-builder:published:" + project.id) ?? "");
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(restoredProject));
    setShowDashboard(false); setNotice(`Opened ${project.siteName}.`);
  }

  function duplicateProject(project: LibraryProject) {
    const stamp = Date.now();
    const copiedPages = (project.pages?.length ? project.pages : [{ id: "page-home", name: "Home", blocks: project.blocks }]).map((page, index) => ({ ...page, id: "page-" + stamp + "-" + index, blocks: page.blocks.map((block) => ({ ...block, id: block.id + stamp })) }));
    const copiedActive = copiedPages[project.pages?.findIndex((page) => page.id === project.activePageId) ?? 0] ?? copiedPages[0];
    const copy: LibraryProject = { ...project, id: "project-" + stamp, siteName: project.siteName + " copy", pages: copiedPages, activePageId: copiedActive.id, blocks: copiedActive.blocks, updatedAt: new Date().toISOString() };
    setProjects((current) => { const next = [copy, ...current]; window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(next)); return next; });
    setNotice("Project duplicated.");
  }

  function renameProject(id: string) {
    const target = projects.find((item) => item.id === id);
    if (!target) return;
    const name = window.prompt("Enter a new project name", target.siteName);
    if (name === null || !name.trim()) return;
    setProjects((current) => { const next = current.map((item) => item.id === id ? { ...item, siteName: name.trim(), updatedAt: new Date().toISOString() } : item); window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(next)); return next; });
    if (projectId === id) setSiteName(name.trim());
  }

  function deleteProject(id: string) {
    if (!window.confirm("Delete this project from this browser? This cannot be undone.")) return;
    const next = projects.filter((item) => item.id !== id);
    setProjects(next); window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(next));
    if (projectId === id) {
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
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${(siteName || "nexus-project").trim().replace(/[^a-z0-9-_]+/gi, "-").toLowerCase() || "nexus-project"}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setNotice("Project backup downloaded.");
  }

  function importProject(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(String(reader.result)) as SavedProject;
        if (![1, 2].includes(imported.version) || typeof imported.siteName !== "string" ||
            !Array.isArray(imported.blocks) ||
            !imported.blocks.every((block) => Number.isFinite(block.id) &&
              ["heading", "paragraph", "button", "image", "section"].includes(block.type) &&
              typeof block.label === "string")) {
          throw new Error("Invalid project file");
        }
        setPast([]);
        setFuture([]);
        setSiteName(imported.siteName);
        const importedPages = imported.version === 2 && Array.isArray(imported.pages) && imported.pages.length ? imported.pages : [{ id: "page-home", name: "Home", blocks: imported.blocks }];
        const importedActive = importedPages.find((page) => page.id === (imported.version === 2 ? imported.activePageId : "page-home")) ?? importedPages[0];
        setPages(importedPages); setActivePageId(importedActive.id); setBlocks(importedActive.blocks); setSelected(importedActive.blocks[0]?.id ?? 0);
        setNotice("Project imported. It will be saved in this browser.");
      } catch {
        setNotice("That file is not a valid Nexus Builder project backup.");
      }
      event.target.value = "";
    };
    reader.onerror = () => setNotice("Could not read that project file.");
    reader.readAsText(file);
  }

  const commitBlocks = useCallback((next: Block[]) => {
    setPast((history) => [...history.slice(-49), blocks]);
    setFuture([]);
    setBlocks(next);
    setPages((current) => current.map((page) => page.id === activePageId ? { ...page, blocks: next } : page));
  }, [blocks, activePageId]);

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
    const id = Date.now() + Math.floor(Math.random() * 1000);
    const next = [...blocks];
    next.splice(index, 0, { id, type, label: defaults[type] });
    commitBlocks(next);
    setSelected(id);
  }

  function readPayload(event: React.DragEvent): DragPayload | null {
    const raw = event.dataTransfer.getData("application/x-nexus-block");
    if (raw) {
      try { return JSON.parse(raw) as DragPayload; } catch { return null; }
    }
    return dragPayload;
  }

  function handleDrop(event: React.DragEvent, index: number) {
    event.preventDefault();
    const payload = readPayload(event);
    if (!payload) return;
    if (payload.kind === "new") {
      addBlock(payload.type, index);
    } else {
      const from = blocks.findIndex((block) => block.id === payload.id);
      if (from >= 0) {
        const next = [...blocks];
        const [moving] = next.splice(from, 1);
        const target = Math.max(0, Math.min(next.length, from < index ? index - 1 : index));
        next.splice(target, 0, moving);
        commitBlocks(next);
        setSelected(moving.id);
      }
    }
    setDragPayload(null);
    setDropIndex(null);
  }

  function updateImageSource(id: number, src: string) {
    if (src && !src.startsWith("data:image/")) {
      try {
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
        const content = block.data?.content && typeof block.data.content === "object" ? block.data.content : {};
        const titleKey = ["title", "heading", "headline"].find((key) => typeof content[key] === "string") || "heading";
        return { ...block, label: value, data: { ...block.data, content: { ...content, [titleKey]: value } } };
      }
      return { ...block, label: value };
    });
    if (next.some((block, index) => block.label !== blocks[index]?.label)) commitBlocks(next);
  }

  function deleteSelected() {
    const index = blocks.findIndex((block) => block.id === selected);
    if (index < 0) return;
    const next = blocks.filter((block) => block.id !== selected);
    commitBlocks(next);
    setSelected(next[Math.max(0, index - 1)]?.id ?? next[0]?.id ?? 0);
  }

  function duplicateSelected() {
    if (!activeBlock) return;
    const id = Date.now() + Math.floor(Math.random() * 1000);
    const index = blocks.findIndex((block) => block.id === selected);
    const next = [...blocks];
    next.splice(index + 1, 0, { ...activeBlock, id });
    commitBlocks(next);
    setSelected(id);
  }

  return (
    <main className="flex min-h-screen flex-col bg-canvas">
      <header className="flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line bg-white px-5 py-2">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-lg font-bold text-white">N</div>
          <div><div className="text-sm font-bold tracking-tight">nexus builder</div><div className="text-[11px] text-muted">Prompt-first website studio</div></div>
          <button onClick={() => setShowDashboard(true)} className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Projects</button>
          <div className="mx-2 hidden h-7 w-px bg-line sm:block" />
          <input aria-label="Website name" value={siteName} onChange={(event) => setSiteName(event.target.value)} className="w-44 rounded-md border border-transparent bg-transparent px-2 py-1.5 text-sm font-medium outline-none hover:border-line focus:border-brand" />
          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700">{preview ? "Preview" : "Draft"}</span>
        </div>
        <div className="flex items-center gap-2">
          {!preview && <>
            <span className="hidden text-[10px] text-slate-400 sm:inline" aria-live="polite">{saveStatus}</span>
            <button onClick={exportProject} title="Download a project backup" className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Export</button>
            <label className="cursor-pointer rounded-lg border border-line px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Import<input type="file" accept="application/json,.json" onChange={importProject} className="hidden" /></label>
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
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
              {pages.map((page) => <div key={page.id} className={"flex items-center rounded-lg border " + (activePageId === page.id ? "border-brand bg-indigo-50" : "border-line bg-white")}>
                <button onClick={() => switchPage(page.id)} className={"px-3 py-2 text-xs font-semibold " + (activePageId === page.id ? "text-brand" : "text-slate-500")}>{page.name}</button>
                {!preview && <button title={"Rename " + page.name} onClick={() => renamePage(page.id)} className="px-1.5 text-[10px] text-slate-400 hover:text-slate-700">✎</button>}
                {!preview && pages.length > 1 && <button title={"Delete " + page.name} onClick={() => removePage(page.id)} className="px-1.5 pr-2 text-[10px] text-slate-400 hover:text-rose-600">×</button>}
              </div>)}
            </div>
            {!preview && <button onClick={addPage} className="rounded-lg border border-dashed border-brand px-3 py-2 text-xs font-semibold text-brand hover:bg-indigo-50">+ Add page</button>}
          </div>
<div className="mb-4 flex items-center justify-between"><h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Elements</h2><span className="text-[10px] text-slate-400">Drag onto page</span></div>
          <div className="grid grid-cols-2 gap-2">
            {starters.map((item) => <button key={item.type} draggable onDragStart={(event) => { const payload: DragPayload = { kind: "new", type: item.type }; setDragPayload(payload); event.dataTransfer.setData("application/x-nexus-block", JSON.stringify(payload)); event.dataTransfer.effectAllowed = "copy"; }} onClick={() => addBlock(item.type)} className="flex min-h-20 flex-col items-start justify-between rounded-xl border border-line bg-white p-3 text-left transition hover:border-brand hover:bg-indigo-50/40">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-sm font-bold text-slate-600">{item.icon}</span><span className="text-xs font-semibold text-slate-700">{item.label}</span>
            </button>)}
          </div>

          <div className="mt-8 rounded-xl bg-slate-50 p-3"><div className="text-xs font-semibold text-slate-700">Editor shortcuts</div><p className="mt-1 text-[11px] leading-5 text-slate-500">Double-click text to edit on canvas. Ctrl/Cmd + Z to undo, Shift + Z to redo. Select an element to duplicate or delete it.</p></div>
        </aside>}

        <section className="min-w-0 p-4 sm:p-6">
          {!preview && <div className="mx-auto mb-5 max-w-5xl rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><div className="text-sm font-bold text-slate-900">What would you like to build?</div><p className="mt-1 text-xs leading-5 text-slate-500">Describe a new website or tell ChatGPT what to change in this draft. You can still edit every block manually.</p></div>
              <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold text-brand">Free ChatGPT workflow</span>
            </div>
            <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Describe your website, or request a change: add a pricing page, rewrite the hero, make the design more premium..." className="mt-3 min-h-24 w-full resize-y rounded-xl border border-line bg-slate-50 p-3 text-sm leading-6 outline-none transition focus:border-brand focus:bg-white" />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10px] text-slate-400">Your current pages and blocks are automatically included when you re-prompt.</p>
              <button disabled={prompt.trim().length < 10} onClick={copyPromptAndOpenChatGPT} className="rounded-lg bg-brand px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-40">{pages.some((page) => page.blocks.length > 0) ? "Re-prompt with ChatGPT ↗" : "Create with ChatGPT ↗"}</button>
            </div>
            <details className="mt-4 border-t border-line pt-3">
              <summary className="cursor-pointer text-xs font-semibold text-slate-600">Paste ChatGPT's response to apply it</summary>
              <p className="mt-2 text-[11px] leading-5 text-slate-500">Copy the complete JSON response from ChatGPT and paste it below. Applying it updates the full website; all blocks remain editable.</p>
              <textarea value={chatgptOutput} onChange={(event) => setChatgptOutput(event.target.value)} placeholder="Paste the complete JSON response from ChatGPT here..." className="mt-2 min-h-32 w-full resize-y rounded-lg border border-line bg-white p-3 text-xs outline-none focus:border-brand" />
              <button disabled={!chatgptOutput.trim()} onClick={importChatGPTWebsite} className="mt-2 rounded-lg border border-brand bg-white px-4 py-2.5 text-xs font-semibold text-brand hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-40">Apply website update ↓</button>
            </details>
          </div>}
          <div className="mx-auto flex max-w-5xl items-center justify-between pb-4">
            <div><div className="text-xs font-semibold text-slate-700">{preview ? "Previewing " + (pages.find((page) => page.id === activePageId)?.name ?? "page") : "Editing " + (pages.find((page) => page.id === activePageId)?.name ?? "page")}</div><div className="mt-0.5 text-[11px] text-muted">{preview ? "Visitor view" : "Edit blocks directly or use the prompt above to revise the website"}</div></div>
            {!preview && <div className="flex rounded-lg border border-line bg-white p-1 text-[11px]">
              {(["desktop", "tablet", "mobile"] as Device[]).map((value) => <button key={value} onClick={() => setDevice(value)} className={`rounded-md px-3 py-1.5 capitalize ${device === value ? "bg-slate-100 font-semibold text-slate-700" : "text-slate-400"}`}>{value}</button>)}
            </div>}
          </div>
          <div className={`mx-auto min-h-[620px] overflow-hidden rounded-xl border border-line bg-white shadow-panel transition-all ${pageWidth}`}>
            {!preview && <div className="flex h-11 items-center gap-1.5 border-b border-line px-4"><span className="h-2 w-2 rounded-full bg-rose-300" /><span className="h-2 w-2 rounded-full bg-amber-300" /><span className="h-2 w-2 rounded-full bg-emerald-300" /><div className="mx-auto rounded-md bg-slate-50 px-20 py-1 text-[10px] text-slate-400">yourwebsite.com</div></div>}
            <div className={`mx-auto flex min-h-[570px] flex-col px-6 py-20 ${blocks.some((block) => block.type === "section") ? "max-w-none items-stretch text-left" : "max-w-3xl items-center text-center"} ${device === "mobile" ? "px-4 py-12" : "sm:px-8 sm:py-24"}`}>
              {!blocks.some((block) => block.type === "section") && <div className="mb-5 rounded-full bg-indigo-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-brand">Welcome to {siteName || "your website"}</div>}
              {blocks.map((block, index) => <div key={block.id} className="w-full">
                {!preview && <div onDragOver={(event) => { event.preventDefault(); setDropIndex(index); }} onDragLeave={() => setDropIndex(null)} onDrop={(event) => handleDrop(event, index)} className={`h-2 rounded-full transition-all ${dropIndex === index ? "my-2 h-3 bg-indigo-300" : "bg-transparent"}`} />}
                <div draggable={!preview} onDragStart={(event) => { const payload: DragPayload = { kind: "move", id: block.id }; setDragPayload(payload); event.dataTransfer.setData("application/x-nexus-block", JSON.stringify(payload)); event.dataTransfer.effectAllowed = "move"; }} onClick={() => !preview && setSelected(block.id)} style={{ textAlign: block.style?.textAlign ?? "center", padding: block.style?.padding ?? 8 }} className={`group relative mb-3 w-full rounded-lg transition ${!preview && selected === block.id ? "outline outline-2 outline-brand/70 outline-offset-2" : !preview ? "hover:outline hover:outline-1 hover:outline-indigo-200" : ""} ${!preview ? "cursor-move" : ""}`}>
                  {block.type === "section" && <div className="-mx-6 -my-2 w-[calc(100%+3rem)] text-left"><SectionRenderer section={block.data ?? { type: "about", content: { title: block.label } }} siteName={siteName} /></div>}
                  {block.type === "heading" && <h1 contentEditable={!preview} suppressContentEditableWarning onDoubleClick={(event) => { event.stopPropagation(); setSelected(block.id); }} onBlur={(event) => updateBlock(block.id, event.currentTarget.textContent || "")} style={{ color: block.style?.color, backgroundColor: block.style?.backgroundColor, fontSize: block.style?.fontSize }} className={`block font-bold leading-tight tracking-tight text-slate-900 outline-none ${device === "mobile" ? "text-3xl" : "text-4xl sm:text-5xl"}`}>{block.label}</h1>}
                  {block.type === "paragraph" && <p contentEditable={!preview} suppressContentEditableWarning onDoubleClick={(event) => { event.stopPropagation(); setSelected(block.id); }} onBlur={(event) => updateBlock(block.id, event.currentTarget.textContent || "")} style={{ color: block.style?.color, backgroundColor: block.style?.backgroundColor, fontSize: block.style?.fontSize }} className="mx-auto block max-w-xl leading-7 text-slate-500 outline-none">{block.label}</p>}
                  {block.type === "button" && <span contentEditable={!preview} suppressContentEditableWarning onDoubleClick={(event) => { event.stopPropagation(); setSelected(block.id); }} onBlur={(event) => updateBlock(block.id, event.currentTarget.textContent || "")} style={{ color: block.style?.color ?? "#ffffff", backgroundColor: block.style?.backgroundColor ?? "#4338ca", fontSize: block.style?.fontSize }} className="inline-flex rounded-lg px-6 py-3 font-semibold outline-none">{block.label}</span>}
                  {block.type === "image" && (block.src ? <img src={block.src} alt={block.label} style={{ backgroundColor: block.style?.backgroundColor }} className="mx-auto max-h-96 w-full rounded-xl object-cover" /> : <span style={{ backgroundColor: block.style?.backgroundColor ?? "#f1f5f9", color: block.style?.color ?? "#94a3b8" }} className="flex h-40 w-full items-center justify-center rounded-xl text-sm">▧ {block.label}</span>)}
                  {!preview && <span className="pointer-events-none absolute -right-2 -top-2 hidden rounded bg-slate-800 px-1.5 py-1 text-[9px] text-white group-hover:block">Drag</span>}
                </div>
              </div>)}
              {!preview && <div onDragOver={(event) => { event.preventDefault(); setDropIndex(blocks.length); }} onDragLeave={() => setDropIndex(null)} onDrop={(event) => handleDrop(event, blocks.length)} className={`mt-2 flex min-h-20 w-full items-center justify-center rounded-xl border-2 border-dashed text-xs transition ${dropIndex === blocks.length ? "border-brand bg-indigo-50 text-brand" : "border-slate-200 text-slate-400"}`}>Drop an element here</div>}
            </div>
          </div>
        </section>

        {!preview && <aside className="border-t border-line bg-white p-4 lg:border-l lg:border-t-0">
          <div className="mb-5"><h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Block properties</h2><p className="mt-1 text-[10px] leading-4 text-slate-400">Select a block on the canvas to edit its text, appearance, or image.</p></div>
          <div><h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">Properties</h2>{activeBlock ? <div>
            <label className="mb-2 block text-[11px] font-semibold capitalize text-slate-600">Selected {selectedLabel}</label>
            <textarea value={activeBlock.label} onChange={(event) => updateBlock(activeBlock.id, event.target.value)} className="min-h-24 w-full rounded-lg border border-line p-3 text-xs outline-none focus:border-brand" />
            {activeBlock.type === "section" && <div className="mt-3"><label className="mb-2 block text-[10px] font-semibold text-slate-500">Section content (JSON)</label><textarea value={JSON.stringify(activeBlock.data ?? {}, null, 2)} onChange={(event) => { try { const data = JSON.parse(event.target.value); setBlocks((current) => current.map((item) => item.id === activeBlock.id ? { ...item, data } : item)); setPages((current) => current.map((page) => page.id === activePageId ? { ...page, blocks: page.blocks.map((item) => item.id === activeBlock.id ? { ...item, data } : item) } : page)); } catch { /* keep editing until valid JSON */ } }} className="min-h-56 w-full rounded-lg border border-line p-3 font-mono text-[10px] outline-none focus:border-brand" /></div>}
            {activeBlock.type === "image" && <div className="mt-3 space-y-2">
              <label className="block text-[10px] font-semibold text-slate-500">Image URL</label>
              <input type="url" value={activeBlock.src?.startsWith("data:") ? "" : activeBlock.src ?? ""} onChange={(event) => updateImageSource(activeBlock.id, event.target.value)} placeholder="https://example.com/image.jpg" className="w-full rounded-lg border border-line p-2.5 text-xs outline-none focus:border-brand" />
              <label className="block cursor-pointer rounded-lg border border-dashed border-line px-3 py-3 text-center text-[11px] font-semibold text-slate-600 hover:border-brand hover:bg-indigo-50/30">Upload image (max 1.5 MB)<input type="file" accept="image/*" onChange={(event) => handleImageUpload(activeBlock.id, event)} className="hidden" /></label>
              {activeBlock.src && <button onClick={() => updateImageSource(activeBlock.id, "")} className="text-[10px] font-semibold text-rose-600">Remove image</button>}
            </div>}
            <div className="mt-4 border-t border-line pt-4">
              <h3 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Appearance</h3>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-[10px] font-medium text-slate-500">Text colour<input aria-label="Text colour" type="color" value={activeBlock.style?.color ?? (activeBlock.type === "button" ? "#ffffff" : "#0f172a")} onChange={(event) => updateBlockStyle(activeBlock.id, { color: event.target.value })} className="mt-1 h-9 w-full cursor-pointer rounded-md border border-line bg-white p-1" /></label>
                <label className="text-[10px] font-medium text-slate-500">Background<input aria-label="Background colour" type="color" value={activeBlock.style?.backgroundColor ?? "#ffffff"} onChange={(event) => updateBlockStyle(activeBlock.id, { backgroundColor: event.target.value })} className="mt-1 h-9 w-full cursor-pointer rounded-md border border-line bg-white p-1" /></label>
                <label className="text-[10px] font-medium text-slate-500">Font size<select value={activeBlock.style?.fontSize ?? (activeBlock.type === "heading" ? 48 : activeBlock.type === "button" ? 14 : 16)} onChange={(event) => updateBlockStyle(activeBlock.id, { fontSize: Number(event.target.value) })} className="mt-1 w-full rounded-md border border-line bg-white p-2 text-xs text-slate-700"><option value="12">12 px</option><option value="14">14 px</option><option value="16">16 px</option><option value="20">20 px</option><option value="24">24 px</option><option value="32">32 px</option><option value="40">40 px</option><option value="48">48 px</option><option value="56">56 px</option><option value="64">64 px</option></select></label>
                <label className="text-[10px] font-medium text-slate-500">Alignment<select value={activeBlock.style?.textAlign ?? "center"} onChange={(event) => updateBlockStyle(activeBlock.id, { textAlign: event.target.value as "left" | "center" | "right" })} className="mt-1 w-full rounded-md border border-line bg-white p-2 text-xs text-slate-700"><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label>
              </div>
              <label className="mt-3 block text-[10px] font-medium text-slate-500">Spacing <span className="float-right">{activeBlock.style?.padding ?? 8}px</span><input type="range" min="0" max="48" step="4" value={activeBlock.style?.padding ?? 8} onChange={(event) => updateBlockStyle(activeBlock.id, { padding: Number(event.target.value) })} className="mt-2 w-full accent-indigo-600" /></label>
              <button onClick={() => updateBlockStyle(activeBlock.id, { color: undefined, backgroundColor: undefined, fontSize: undefined, textAlign: "center", padding: 8 })} className="mt-3 text-[10px] font-semibold text-slate-400 hover:text-slate-700">Reset appearance</button>
            </div>
            <div className="mt-3 flex items-center gap-3"><button onClick={duplicateSelected} className="text-xs font-semibold text-brand hover:text-indigo-700">Duplicate</button><button onClick={deleteSelected} className="text-xs font-semibold text-rose-600 hover:text-rose-700">Delete</button></div>
          </div> : <p className="text-xs text-slate-400">Select an element to edit its properties.</p>}</div>
        </aside>}
      </div>
      {showDashboard && <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/40 p-4">
        <section role="dialog" aria-modal="true" aria-label="Project dashboard" className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-lg font-bold text-slate-900">Your projects</h2><p className="mt-1 text-xs text-slate-500">Projects are saved in this browser on this device.</p></div>
            <div className="flex gap-2"><button onClick={createProject} className="rounded-lg bg-brand px-4 py-2.5 text-xs font-semibold text-white">+ New project</button><button onClick={() => setShowDashboard(false)} className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-slate-600">Close</button></div>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {projects.map((project) => <article key={project.id} className={`rounded-xl border p-4 ${project.id === projectId ? "border-brand bg-indigo-50/40" : "border-line"}`}>
              <div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="truncate text-sm font-semibold text-slate-800">{project.siteName}</h3><p className="mt-1 text-[11px] text-slate-400">{project.blocks.length} elements · Updated {new Date(project.updatedAt).toLocaleDateString()}</p></div>{project.id === projectId && <span className="rounded-full bg-indigo-100 px-2 py-1 text-[9px] font-semibold text-indigo-700">Open</span>}</div>
              <div className="mt-4 flex flex-wrap gap-3 text-[11px] font-semibold"><button onClick={() => openProject(project)} className="text-brand">Open</button><button onClick={() => renameProject(project.id)} className="text-slate-500">Rename</button><button onClick={() => duplicateProject(project)} className="text-slate-500">Duplicate</button><button onClick={() => deleteProject(project.id)} className="text-rose-600">Delete</button></div>
            </article>)}
            {projects.length === 0 && <div className="rounded-xl border border-dashed border-line p-8 text-center sm:col-span-2"><p className="text-sm font-semibold text-slate-700">No saved projects yet</p><p className="mt-1 text-xs text-slate-500">Create a project to start building your website.</p></div>}
          </div>
        </section>
      </div>}
      {notice && <div role="status" className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-3 text-xs text-white shadow-lg"><div className="flex items-center gap-4">{notice}<button onClick={() => setNotice("")} className="font-bold text-slate-300">✕</button></div></div>}
      <footer className="flex h-9 items-center justify-between border-t border-line bg-white px-5 text-[10px] text-slate-400"><span>Browser autosave · this project is stored on this device</span><span>{pages.length} pages · {blocks.length} elements on this page</span></footer>
    </main>
  );
}