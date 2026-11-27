"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  BookOpen,
  Sparkles,
  Clock,
  CheckCircle2,
  Bookmark,
  FileText,
  Lightbulb,
  Scale,
  Scroll,
  Type,
  ArrowRight,
  Quote,
  Eye,
  Check,
  Zap,
  HelpCircle,
  AlertTriangle,
  Flame,
  Volume2,
  VolumeX,
} from "lucide-react";

type RichMateriReaderProps = {
  rawContent: string;
  moduleTitle: string;
  subTopikList?: Array<{ id_sub_topik: number; judul: string }>;
  onFinishReading?: () => void;
};

type ContentBlock =
  | { type: "heading"; level: 2 | 3; text: string }
  | { type: "dalil"; text: string; source?: string }
  | { type: "case"; title: string; text: string }
  | { type: "alert"; text: string }
  | { type: "numbered"; items: string[] }
  | { type: "bullets"; items: string[] }
  | { type: "paragraph"; text: string; isOpening?: boolean };

// Helper to format inline markdown (bold, italic, code)
function formatInlineText(text: string): React.ReactNode[] {
  // Split on bold **...** first
  const boldParts = text.split(/(\*\*[^*]+\*\*)/g);
  return boldParts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="rounded bg-[#ffc94a]/20 px-1 py-0.5 font-extrabold text-[#ffc94a]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    // Check italics *...*
    const italicParts = part.split(/(\*[^*]+\*)/g);
    return italicParts.map((sub, j) => {
      if (sub.startsWith("*") && sub.endsWith("*")) {
        return (
          <em key={`${i}-${j}`} className="font-medium italic text-purple-200">
            {sub.slice(1, -1)}
          </em>
        );
      }
      return sub;
    });
  });
}

// Smart parser: Converts raw module text into structured semantic blocks
function parseMateriToBlocks(raw: string): ContentBlock[] {
  if (!raw || raw.trim() === "") return [];

  // Remove HTML tags if present (e.g. from WYSIWYG)
  const clean = raw.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, "");
  const lines = clean.split("\n");

  const blocks: ContentBlock[] = [];
  let currentBullets: string[] = [];
  let currentNumbered: string[] = [];

  const flushLists = () => {
    if (currentBullets.length > 0) {
      blocks.push({ type: "bullets", items: [...currentBullets] });
      currentBullets = [];
    }
    if (currentNumbered.length > 0) {
      blocks.push({ type: "numbered", items: [...currentNumbered] });
      currentNumbered = [];
    }
  };

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx].trim();
    if (!line) {
      flushLists();
      continue;
    }

    // 1. Headings (Markdown ### or ## or #)
    if (line.startsWith("### ")) {
      flushLists();
      blocks.push({ type: "heading", level: 3, text: line.replace(/^###\s*/, "") });
      continue;
    }
    if (line.startsWith("## ") || line.startsWith("# ")) {
      flushLists();
      blocks.push({ type: "heading", level: 2, text: line.replace(/^#+\s*/, "") });
      continue;
    }

    // 2. Heading by title case with colon (e.g., "A. Pengertian Akad:", "1. Rukun Jual Beli:")
    if (
      line.endsWith(":") &&
      line.length < 90 &&
      (line.match(/^[A-Z0-9]\.\s/) || line.match(/^[0-9]+\.\s/) || line.split(" ").length <= 8)
    ) {
      flushLists();
      blocks.push({ type: "heading", level: 3, text: line.slice(0, -1) });
      continue;
    }

    // 3. Dalil / Ayat / Hadits blockquote (> ...)
    if (
      line.startsWith("> ") ||
      line.toLowerCase().startsWith("dalil:") ||
      line.toLowerCase().startsWith("hadits:") ||
      line.toLowerCase().startsWith("firman allah:")
    ) {
      flushLists();
      const content = line.startsWith("> ") ? line.slice(2) : line;
      blocks.push({ type: "dalil", text: content });
      continue;
    }

    // 4. Contoh Kasus / Analisis Penerapan (💡 or "Contoh Kasus:" or "Contoh:")
    if (
      line.includes("💡") ||
      line.toLowerCase().startsWith("contoh kasus:") ||
      line.toLowerCase().startsWith("contoh:") ||
      line.toLowerCase().startsWith("penerapan:")
    ) {
      flushLists();
      const parts = line.split(/:\s*/);
      const title = parts.length > 1 ? parts[0].replace(/💡|\*\*/g, "").trim() : "Contoh Kasus / Penerapan";
      const text = parts.length > 1 ? parts.slice(1).join(": ") : line;
      blocks.push({ type: "case", title, text });
      continue;
    }

    // 5. Alert / Catatan Penting (⚠️ or "Perhatian:" or "Catatan Penting:")
    if (
      line.includes("⚠️") ||
      line.toLowerCase().startsWith("perhatian:") ||
      line.toLowerCase().startsWith("catatan:") ||
      line.toLowerCase().startsWith("penting:")
    ) {
      flushLists();
      blocks.push({ type: "alert", text: line.replace(/⚠️|\*\*/g, "").trim() });
      continue;
    }

    // 6. Numbered list item (e.g. 1. , 2. )
    const numberedMatch = line.match(/^([0-9]+)[\.\)]\s+(.+)$/);
    if (numberedMatch) {
      if (currentBullets.length > 0) flushLists();
      currentNumbered.push(numberedMatch[2]);
      continue;
    }

    // 7. Bullet list item (-, *, •)
    if (line.match(/^[\-\*•]\s+(.+)$/)) {
      if (currentNumbered.length > 0) flushLists();
      currentBullets.push(line.replace(/^[\-\*•]\s+/, ""));
      continue;
    }

    // 8. Regular paragraph
    flushLists();
    blocks.push({
      type: "paragraph",
      text: line,
      isOpening: blocks.length === 0,
    });
  }

  flushLists();
  return blocks;
}

export default function RichMateriReader({
  rawContent,
  moduleTitle,
  subTopikList = [],
  onFinishReading,
}: RichMateriReaderProps) {
  // Reading preferences
  const [fontSize, setFontSize] = useState<"sm" | "base" | "lg">("base");
  const [theme, setTheme] = useState<"clean" | "warm" | "night">("clean");
  const [readCheckpoints, setReadCheckpoints] = useState<Record<number, boolean>>({});
  const [isCompleted, setIsCompleted] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);

  // Parse blocks
  const blocks = useMemo(() => parseMateriToBlocks(rawContent), [rawContent]);

  // Estimated reading time
  const stats = useMemo(() => {
    const wordCount = rawContent.trim().split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.ceil(wordCount / 175)); // Average Indonesian reading speed: 175 wpm
    return { wordCount, minutes };
  }, [rawContent]);

  // Track scroll progress within reader
  const handleScroll = () => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    const rect = el.getBoundingClientRect();
    const windowHeight = window.innerHeight;
    const totalHeight = el.offsetHeight;
    const visibleTop = Math.max(0, -rect.top);
    const progress = Math.min(100, Math.round((visibleTop / (totalHeight - windowHeight + 200)) * 100));
    setScrollProgress(Math.max(0, progress));
  };

  useEffect(() => {
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Theme styling
  const themeClasses = {
    clean: {
      bg: "bg-[#181133]",
      text: "text-purple-100",
      border: "border-purple-500/30",
      subtle: "bg-purple-500/10",
    },
    warm: {
      bg: "bg-[#1e1533]",
      text: "text-amber-50",
      border: "border-amber-500/25",
      subtle: "bg-amber-500/10",
    },
    night: {
      bg: "bg-[#0f0a1f]",
      text: "text-purple-100",
      border: "border-purple-800/60",
      subtle: "bg-purple-950/40",
    },
  }[theme];

  // Font size classes
  const fontClasses = {
    sm: "text-[13.5px] leading-relaxed",
    base: "text-[15px] leading-[1.8]",
    lg: "text-[16.5px] leading-[1.9]",
  }[fontSize];

  const toggleCheckpoint = (idx: number) => {
    setReadCheckpoints((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  const handleComplete = () => {
    setIsCompleted(true);
    if (onFinishReading) {
      onFinishReading();
    }
  };

  if (!rawContent || rawContent.trim() === "") {
    return (
      <div className="rounded-3xl border border-dashed border-purple-500/30 bg-[#150f2a]/60 p-10 text-center">
        <BookOpen className="mx-auto mb-2 h-10 w-10 text-purple-500" />
        <p className="text-sm font-semibold text-purple-300/70">Materi teks belum ditambahkan oleh dosen pengampu.</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden border-y ${themeClasses.border} ${themeClasses.bg} transition-colors duration-300`}
    >
      {/* ── STICKY READING HUD TOOLBAR ── */}
      <div className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-purple-500/25 bg-[#150f2a]/95 px-5 py-3 backdrop-blur-md">
        {/* Left: Reading stats */}
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 rounded-full border border-purple-500/40 bg-purple-500/15 px-3 py-1 text-xs font-black text-purple-100">
            <Clock className="h-3.5 w-3.5 text-[#ffc94a]" />
            ± {stats.minutes} Menit Baca
          </span>
          <span className="hidden items-center gap-1 text-xs font-medium text-purple-400 sm:inline-flex">
            <FileText className="h-3 w-3" />
            {stats.wordCount} Kata
          </span>
        </div>

        {/* Right: Controls (Font size, Theme, Focus) */}
        <div className="flex items-center gap-2">
          {/* Font Size controls */}
          <div className="flex items-center rounded-xl border border-purple-500/30 bg-[#1b1238] p-0.5">
            <button
              type="button"
              onClick={() => setFontSize("sm")}
              title="Huruf Kecil"
              className={`rounded-lg px-2 py-1 text-xs font-bold transition ${
                fontSize === "sm" ? "bg-[#5740a0] text-white shadow-xs" : "text-purple-300 hover:text-white"
              }`}
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => setFontSize("base")}
              title="Huruf Standar"
              className={`rounded-lg px-2 py-1 text-xs font-bold transition ${
                fontSize === "base" ? "bg-[#5740a0] text-white shadow-xs" : "text-purple-300 hover:text-white"
              }`}
            >
              A
            </button>
            <button
              type="button"
              onClick={() => setFontSize("lg")}
              title="Huruf Besar"
              className={`rounded-lg px-2 py-1 text-xs font-bold transition ${
                fontSize === "lg" ? "bg-[#5740a0] text-white shadow-xs" : "text-purple-300 hover:text-white"
              }`}
            >
              A+
            </button>
          </div>

          {/* Theme palette toggle */}
          <div className="flex items-center rounded-xl border border-purple-500/30 bg-[#1b1238] p-0.5">
            <button
              type="button"
              onClick={() => setTheme("clean")}
              title="Mode Bersih"
              className={`flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold transition ${
                theme === "clean" ? "bg-[#5740a0] text-white shadow-xs" : "text-purple-400 hover:text-white"
              }`}
            >
              ☀️
            </button>
            <button
              type="button"
              onClick={() => setTheme("warm")}
              title="Mode Hangat / Kertas"
              className={`flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold transition ${
                theme === "warm" ? "bg-amber-500/30 text-amber-200 shadow-xs" : "text-purple-400 hover:text-white"
              }`}
            >
              📖
            </button>
            <button
              type="button"
              onClick={() => setTheme("night")}
              title="Mode Teduh"
              className={`flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold transition ${
                theme === "night" ? "bg-[#2A2440] text-purple-100 shadow-xs" : "text-purple-400 hover:text-white"
              }`}
            >
              🌙
            </button>
          </div>
        </div>
      </div>

      {/* Reading Progress Indicator line */}
      <div className="h-1 w-full bg-purple-950/60">
        <div
          className="h-full bg-gradient-to-r from-purple-500 via-amber-400 to-emerald-400 transition-all duration-300"
          style={{ width: `${Math.max(5, scrollProgress)}%` }}
        />
      </div>

      {/* ── PETA POKOK BAHASAN (CONCEPT MAP CARD) ── */}
      {subTopikList.length > 0 && (
        <div className="mx-5 border-y border-purple-500/20 py-5 md:mx-8">
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#5740a0] to-[#7858ca] text-white shadow-xs">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-white">
                Peta Konsep &amp; Pokok Bahasan
              </h3>
              <p className="text-[11px] font-medium text-purple-300/70">
                Kuasai seluruh poin ini untuk mempersiapkan kuis evaluasi
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-x-5 sm:grid-cols-2 md:grid-cols-3">
            {subTopikList.map((st, i) => (
              <div
                key={st.id_sub_topik}
                className="flex items-start gap-2.5 border-b border-purple-500/10 py-2.5"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#ffc94a]/20 text-[10px] font-black text-[#ffc94a]">
                  {i + 1}
                </span>
                <span className="text-xs font-bold leading-tight text-purple-100">
                  {st.judul}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── KONTEN UTAMA MATERI DENGAN VISUAL CARDS ── */}
      <div className={`space-y-6 p-6 md:p-10 ${themeClasses.text} ${fontClasses}`}>
        {blocks.map((block, idx) => {
          switch (block.type) {
            case "heading": {
              return (
                <div
                  key={idx}
                  className="mb-4 mt-8 flex items-center gap-3 border-t border-dashed border-purple-500/25 pt-4"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#5740a0] to-[#3d2c6d] text-white shadow-sm">
                    <Bookmark className="h-4 w-4" />
                  </span>
                  <h3
                    className={`font-black tracking-tight ${
                      block.level === 2
                        ? "text-xl text-white md:text-2xl"
                        : "text-lg text-purple-100 md:text-xl"
                    }`}
                  >
                    {block.text}
                  </h3>
                </div>
              );
            }

            case "dalil": {
              return (
                <div
                  key={idx}
                  className="my-5 rounded-2xl border-l-4 border-emerald-400 bg-gradient-to-r from-emerald-500/15 via-emerald-500/5 to-transparent p-5 shadow-xs"
                >
                  <div className="mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-300">
                    <Scroll className="h-4 w-4 text-emerald-400" />
                    <span>Rujukan Dalil / Fikih Syariah</span>
                  </div>
                  <blockquote className="font-serif text-[15px] italic leading-relaxed text-emerald-100 md:text-[16px]">
                    “{block.text}”
                  </blockquote>
                </div>
              );
            }

            case "case": {
              return (
                <div
                  key={idx}
                  className="my-5 rounded-2xl border border-amber-500/35 bg-gradient-to-br from-amber-500/15 to-yellow-500/5 p-5 shadow-xs"
                >
                  <div className="mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-300">
                    <Lightbulb className="h-4 w-4 text-amber-400" />
                    <span>{block.title}</span>
                  </div>
                  <p className="font-medium leading-relaxed text-amber-50">
                    {formatInlineText(block.text)}
                  </p>
                </div>
              );
            }

            case "alert": {
              return (
                <div
                  key={idx}
                  className="my-4 flex items-start gap-3 rounded-2xl border border-purple-500/40 bg-purple-500/10 p-4 shadow-xs"
                >
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#ffc94a]" />
                  <div>
                    <h4 className="mb-1 text-xs font-black uppercase tracking-wider text-[#ffc94a]">
                      Catatan Penting
                    </h4>
                    <p className="text-sm font-medium leading-relaxed text-purple-100">
                      {formatInlineText(block.text)}
                    </p>
                  </div>
                </div>
              );
            }

            case "numbered": {
              return (
                <div key={idx} className="my-4 space-y-2.5">
                  {block.items.map((item, itemIdx) => (
                    <div
                      key={itemIdx}
                      className="flex items-start gap-3 border-b border-purple-500/15 py-3"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#5740a0] to-[#7858ca] text-xs font-black text-white shadow-2xs">
                        {itemIdx + 1}
                      </span>
                      <div className="flex-1 font-medium leading-relaxed text-purple-100">
                        {formatInlineText(item)}
                      </div>
                    </div>
                  ))}
                </div>
              );
            }

            case "bullets": {
              return (
                <div key={idx} className="my-4 space-y-2">
                  {block.items.map((item, itemIdx) => (
                    <div
                      key={itemIdx}
                      className="flex items-start gap-3 border-b border-purple-500/10 py-2.5"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                      <div className="flex-1 font-medium leading-relaxed text-purple-100">
                        {formatInlineText(item)}
                      </div>
                    </div>
                  ))}
                </div>
              );
            }

            case "paragraph":
            default: {
              return (
                <p
                  key={idx}
                  className={`text-justify leading-relaxed ${
                    block.isOpening
                      ? "font-medium first-letter:float-left first-letter:mr-2 first-letter:text-4xl first-letter:font-black first-letter:text-[#ffc94a]"
                      : ""
                  }`}
                >
                  {formatInlineText(block.text)}
                </p>
              );
            }
          }
        })}
      </div>

      {/* ── CARD SELESAI MEMBACA & CELEBRATION CHECKPOINT ── */}
      <div className="mx-5 border-t border-emerald-500/25 py-8 text-center md:mx-8">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 shadow-sm">
          {isCompleted ? (
            <CheckCircle2 className="h-8 w-8 animate-bounce text-emerald-300" />
          ) : (
            <Sparkles className="h-7 w-7 text-emerald-300" />
          )}
        </div>

        <h3 className="text-xl font-black text-white md:text-2xl">
          {isCompleted ? "Luar Biasa! Materi Telah Kamu Pahami 🎉" : "Selesai Membaca Materi Ini?"}
        </h3>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-purple-200/70">
          {isCompleted
            ? "Kamu sudah membaca seluruh penjelasan konsep. Sekarang saatnya menguji pemahamanmu di Kuis Evaluasi untuk meraih XP dan meluluskan modul!"
            : "Setelah memahami konsep di atas, tandai penyelesaian bacamu dan lanjutkan ke Kuis Evaluasi untuk menguji pemahaman."}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {!isCompleted ? (
            <button
              type="button"
              onClick={handleComplete}
              className="inline-flex transform items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 px-6 py-3 text-sm font-black text-white shadow-md shadow-emerald-600/30 transition hover:-translate-y-0.5 hover:brightness-110"
            >
              <Check className="h-4 w-4 stroke-[3]" />
              Saya Sudah Paham Materi Ini
            </button>
          ) : (
            <button
              type="button"
              onClick={handleComplete}
              className="inline-flex transform items-center gap-2 rounded-2xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-6 py-3 text-sm font-black text-[#251a3d] shadow-[0_6px_24px_rgba(255,201,74,0.35)] transition hover:-translate-y-0.5 hover:brightness-110"
            >
              <span>Lanjut ke Kuis Evaluasi</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
