"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Brain,
  Sparkles,
  ArrowLeft,
  Search,
  CheckCircle2,
  AlertTriangle,
  Database,
  Bot,
  RefreshCw,
  Plus,
  Trash2,
  BookOpen,
  Layers,
} from "lucide-react";

type RekomendasiItem = {
  soal: string;
  sumber: "database" | "ai_gemini" | "gemini_native_ai";
  kemiripan: number;
  judul: string;
  topik: string;
};

type RemedialResponse = {
  judul_halaman: string;
  isi_pembelajaran: string;
  topik_terkait: string[];
  detail_rekomendasi?: RekomendasiItem[];
  engine?: string;
  error?: string;
};

const PRESET_SOAL = [
  "Apa konsekuensi pinjaman uang yang berbunga dalam hukum Islam?",
  "Bagaimana cara membagi untung ruginya kerja sama mudharabah?",
  "Bagaimana pembagian harta warisan untuk anak laki-laki menurut hukum waris Islam?",
  "Apa ketentuan nisab dan syarat pengeluaran zakat mal?",
];

/** Penekanan **tebal** memakai aksen emas agar terbaca di latar gelap. */
function renderInline(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={index} className="font-bold text-[#ffc94a]">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={index}>{part}</span>
    ),
  );
}

/**
 * Satu aliran materi. Heading markdown ditampilkan sebagai baris tebal biasa —
 * bukan sub-bab bertingkat — supaya materi remedial terbaca utuh sebagai satu
 * bahan bacaan.
 */
function AliranMateri({ content }: { content: string }) {
  return (
    <div className="space-y-3">
      {content.split(/\r?\n/).map((line, index) => {
        const text = line.trim();
        if (!text) return null;

        // Pemisah antar-soal dari API lama tidak perlu ditampilkan.
        if (/^-{3,}$/.test(text)) return null;

        const heading = text.match(/^#{1,6}\s+(.+)$/);
        if (heading) {
          return (
            <p key={index} className="text-sm font-black leading-relaxed text-white">
              {renderInline(heading[1])}
            </p>
          );
        }

        const bullet = text.match(/^(?:[-*•])\s+(.+)$/);
        if (bullet) {
          return (
            <div
              key={index}
              className="flex items-start gap-2.5 text-sm leading-relaxed text-purple-100/90"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#ffc94a]" />
              <span>{renderInline(bullet[1])}</span>
            </div>
          );
        }

        const numbered = text.match(/^(\d+)[.)]\s+(.+)$/);
        if (numbered) {
          return (
            <div
              key={index}
              className="flex items-start gap-2.5 text-sm leading-relaxed text-purple-100/90"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#ffc94a]/40 bg-[#ffc94a]/15 text-[10px] font-black text-[#ffc94a]">
                {numbered[1]}
              </span>
              <span>{renderInline(numbered[2])}</span>
            </div>
          );
        }

        return (
          <p key={index} className="text-sm leading-relaxed text-purple-100/90">
            {renderInline(text)}
          </p>
        );
      })}
    </div>
  );
}

export default function HalamanRemedial() {
  const [daftarSoal, setDaftarSoal] = useState<string[]>([
    "Bagaimana konsekuensi pinjaman uang yang berbunga dalam hukum Islam?",
    "Bagaimana pembagian harta warisan untuk anak laki-laki menurut hukum waris Islam?",
  ]);
  const [inputSoalBaru, setInputSoalBaru] = useState("");
  const [threshold, setThreshold] = useState<number>(70);
  const [isLoading, setIsLoading] = useState(false);
  const [hasilRemedi, setHasilRemedi] = useState<RemedialResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleTambahSoal = () => {
    if (!inputSoalBaru.trim()) return;
    setDaftarSoal((prev) => [...prev, inputSoalBaru.trim()]);
    setInputSoalBaru("");
  };

  const handleHapusSoal = (index: number) => {
    setDaftarSoal((prev) => prev.filter((_, i) => i !== index));
  };

  const handlePilihPreset = (soal: string) => {
    if (!daftarSoal.includes(soal)) {
      setDaftarSoal((prev) => [...prev, soal]);
    }
  };

  const handleGenerate = async () => {
    if (daftarSoal.length === 0) {
      setErrorMsg("Mohon masukkan minimal 1 soal yang salah dijawab mahasiswa.");
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    setHasilRemedi(null);

    try {
      const response = await fetch("/api/remedial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ soal: daftarSoal, threshold }),
      });

      const text = await response.text();
      let data: RemedialResponse;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(`Server error (${response.status}): ${text.slice(0, 200)}`);
      }
      if (!response.ok) {
        throw new Error(data.error || "Gagal menghasilkan modul remedial");
      }

      setHasilRemedi(data);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#110b24] p-3 text-white sm:p-6">
      <div className="mx-auto w-full max-w-6xl space-y-4">
        {/* ─── Bar atas ─── */}
        <header className="flex items-center gap-3 rounded-2xl border border-purple-500/30 bg-gradient-to-r from-[#1b1238] via-[#221641] to-[#1b1238] px-3 py-2.5 shadow-[0_8px_22px_rgba(10,5,25,0.45)] sm:px-4">
          <Link
            href="/mahasiswa/dashboard"
            aria-label="Kembali ke dasbor"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-purple-400/40 bg-[#2b1f4d] text-purple-200 transition hover:border-[#ffc94a]/60 hover:text-[#ffc94a]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-[0.2em] text-[#ffc94a]">
              <Brain className="h-3 w-3" />
              Remedial
            </p>
            <h1 className="truncate text-sm font-black leading-tight text-white sm:text-base">
              Materi Remedial Terpadu
            </h1>
          </div>
          <span className="hidden shrink-0 items-center gap-1.5 rounded-lg border border-[#ffc94a]/40 bg-[#ffc94a]/12 px-2 py-1 text-[10px] font-black text-[#ffc94a] sm:flex">
            <Sparkles className="h-3 w-3" />
            Berbasis AI
          </span>
        </header>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* ─── Kolom kiri: input soal ─── */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-purple-500/30 bg-[#181133]/85 p-4 shadow-[0_10px_25px_rgba(8,4,18,0.45)] sm:p-5">
              <h2 className="flex items-center gap-2 text-sm font-black text-white">
                <Search className="h-4 w-4 text-[#ffc94a]" />
                Soal yang salah dijawab
              </h2>
              <p className="mt-0.5 text-xs text-purple-300/80">
                Semua soal digabung menjadi satu materi remedial.
              </p>

              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={inputSoalBaru}
                  onChange={(e) => setInputSoalBaru(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleTambahSoal()}
                  placeholder="Tambahkan pertanyaan..."
                  className="min-w-0 flex-1 rounded-xl border border-purple-500/40 bg-[#150f2a] px-3 py-2 text-sm text-white placeholder:text-purple-400/60 focus:border-[#ffc94a]/70 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleTambahSoal}
                  aria-label="Tambah soal"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#5740a0] to-[#7858ca] text-white transition hover:brightness-110"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3">
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-purple-400">
                  Contoh cepat
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_SOAL.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handlePilihPreset(preset)}
                      className="rounded-lg border border-purple-500/30 bg-[#150f2a] px-2 py-1 text-left text-[10px] font-medium text-purple-200/80 transition hover:border-[#ffc94a]/50 hover:text-white"
                    >
                      + {preset.slice(0, 34)}...
                    </button>
                  ))}
                </div>
              </div>

              <div className="no-scrollbar mt-3 max-h-56 space-y-2 overflow-y-auto pr-1">
                {daftarSoal.map((soal, index) => (
                  <div
                    key={index}
                    className="flex items-start justify-between gap-2 rounded-xl border border-purple-500/25 bg-[#150f2a] p-2.5 text-sm text-purple-100/90"
                  >
                    <div className="flex items-start gap-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#ffc94a]/40 bg-[#ffc94a]/15 text-[10px] font-black text-[#ffc94a]">
                        {index + 1}
                      </span>
                      <span className="leading-relaxed">{soal}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleHapusSoal(index)}
                      aria-label={`Hapus soal ${index + 1}`}
                      className="shrink-0 p-0.5 text-purple-400 transition hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                {daftarSoal.length === 0 && (
                  <p className="rounded-xl border border-dashed border-purple-500/30 px-3 py-4 text-center text-xs text-purple-400">
                    Belum ada soal. Tambahkan minimal satu.
                  </p>
                )}
              </div>

              <div className="mt-4 border-t border-purple-500/20 pt-3">
                <div className="mb-1 flex items-center justify-between text-xs font-bold text-purple-200">
                  <span>Kemiripan minimal</span>
                  <span className="rounded-md border border-[#ffc94a]/40 bg-[#ffc94a]/12 px-2 py-0.5 text-[#ffc94a]">
                    {threshold}%
                  </span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="90"
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                  className="w-full cursor-pointer accent-[#ffc94a]"
                />
                <p className="mt-1 text-[10px] text-purple-400">
                  Lebih tinggi = pencocokan materi lebih ketat.
                </p>
              </div>

              <button
                type="button"
                onClick={handleGenerate}
                disabled={isLoading || daftarSoal.length === 0}
                className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] py-2.5 text-sm font-black text-[#251a3d] shadow-[0_6px_20px_rgba(255,201,74,0.3)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Membuat materi...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Buat materi remedial
                  </>
                )}
              </button>

              {errorMsg && (
                <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </div>
          </div>

          {/* ─── Kolom kanan: hasil ─── */}
          <div className="lg:col-span-7">
            {!hasilRemedi && !isLoading && (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-purple-500/30 bg-[#181133]/60 p-8 text-center">
                <BookOpen className="mb-3 h-10 w-10 text-purple-500/50" />
                <h3 className="text-sm font-black text-white">Belum ada materi</h3>
                <p className="mt-1 max-w-sm text-xs text-purple-300/80">
                  Tambahkan soal yang salah dijawab, lalu buat satu materi remedial terpadu.
                </p>
              </div>
            )}

            {isLoading && (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-2xl border border-purple-500/30 bg-[#181133]/60 p-8 text-center">
                <div className="relative flex items-center justify-center">
                  <div className="h-12 w-12 animate-spin rounded-full border-4 border-purple-500/25 border-t-[#ffc94a]" />
                  <Brain className="absolute h-5 w-5 text-[#ffc94a]" />
                </div>
                <h3 className="mt-4 text-sm font-black text-white">Mencari materi yang relevan...</h3>
                <p className="mt-1 max-w-sm text-xs text-purple-300/80">
                  Mencocokkan soal dengan materi di database.
                </p>
              </div>
            )}

            {hasilRemedi && (
              <article className="overflow-hidden rounded-2xl border border-[#ffc94a]/25 bg-[#181133]/85 shadow-[0_10px_25px_rgba(8,4,18,0.45)]">
                <header className="relative overflow-hidden border-b border-[#ffc94a]/20 bg-gradient-to-r from-[#2a1d4f] via-[#221641] to-[#1b1238] px-4 py-3.5 sm:px-5">
                  <div className="pointer-events-none absolute -left-10 -top-14 h-32 w-32 rounded-full bg-[#ffc94a]/10 blur-2xl" />
                  <div className="relative flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Materi siap
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffc94a]/40 bg-[#ffc94a]/12 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#ffc94a]">
                      <Layers className="h-3.5 w-3.5" />
                      Satu materi terpadu
                    </span>
                    {hasilRemedi.engine === "python_vecs_rag" ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-purple-500/40 bg-purple-500/15 px-2.5 py-1 text-[10px] font-bold text-purple-200">
                        <Database className="h-3 w-3" /> Database
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-200">
                        <Bot className="h-3 w-3" /> AI
                      </span>
                    )}
                  </div>
                  <h2 className="relative mt-2 text-base font-black leading-snug text-white sm:text-lg">
                    {hasilRemedi.judul_halaman}
                  </h2>
                  {hasilRemedi.topik_terkait?.length > 0 && (
                    <div className="relative mt-2 flex flex-wrap gap-1.5">
                      {hasilRemedi.topik_terkait.map((topik, idx) => (
                        <span
                          key={idx}
                          className="rounded-full border border-purple-400/30 bg-[#241748] px-2 py-0.5 text-[10px] font-bold text-purple-100"
                        >
                          {topik}
                        </span>
                      ))}
                    </div>
                  )}
                </header>

                <div className="px-4 py-4 sm:px-5">
                  <AliranMateri content={hasilRemedi.isi_pembelajaran} />
                </div>
              </article>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
