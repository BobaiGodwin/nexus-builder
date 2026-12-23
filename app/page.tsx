"use client";

import { useState } from "react";

type Block = {
  id: number;
  type: "heading" | "paragraph" | "button" | "image";
  label: string;
};

const starters: Array<{ type: Block["type"]; label: string; icon: string }> = [
  { type: "heading", label: "Heading", icon: "T" },
  { type: "paragraph", label: "Paragraph", icon: "¶" },
  { type: "button", label: "Button", icon: "↗" },
  { type: "image", label: "Image", icon: "▧" },
];

export default function Home() {
  const [blocks, setBlocks] = useState<Block[]>([
    { id: 1, type: "heading", label: "Your next big idea starts here." },
    { id: 2, type: "paragraph", label: "A clear message about what you do, who you help, and why it matters." },
    { id: 3, type: "button", label: "Get started" },
  ]);
  const [selected, setSelected] = useState<number>(1);
  const [siteName, setSiteName] = useState("Untitled website");
  const [prompt, setPrompt] = useState("");

  function addBlock(type: Block["type"], label: string) {
    const id = Date.now();
    const defaults: Record<Block["type"], string> = {
      heading: "A compelling headline",
      paragraph: "Add a short description to tell your story.",
      button: "Learn more",
      image: "Image placeholder",
    };
    setBlocks((current) => [...current, { id, type, label: defaults[type] || label }]);
    setSelected(id);
  }

  function updateSelected(value: string) {
    setBlocks((current) => current.map((block) => block.id === selected ? { ...block, label: value } : block));
  }

  const activeBlock = blocks.find((block) => block.id === selected);

  return (
    <main className="flex min-h-screen flex-col bg-canvas">
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-line bg-white px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-lg font-bold text-white">N</div>
          <div>
            <div className="text-sm font-bold tracking-tight">nexus builder</div>
            <div className="text-[11px] text-muted">Visual website studio</div>
          </div>
          <div className="mx-3 hidden h-7 w-px bg-line sm:block" />
          <input aria-label="Website name" value={siteName} onChange={(event) => setSiteName(event.target.value)} className="w-44 rounded-md border border-transparent bg-transparent px-2 py-1.5 text-sm font-medium outline-none hover:border-line focus:border-brand" />
          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700">Draft</span>
        </div>
        <div className="flex items-center gap-2">
          <button className="hidden rounded-lg border border-line px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 sm:block">Preview</button>
          <button className="rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-600">Publish</button>
        </div>
      </header>

      <div className="grid flex-1 grid-cols-1 lg:grid-cols-[230px_minmax(0,1fr)_280px]">
        <aside className="border-b border-line bg-white p-4 lg:border-b-0 lg:border-r">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Elements</h2>
            <span className="text-[10px] text-slate-400">Add to page</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {starters.map((item) => (
              <button key={item.type} onClick={() => addBlock(item.type, item.label)} className="flex min-h-20 flex-col items-start justify-between rounded-xl border border-line bg-white p-3 text-left transition hover:border-brand hover:bg-indigo-50/40">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-sm font-bold text-slate-600">{item.icon}</span>
                <span className="text-xs font-semibold text-slate-700">{item.label}</span>
              </button>
            ))}
          </div>
          <div className="mt-8">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">Pages</h2>
            <button className="flex w-full items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2.5 text-left text-xs font-semibold text-indigo-700"><span>▤</span> Home <span className="ml-auto text-[10px]">⌘</span></button>
            <button className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs text-slate-500 hover:bg-slate-50"><span>＋</span> Add page</button>
          </div>
          <div className="mt-8 rounded-xl bg-slate-50 p-3">
            <div className="text-xs font-semibold text-slate-700">Getting started</div>
            <p className="mt-1 text-[11px] leading-5 text-slate-500">Select an element on the canvas to edit its content.</p>
          </div>
        </aside>

        <section className="min-w-0 p-4 sm:p-6">
          <div className="mx-auto flex max-w-5xl items-center justify-between pb-4">
            <div>
              <div className="text-xs font-semibold text-slate-700">Home page</div>
              <div className="mt-0.5 text-[11px] text-muted">Editing · Desktop</div>
            </div>
            <div className="flex rounded-lg border border-line bg-white p-1 text-[11px]">
              <button className="rounded-md bg-slate-100 px-3 py-1.5 font-semibold text-slate-700">Desktop</button>
              <button className="px-3 py-1.5 text-slate-400">Mobile</button>
            </div>
          </div>
          <div className="mx-auto min-h-[620px] max-w-5xl overflow-hidden rounded-xl border border-line bg-white shadow-panel">
            <div className="flex h-11 items-center gap-1.5 border-b border-line px-4">
              <span className="h-2 w-2 rounded-full bg-rose-300" />
              <span className="h-2 w-2 rounded-full bg-amber-300" />
              <span className="h-2 w-2 rounded-full bg-emerald-300" />
              <div className="mx-auto rounded-md bg-slate-50 px-20 py-1 text-[10px] text-slate-400">yourwebsite.com</div>
            </div>
            <div className="mx-auto flex max-w-3xl flex-col items-center px-8 py-24 text-center">
              <div className="mb-5 rounded-full bg-indigo-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-brand">Welcome to {siteName || "your website"}</div>
              {blocks.map((block) => (
                <button key={block.id} onClick={() => setSelected(block.id)} className={`group mb-3 w-full rounded-lg px-3 py-2 text-center transition ${selected === block.id ? "outline outline-2 outline-brand/70 outline-offset-2" : "hover:outline hover:outline-1 hover:outline-indigo-200"}`}>
                  {block.type === "heading" && <span className="block text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl">{block.label}</span>}
                  {block.type === "paragraph" && <span className="mx-auto block max-w-xl text-base leading-7 text-slate-500">{block.label}</span>}
                  {block.type === "button" && <span className="inline-flex rounded-lg bg-brand px-6 py-3 text-sm font-semibold text-white">{block.label}</span>}
                  {block.type === "image" && <span className="flex h-40 w-full items-center justify-center rounded-xl bg-slate-100 text-sm text-slate-400">▧ {block.label}</span>}
                </button>
              ))}
            </div>
          </div>
        </section>

        <aside className="border-t border-line bg-white p-4 lg:border-l lg:border-t-0">
          <div className="mb-5 flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100 text-xs text-brand">✦</div>
            <div>
              <h2 className="text-xs font-bold text-slate-800">AI assistant</h2>
              <p className="text-[10px] text-slate-400">Your creative co-pilot</p>
            </div>
          </div>
          <div className="rounded-xl border border-line bg-slate-50 p-3">
            <div className="text-xs font-semibold text-slate-700">What would you like to build?</div>
            <p className="mt-1 text-[11px] leading-5 text-slate-500">Describe your website and the AI agent will help shape the page.</p>
            <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="e.g. Create a modern portfolio for a photographer..." className="mt-3 min-h-28 w-full resize-none rounded-lg border border-line bg-white p-3 text-xs outline-none focus:border-brand" />
            <button onClick={() => setPrompt("")} className="mt-2 w-full rounded-lg bg-brand px-3 py-2.5 text-xs font-semibold text-white hover:bg-indigo-600">Generate with AI <span className="ml-1">↗</span></button>
            <p className="mt-2 text-center text-[10px] text-slate-400">AI generation will be connected in a later step.</p>
          </div>

          <div className="mt-7">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">Properties</h2>
            {activeBlock ? (
              <div>
                <label className="mb-2 block text-[11px] font-semibold text-slate-600">Selected {activeBlock.type}</label>
                <textarea value={activeBlock.label} onChange={(event) => updateSelected(event.target.value)} className="min-h-24 w-full rounded-lg border border-line p-3 text-xs outline-none focus:border-brand" />
                <button onClick={() => setBlocks((current) => current.filter((block) => block.id !== selected))} className="mt-3 text-xs font-semibold text-rose-600 hover:text-rose-700">Delete element</button>
              </div>
            ) : <p className="text-xs text-slate-400">Select an element to edit its properties.</p>}
          </div>
        </aside>
      </div>
      <footer className="flex h-9 items-center justify-between border-t border-line bg-white px-5 text-[10px] text-slate-400">
        <span>All changes are local in this prototype</span>
        <span>{blocks.length} elements on page</span>
      </footer>
    </main>
  );
}
