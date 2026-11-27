"use client";

import { useState, useMemo } from "react";
import { markRemedialAttemptDone, type ModulState } from "@/lib/remedial";
import {
  Brain,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  BookMarked,
  Target,
  Compass,
  Lightbulb,
} from "lucide-react";

type Props = {
  idMahasiswa: number;
  idModul: number;
  state: ModulState;
  onChanged: () => void | Promise<void>;
  onRetake: () => void;
};

function urlAman(raw: string): string | null {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:" ? raw : null;
  } catch {
    return null;
  }
}

/**
 * Penekanan **tebal** memakai aksen emas agar terbaca di latar gelap.
 */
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
 * Generator paragraf remedial deterministik (TANPA LLM).
 *
 * Menghasilkan uraian berisi (3 kalimat) dari sebuah kata kunci konsep:
 * rukun/syarat → hukum (gharar/riba) → cara menerapkan. Variasi kalimat
 * dipilih berdasarkan indeks agar tiap konsep tidak monoton. Karena tiap
 * konsep lemah menghasilkan satu paragraf, semakin banyak soal yang salah
 * (semakin banyak konsep lemah) maka materi remedial otomatis semakin panjang.
 */
const PARAGRAF_INTI = [
  "Pastikan kamu memahami rukun dan syaratnya secara utuh — pelaku yang cakap hukum, objek akad yang jelas, serta ijab dan kabul tanpa paksaan — karena kekurangan salah satunya dapat membatalkan akad.",
  "Perhatikan syarat sahnya: pelaku cakap hukum, objek yang jelas, dan kesepakatan yang terucap tanpa unsur paksaan, sebab salah satu syarat yang hilang membuat transaksi tidak sah.",
  "Kuasai rukun dan syaratnya (pelaku cakap hukum, objek jelas, ijab kabul yang sah) agar kamu mampu menilai apakah sebuah transaksi dibenarkan menurut syariat.",
];

const PARAGRAF_HUKUM = [
  "Hindari unsur gharar (ketidakjelasan yang memicu sengketa), riba, dan ketidakadilan, karena ketiganya menjadi dasar utama sebuah akad dinyatakan batal dalam fiqih muamalah.",
  "Timbang manfaat dan mudaratnya: bila terdapat gharar berat, riba, atau kerugian bagi salah satu pihak, maka transaksi tersebut tidak sah.",
  "Ingat kaidahnya — adanya ketidakjelasan berlebih, penambahan ribawi, atau ketidakadilan membuat akad gugur — lalu terapkan saat mengerjakan kuis ulang.",
];

const PARAGRAF_PRAKTIK = [
  "Sebagai latihan, baca kembali kasus klien di materi dan tandai bagian yang memenuhi atau justru melanggar syarat tadi sebelum menjawab kuis ulang.",
  "Terapkan dengan menganalisis satu transaksi nyata: pastikan objeknya jelas, kesepakatannya bebas paksaan, dan tidak ada unsur riba maupun gharar di dalamnya.",
  "Uji pemahamanmu dengan menjelaskan ulang konsep ini memakai bahasamu sendiri, lalu cocokkan dengan contoh kasus yang ada di materi.",
];

function pickVariasi<T>(pool: T[], seed: number): T {
  return pool[Math.abs(seed) % pool.length];
}

/** Bangun satu paragraf remedial berisi (3 kalimat) dari sebuah kata kunci. */
function buatParagrafRemedial(keyword: string, index: number): string {
  const inti = pickVariasi(PARAGRAF_INTI, index);
  const hukum = pickVariasi(PARAGRAF_HUKUM, index + 1);
  const praktik = pickVariasi(PARAGRAF_PRAKTIK, index + 2);
  return `**${keyword}** ${inti} ${hukum} ${praktik}`;
}

/**
 * Satu aliran materi. Judul markdown (#, ##, ###) sengaja ditampilkan sebagai
 * baris tebal biasa — bukan heading bertingkat — supaya materi remedial terbaca
 * sebagai satu bahan bacaan utuh tanpa sub-bab.
 */
function AliranMateri({ content }: { content: string }) {
  return (
    <div className="space-y-3">
      {content.split(/\r?\n/).map((line, index) => {
        const text = line.trim();
        if (!text) return null;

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

/* ══════════════════════════════════════════════════════════
   PANEL REMEDIAL — SATU MATERI UTUH (TANPA SUB-BAB)
   Semua topik yang lemah dilebur menjadi satu bahan bacaan.
   ══════════════════════════════════════════════════════════ */
export default function RemedialPanel({
  idMahasiswa,
  idModul,
  state,
  onChanged,
  onRetake,
}: Props) {
  const [isSavingConfirmation, setIsSavingConfirmation] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /* ── Lebur seluruh topik lemah menjadi satu materi ── */
  const materi = useMemo(() => {
    const topik =
      state.subTopikLemah && state.subTopikLemah.length > 0
        ? state.subTopikLemah.map((s) => ({
            id_sub_topik: s.id_sub_topik,
            judul: s.judul,
            loCode: s.loCode ?? null,
            keywords: s.keywords ?? null,
            remedialText: s.remedialText ?? null,
            masteryProbability: s.masteryProbability,
          }))
        : state.remedial.some((r) => r.id_sub_topik)
          ? Array.from(
              new Map(
                state.remedial
                  .filter((r) => r.id_sub_topik)
                  .map((r) => [r.id_sub_topik as number, r.judul || `Topik ${r.id_sub_topik}`]),
              ).entries(),
            ).map(([id, judul]) => ({
              id_sub_topik: id,
              judul,
              loCode: null as string | null,
              keywords: null as string | null,
              remedialText: null as string | null,
              masteryProbability: undefined as number | undefined,
            }))
          : [];

    const keywords = Array.from(
      new Set(
        topik
          .flatMap((t) => (t.keywords ?? "").split(/[,;|\n]/))
          .map((k) => k.trim())
          .filter(Boolean),
      ),
    );

    const teks = topik
      .map((t) => t.remedialText)
      .filter((t): t is string => Boolean(t && t.trim()));

    const mastery = topik
      .map((t) => t.masteryProbability)
      .filter((m): m is number => typeof m === "number");

    return {
      topik,
      keywords,
      teks,
      mastery: mastery.length
        ? mastery.reduce((a, b) => a + b, 0) / mastery.length
        : undefined,
      judul:
        topik.length === 1 && topik[0].judul
          ? topik[0].judul
          : "Materi Penguatan Remedial",
    };
  }, [state.subTopikLemah, state.remedial]);

  if (state.status !== "remedial" && state.status !== "retake") return null;

  async function konfirmasiMateri() {
    if (isSavingConfirmation || state.canRetake) return;
    setIsSavingConfirmation(true);
    setError(null);
    try {
      await markRemedialAttemptDone(idMahasiswa, idModul, state.lastAttemptKe);
      await onChanged();
    } catch (saveError) {
      console.error("Gagal menyimpan konfirmasi remedial:", saveError);
      const detail =
        saveError instanceof Error
          ? saveError.message
          : typeof saveError === "object" &&
              saveError !== null &&
              "message" in saveError &&
              typeof saveError.message === "string"
            ? saveError.message
            : "Periksa koneksi lalu coba lagi.";
      setError(`Gagal menyimpan konfirmasi remedial: ${detail}`);
    } finally {
      setIsSavingConfirmation(false);
    }
  }

  const pct = Math.min(100, Math.round((state.bestScore / state.passScore) * 100));

  return (
    <div className="space-y-5">
      {/* ─── 1. HEADER: status percobaan + target nilai ─── */}
      

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs font-semibold text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* ─── 2. SATU MATERI UTUH ─── */}
      <article className="overflow-hidden border-[#ffc94a]/20 bg-[#181133]/70 rounded-2xl shadow-sm sm:rounded-3xl">
        {/* Kepala materi */}
        <header className="relative overflow-hidden border-b border-[#ffc94a]/20 bg-gradient-to-r from-[#2a1d4f] via-[#221641] to-[#1b1238] px-4 py-3 sm:px-6 sm:py-5">
          <div className="pointer-events-none absolute -left-8 -top-10 h-24 w-24 rounded-full bg-[#ffc94a]/10 blur-xl sm:h-32 sm:w-32 sm:blur-2xl" />
          <div className="relative flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffc94a]/40 bg-[#ffc94a]/12 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#ffc94a] sm:text-xs">
              <BookMarked className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              Materi Remedial
            </span>
            {materi.mastery !== undefined && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-400/30 bg-[#7858ca]/20 px-2.5 py-1 text-[10px] font-bold text-[#d8c7ff] sm:text-xs">
                <Brain className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                Estimasi penguasaan {Math.round(materi.mastery * 100)}%
              </span>
            )}
          </div>
          <h2 className="relative mt-2 text-lg font-black leading-snug text-white sm:text-xl sm:mt-2.5">
            {materi.judul}
          </h2>
          <p className="relative mt-1 text-xs text-purple-200/75 sm:text-sm sm:mt-1.5">
            Bacalah sampai selesai — seluruh konsep yang belum dikuasai sudah digabung di sini.
          </p>
        </header>

        <div className="px-4 py-4 sm:px-6 sm:py-6 space-y-5 sm:space-y-6">
          {/* Konsep kunci gabungan — gabungkan langsung di bawah kepala materi */}
          {materi.keywords.length > 0 && (
            <section className="space-y-2">
              <p className="mb-1 flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider text-[#ffc94a] sm:text-xs sm:mb-2">
                <Compass className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                Konsep kunci
              </p>
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                {materi.keywords.map((keyword, index) => (
                  <span
                    key={`${keyword}-${index}`}
                    className="rounded-full border border-purple-400/30 bg-[#241748] px-2 py-0.5 text-[10px] font-bold text-purple-100 sm:px-2.5 sm:py-1 sm:text-xs"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Aliran materi: seluruh topik dilebur, tanpa pemisah sub-bab */}
          {materi.teks.length > 0 ? (
            <section className="space-y-4 sm:space-y-5 border-t border-purple-500/20 pt-4 sm:pt-5">
              {materi.teks.map((teks, index) => (
                <AliranMateri key={index} content={teks} />
              ))}
            </section>
          ) : materi.keywords.length > 0 ? (
            <section className="space-y-4 sm:space-y-5 border-t border-purple-500/20 pt-4 sm:pt-5">
              <p className="rounded-xl border border-[#ffc94a]/25 bg-[#ffc94a]/8 px-3 py-2 text-[11px] sm:text-xs leading-relaxed text-purple-100/85">
                Ada <strong className="font-black text-[#ffc94a]">{materi.keywords.length} konsep</strong> yang
                perlu kamu perkuat dari soal-soal yang belum tepat. Pelajari uraian singkat tiap konsep di
                bawah ini secara berurutan sebelum mengulang kuis.
              </p>
              {materi.keywords.map((keyword, index) => (
                <div
                  key={`${keyword}-${index}`}
                  className="flex items-start gap-2.5 border-b border-purple-500/15 pb-4 text-xs sm:text-sm leading-relaxed text-purple-100/90 last:border-b-0"
                >
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-[#ffc94a]" />
                  <p>{renderInline(buatParagrafRemedial(keyword, index))}</p>
                </div>
              ))}
            </section>
          ) : (
            <p className="border-t border-purple-500/20 pt-4 sm:pt-5 text-xs sm:text-sm leading-relaxed text-purple-200/70">
              Materi Learning Object belum diisi pengajar. Gunakan konsep kunci di atas sebagai panduan
              sementara, lalu konfirmasi untuk membuka kuis ulang.
            </p>
          )}

          {/* Potongan materi dosen terkait soal yang salah — tetap satu aliran */}
          {state.materiRemedial.length > 0 && (
            <section className="space-y-3 sm:space-y-4 border-t border-purple-500/20 pt-4 sm:pt-5">
              {state.materiRemedial.flatMap((lo) =>
                lo.chunks.map((chunk) => (
                  <div key={chunk.id_chunk} className="space-y-1.5 sm:space-y-2">
                    <p className="text-xs sm:text-sm font-black text-white">{chunk.judul}</p>
                    <AliranMateri content={chunk.isi} />
                  </div>
                )),
              )}
            </section>
          )}

          {/* Materi resmi modul */}
          {state.remedial.length > 0 && (
            <section className="space-y-2 sm:space-y-3 border-t border-purple-500/20 pt-4 sm:pt-5">
              <h3 className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider text-[#ffc94a] sm:text-xs sm:mb-2">
                <BookOpen className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                Materi pembelajaran resmi modul
              </h3>
              {state.remedial.map((r) => {
                const tautan = r.tipe === "teks" ? null : urlAman(r.konten);
                return (
                  <div
                    key={r.id_remedial}
                    className="border-b border-purple-500/15 py-3 sm:py-4 transition-colors"
                  >
                    <div className="flex items-start gap-2 sm:gap-3">
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                          state.canRetake || r.selesai
                            ? "bg-emerald-500 text-white"
                            : "border-2 border-purple-500/50 text-purple-400"
                        } sm:h-6 sm:w-6`}
                      >
                        {state.canRetake || r.selesai ? <CheckCircle2 className="h-3 w-3 sm:h-4 sm:w-4" /> : null}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold leading-snug text-white">{r.judul}</p>
                        {r.tipe === "teks" && r.konten && (
                          <p className="mt-1 sm:mt-2 whitespace-pre-line text-xs sm:text-sm leading-relaxed text-purple-100/85">
                            {r.konten}
                          </p>
                        )}
                        {r.tipe !== "teks" &&
                          (tautan ? (
                            <a
                              href={tautan}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 sm:mt-2 inline-flex items-center gap-1 text-[10px] sm:text-xs font-bold text-[#ffc94a] hover:text-[#fbd36e]"
                            >
                              {r.tipe === "video" ? "Putar video" : "Buka dokumen"}
                            </a>
                          ) : (
                            <p className="mt-0.5 text-[10px] sm:text-sm text-purple-400">Tautan tidak tersedia</p>
                          ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {materi.teks.length === 0 &&
            materi.keywords.length === 0 &&
            state.remedial.length === 0 &&
            state.materiRemedial.length === 0 && (
              <div className="flex items-start gap-2 rounded-xl border border-[#ffc94a]/30 bg-[#ffc94a]/10 p-3 sm:p-3.5 text-xs sm:text-sm text-purple-100/90">
                <Lightbulb className="mt-0.5 h-3 w-3 sm:h-4 sm:w-4 shrink-0 text-[#ffc94a]" />
                <span>
                  Materi remedial untuk modul ini belum tersedia dari pengajar. Kamu tetap dapat
                  mengonfirmasi dan mencoba kuis ulang.
                </span>
              </div>
            )}
        </div>

        {/* Footer aksi */}
        <footer className="border-t border-purple-500/20 bg-[#150f2a]/80 px-4 py-3 sm:px-6 sm:py-4">
          {state.canRetake ? (
            <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-between sm:gap-3">
              <p className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-emerald-300">
                <CheckCircle2 className="h-3 w-3 sm:h-4 sm:w-4" />
                Materi remedial sudah dikonfirmasi.
              </p>
              <button
                type="button"
                onClick={onRetake}
                className="inline-flex min-h-10 w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-black text-white shadow-[0_4px_15px_rgba(16,185,129,0.3)] transition hover:brightness-110"
              >
                <RotateCcw className="h-3 w-3 sm:h-4 sm:w-4" />
                Kerjakan kuis ulang
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={isSavingConfirmation}
              onClick={konfirmasiMateri}
              className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-4 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-black text-[#251a3d] shadow-[0_4px_15px_rgba(255,201,74,0.3)] transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60"
            >
              <CheckCircle2 className="h-3 w-3 sm:h-4 sm:w-4" />
              {isSavingConfirmation ? "Menyimpan konfirmasi..." : "Konfirmasi selesai membaca materi"}
            </button>
          )}
        </footer>
      </article>
    </div>
  );
}
