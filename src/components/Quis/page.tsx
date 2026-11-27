"use client";

// components/Quis/page.tsx  (menggantikan versi lama)
// Perubahan utama:
//  - Soal dimuat SEKALI setelah profil siap (tidak teracak ulang di tengah kuis)
//  - Jawaban disimpan per id_soal (bukan indeks)
//  - Pemilihan soal memakai Elo + mewakili tiap sub-topik (eloAdaptive.ts)
//  - Gagal simpan => tampil pesan + tombol "Coba simpan lagi" (attempt tidak dobel)
//  - Layar hasil menampilkan sub-topik yang perlu diperkuat
//  - onClaimXP & tombol "Klaim XP" dihapus (XP sudah ditambahkan server saat submit)

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { supabase } from "@/lib/supabase";
import { checkAndAwardModulBadges, type EarnedBadge } from "@/lib/badges";
import { Brain, Loader2, CheckCircle2, XCircle } from "lucide-react";
import {
  kalibrasiSoal,
} from "@/lib/eloAdaptive";
import {
  selectQuestionsForBktPlan,
  type AdaptiveLearningPlan,
} from "@/lib/adaptiveLearning";
import {
  fetchAdaptiveLearningPlan,
  recordAdaptiveResponses,
  isAdaptiveUnavailable,
} from "@/lib/adaptiveLearningClient";
import {
  getSubTopikModul,
  hitungPerSubTopik,
  subTopikLemah,
  type HasilSubTopik,
  type SubTopik,
} from "@/lib/subTopik";
import { submitAttemptModul, simpanRiwayatJawaban } from "@/lib/remedial";

type JawabanDB = {
  id_jawaban: number;
  id_soal: number;
  jawaban: string;
  jawaban_benar: boolean;
};

type SoalDB = {
  id_soal: number;
  id_modul: number;
  id_sub_topik: number | null;
  lo_code?: string | null;
  difficulty_rating?: number | null;
  soal: string;
  jawaban: JawabanDB[];
};

export type SubmitResult = {
  xp: number;
  eloDelta?: number;
  eloAfter?: number;
  attemptKe?: number;
};

type QuizProps = {
  /** Dipanggil saat mahasiswa lulus dan menekan "Lanjut". */
  onContinue?: (score: number) => void;
  /**
   * Dipanggil SEKALI tiap kuis selesai (lulus ATAU gagal). Induk yang menentukan
   * nilai final (mis. aturan deadline) lalu menyimpan attempt.
   */
  onSubmitAttempt?: (score: number) => Promise<SubmitResult | number | void>;
  /** Dipanggil saat gagal dan mahasiswa menekan "Lihat Materi Remedial". */
  onFailed?: () => void;
  onAdaptiveProgressUpdated?: () => void | Promise<void>;
  idModul: number;
  /** Nilai terbaik sebelumnya (jika sudah pernah mengerjakan). */
  initialScore?: number | null;
  passingGrade: number;
};

type Hasil = {
  skor: number;
  benar: number;
  salah: number;
  lulus: boolean;
  perSubTopik: HasilSubTopik[];
};

function AdaptivePlanCard({ plan }: { plan: AdaptiveLearningPlan | null }) {
  if (!plan) return null;
  const next = plan.nextLearningObject;
  const mastery = next ? Math.round(next.masteryProbability * 100) : 0;

  return (
    <aside
      aria-live="polite"
      className="mb-6 rounded-2xl border border-purple-500/35 bg-gradient-to-br from-[#241748] to-[#181133] p-4 shadow-[0_10px_25px_rgba(8,4,18,0.4)]"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-purple-500/40 bg-purple-500/15 text-[#ffc94a]">
          <Brain className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-black uppercase tracking-wide text-[#ffc94a]">
            Rute belajar personal · BKT
          </p>
          {next ? (
            <>
              <h3 className="mt-1 text-base font-extrabold text-white">
                Fokus: {next.judul}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-purple-200/80">{plan.reason}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-purple-300/80">
                <span>Estimasi penguasaan: {mastery}%</span>
                <span>Latihan: {plan.difficulty.label}</span>
                <span>{next.totalAnswers} respons tercatat</span>
              </div>
              <div
                role="progressbar"
                aria-label={`Estimasi penguasaan ${next.judul}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={mastery}
                className="mt-2 h-2 overflow-hidden rounded-full bg-purple-500/20"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] transition-all"
                  style={{ width: `${mastery}%` }}
                />
              </div>
            </>
          ) : (
            <p className="mt-1 text-sm leading-relaxed text-purple-200/80">{plan.reason}</p>
          )}
        </div>
      </div>
    </aside>
  );
}

export default function Quiz({
  onContinue,
  onSubmitAttempt,
  onFailed,
  onAdaptiveProgressUpdated,
  idModul,
  initialScore,
  passingGrade,
}: QuizProps) {
  const { profile } = useCurrentUser();
  const PASSING_GRADE = Math.min(100, Math.max(0, passingGrade));

  const [questions, setQuestions] = useState<SoalDB[]>([]);
  const [subTopik, setSubTopik] = useState<SubTopik[]>([]);
  const [adaptivePlan, setAdaptivePlan] = useState<AdaptiveLearningPlan | null>(null);
  const [adaptiveError, setAdaptiveError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [current, setCurrent] = useState(0);
  // id_soal -> id_jawaban yang dipilih
  const [answers, setAnswers] = useState<Record<number, number>>({});

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isFinished, setIsFinished] = useState(false);
  const [isRetaking, setIsRetaking] = useState(false);
  const [hasil, setHasil] = useState<Hasil | null>(null);

  const [earnedXp, setEarnedXp] = useState(0);
  const [eloInfo, setEloInfo] = useState<{ delta: number; after: number } | null>(null);
  const [newBadges, setNewBadges] = useState<EarnedBadge[]>([]);

  // true setelah attempt berhasil disimpan -> retry tidak membuat attempt ganda
  const attemptTersimpan = useRef(false);
  const adaptiveSubmissionKey = useRef<string | null>(null);

  // ---------------------------------------------------------------
  // MUAT SOAL (sekali per modul/mahasiswa; ulang hanya via reloadKey)
  // ---------------------------------------------------------------
  useEffect(() => {
    const idMahasiswa = profile?.idMahasiswa;
    if (!idModul || !idMahasiswa) return;

    let batal = false;

    (async () => {
      setIsLoading(true);
      setLoadError(null);

      try {
        const [soalRes, plan, daftarSubTopik] = await Promise.all([
          supabase.from("soal").select("*, jawaban(*)").eq("id_modul", idModul),
          // BKT tidak berlaku (mis. user bukan mahasiswa) → fallback null diam-diam
          fetchAdaptiveLearningPlan(idModul).catch((err: unknown) => {
            if (isAdaptiveUnavailable(err)) return null;
            throw err;
          }),
          // sub-topik opsional: kuis tetap jalan walau tabel belum dimigrasi
          getSubTopikModul(idModul).catch(() => [] as SubTopik[]),
        ]);

        if (soalRes.error) throw soalRes.error;
        if (batal) return;

        const semua = ((soalRes.data ?? []) as SoalDB[]).map((s) => ({
          ...s,
          // urutan opsi stabil (A, B, C... tidak berubah antar render)
          jawaban: [...(s.jawaban ?? [])].sort((a, b) => a.id_jawaban - b.id_jawaban),
        }));

        setSubTopik(daftarSubTopik);
        setAdaptivePlan(plan);
        setQuestions(selectQuestionsForBktPlan(semua, plan));
      } catch (err) {
        console.error("Gagal memuat soal:", err);
        if (!batal) setLoadError("Soal gagal dimuat. Periksa koneksi lalu coba lagi.");
      } finally {
        if (!batal) setIsLoading(false);
      } 
    })();

    return () => {
      batal = true;
    };
  }, [idModul, profile?.idMahasiswa, reloadKey]);

  // ---------------------------------------------------------------
  // PENILAIAN & PENYIMPANAN
  // ---------------------------------------------------------------
  const jawabanDipilih = (q: SoalDB) =>
    q.jawaban.find((j) => j.id_jawaban === answers[q.id_soal]);

  const simpan = async () => {
    const idMahasiswa = profile?.idMahasiswa;
    if (!idMahasiswa || !hasil) return;

    setSaveError(null);
    setAdaptiveError(null);

    try {
      const rows = questions.map((q) => {
        const dipilih = jawabanDipilih(q);
        return {
          id_soal: q.id_soal,
          id_jawaban: dipilih?.id_jawaban ?? null,
          is_benar: Boolean(dipilih?.jawaban_benar),
        };
      });

      if (!attemptTersimpan.current) {
        // Snapshot terakhir (dipakai memilih remedial) -- atomik di database
        await simpanRiwayatJawaban(idMahasiswa, idModul, rows);

        // Nilai akhir modul = nilai tertinggi; XP & Elo dihitung di SERVER (RPC)
        let xp = 0;
        let eloDelta: number | undefined;
        let eloAfter: number | undefined;

        if (onSubmitAttempt) {
          const r = await onSubmitAttempt(hasil.skor);
          if (typeof r === "number") {
            xp = r;
          } else if (r) {
            xp = r.xp;
            eloDelta = r.eloDelta;
            eloAfter = r.eloAfter;
          }
        } else {
          const r = await submitAttemptModul(idMahasiswa, idModul, hasil.skor);
          xp = r.xpDidapat;
          eloDelta = r.eloDelta;
          eloAfter = r.eloSesudah;
        }

        attemptTersimpan.current = true;
        setEarnedXp(xp);
        if (eloAfter !== undefined) setEloInfo({ delta: eloDelta ?? 0, after: eloAfter });

        // Kalibrasi rating soal: tidak boleh mengganggu mahasiswa
        void kalibrasiSoal(
          idMahasiswa,
          rows.map(({ id_soal, id_jawaban }) => ({ id_soal, id_jawaban })),
        );
      }

      try {
        adaptiveSubmissionKey.current ??= crypto.randomUUID();

        const adaptiveResult = await recordAdaptiveResponses(
          idModul,
          adaptiveSubmissionKey.current,
          rows.map(({ id_soal, id_jawaban }) => ({ id_soal, id_jawaban })),
        );

        setAdaptivePlan(adaptiveResult.plan);
        try {
          await onAdaptiveProgressUpdated?.();
        } catch (refreshError) {
          console.error("BKT tersimpan, tetapi status remedial gagal diperbarui:", refreshError);
        }
        if (adaptiveResult.unmapped > 0) {
          setAdaptiveError(
            `${adaptiveResult.unmapped} soal belum terhubung ke Learning Object dan tidak ikut menghitung penguasaan.`,
          );
        }
      } catch (adaptiveErr) {
        // Endpoint BKT hanya untuk mahasiswa. Jika 401/403 (mis. bukan mahasiswa),
        // nilai kuis tetap tersimpan — lewati personalisasi tanpa error palsu.
        if (isAdaptiveUnavailable(adaptiveErr)) {
          setAdaptiveError(null);
        } else {
          console.error("Gagal memperbarui penguasaan BKT:", adaptiveErr);
          setAdaptiveError(
            "Nilai kuis tersimpan, tetapi progres personalisasi belum diperbarui. Kamu bisa mencoba lagi.",
          );
        }
      }

      // Badge: non-kritis, gagal tidak membatalkan penyimpanan
      if (hasil.lulus) {
        try {
          const earned = await checkAndAwardModulBadges(idMahasiswa);
          if (earned.length > 0) setNewBadges(earned);
        } catch (badgeErr) {
          console.error("Gagal memeriksa badge:", badgeErr);
        }
      }
    } catch (err) {
      console.error("Gagal menyimpan hasil kuis:", err);
      setSaveError(
        "Hasil kuis belum tersimpan. Nilaimu masih ditampilkan di bawah; tekan “Coba simpan lagi”.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const selesai = async () => {
    const benar = questions.filter((q) => jawabanDipilih(q)?.jawaban_benar).length;
    const skor = Math.round((benar / questions.length) * 100);

    const perSubTopik = hitungPerSubTopik(
      questions.map((q) => ({
        id_sub_topik: q.id_sub_topik,
        is_benar: Boolean(jawabanDipilih(q)?.jawaban_benar),
      })),
      subTopik,
    );

    setHasil({
      skor,
      benar,
      salah: questions.length - benar,
      lulus: skor >= PASSING_GRADE,
      perSubTopik,
    });
    setIsFinished(true);
  };

  // `hasil` harus sudah ada di state sebelum simpan() dipanggil
  const [perluSimpan, setPerluSimpan] = useState(false);
  useEffect(() => {
    if (!isFinished || !hasil || !perluSimpan) return;
    setPerluSimpan(false);
    setIsSaving(true);
    simpan().finally(() => setIsSaving(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFinished, hasil, perluSimpan]);

  const handleNext = () => {
    if (current < questions.length - 1) {
      setCurrent(current + 1);
    } else {
      selesai().then(() => setPerluSimpan(true));
    }
  };

  const mulaiUlang = () => {
    // muat ulang soal dengan Elo terbaru; reset semua state hasil
    setAnswers({});
    setCurrent(0);
    setHasil(null);
    setIsFinished(false);
    setIsRetaking(true);
    setEarnedXp(0);
    setEloInfo(null);
    setNewBadges([]);
    setSaveError(null);
    setAdaptiveError(null);
    attemptTersimpan.current = false;
    adaptiveSubmissionKey.current = null;
    setReloadKey((k) => k + 1);
  };

  // ---------------------------------------------------------------
  // TAMPILAN
  // ---------------------------------------------------------------
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-purple-500/30 bg-[#181133]/80 py-20 shadow-[0_10px_25px_rgba(8,4,18,0.45)]">
        <Loader2 className="h-10 w-10 animate-spin text-[#ffc94a]" />
        <p className="font-bold text-purple-100">Mempersiapkan Soal Kuis...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-purple-500/30 bg-[#181133]/80 py-20 text-center shadow-[0_10px_25px_rgba(8,4,18,0.45)]">
        <p className="text-sm font-bold text-rose-300">{loadError}</p>
        <button
          onClick={() => setReloadKey((k) => k + 1)}
          className="rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-6 py-2.5 text-sm font-black text-[#251a3d] shadow-[0_6px_20px_rgba(255,201,74,0.3)] transition hover:brightness-110"
        >
          Coba Lagi
        </button>
      </div>
    );
  }
  if (questions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-purple-500/30 bg-[#181133]/80 py-20 text-center shadow-[0_10px_25px_rgba(8,4,18,0.45)]">
        <p className="text-xl font-bold text-purple-300">Belum Ada Kuis</p>
        <p className="text-sm text-purple-400">Dosen belum menambahkan soal untuk modul ini.</p>
      </div>
    );
  }

  // Sudah pernah mengerjakan -> tampilkan ringkasan sebelum mengulang
  if (initialScore !== null && initialScore !== undefined && !isRetaking && !isFinished) {
    const sudahLulus = initialScore >= PASSING_GRADE;
    return (
      <div className="mx-auto flex w-full max-w-md flex-col items-center justify-center gap-6 rounded-3xl border border-purple-500/30 bg-[#181133]/80 px-6 py-16 text-center shadow-[0_10px_25px_rgba(8,4,18,0.45)]">
        <div
          className={`mb-2 flex h-24 w-24 items-center justify-center rounded-full border-2 ${sudahLulus
            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
            : "border-rose-500/40 bg-rose-500/15 text-rose-300"
            }`}
        >
          {sudahLulus ? <CheckCircle2 className="h-12 w-12" /> : <XCircle className="h-12 w-12" />}
        </div>
        <div>
          <h2 className="mb-2 text-2xl font-black text-white">
            {sudahLulus ? "Kuis Telah Diselesaikan" : "Kuis Belum Lulus"}
          </h2>
          <p className="text-sm text-purple-200/70">Nilai terbaikmu sejauh ini:</p>
          <div className={`mt-4 text-5xl font-black ${sudahLulus ? "text-emerald-300" : "text-rose-300"}`}>
            {initialScore}%
          </div>
          {sudahLulus && (
            <p className="mt-4 rounded-xl border border-[#ffc94a]/30 bg-[#ffc94a]/10 px-4 py-2 text-xs font-bold text-[#ffc94a]">
              Mengulang kuis tetap bisa menambah XP, tetapi hanya 50% dari XP modul ini.
            </p>
          )}
        </div>
        <button
          onClick={() => setIsRetaking(true)}
          className="mt-6 w-full rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-6 py-3.5 font-black text-[#251a3d] shadow-[0_6px_24px_rgba(255,201,74,0.35)] transition-all hover:brightness-110"
        >
          Ulangi Kuis
        </button>
      </div>
    );
  }

  // ---------------- HASIL KUIS ----------------
  if (isFinished && hasil) {
    const isRepeat = initialScore !== null && initialScore !== undefined;
    const lemah = subTopikLemah(hasil.perSubTopik, PASSING_GRADE);

    const displayAvatar =
      profile?.avatarUrl ||
      "https://api.dicebear.com/7.x/micah/svg?seed=Pemain&backgroundColor=transparent";
    const displayName = profile?.namaMahasiswa || "Pemain Misterius";

    return (
      <div className="relative -m-4 flex min-h-[650px] w-full flex-col overflow-hidden rounded-3xl border border-purple-500/30 bg-[#140e28] p-5 text-purple-100 shadow-[0_8px_30px_rgba(8,4,18,0.55)] sm:p-6 md:m-0 md:p-10">
        <div className="mb-6 rounded-2xl border border-purple-500/30 bg-gradient-to-br from-[#4a3f7a] via-[#3d3466] to-[#2a224d] px-4 py-6 text-center text-white shadow-[0_10px_30px_rgba(61,52,102,0.4)] sm:px-6">
          <div className="mb-3 text-4xl">
            {hasil.lulus ? "🏆" : "💪"}
          </div>
          <h1 className="text-2xl font-black sm:text-3xl md:text-4xl">
            {hasil.lulus
              ? earnedXp > 0
                ? `Selamat! Kamu Meraih +${earnedXp} XP${isRepeat ? " (50%)" : ""}`
                : "Selamat! Kamu Lulus"
              : "Yah, Nilaimu Belum Cukup :("}
          </h1>
          <p className="mt-2 text-sm font-semibold text-[#e2dcff]">
            Nilai kamu {hasil.skor}% dari batas lulus {PASSING_GRADE}%
          </p>
          {eloInfo && (
            <p
              className={`mt-2 text-sm font-extrabold ${eloInfo.delta < 0 ? "text-[#fca5a5]" : "text-[#ffc94a]"
                }`}
            >
              {eloInfo.delta === 0
                ? `Elo ${eloInfo.after} (tidak berubah)`
                : `Elo ${eloInfo.after} (${eloInfo.delta > 0 ? "+" : ""}${eloInfo.delta})`}
            </p>
          )}
        </div>

        {saveError && (
          <div className="mx-auto mb-4 flex w-full max-w-xl flex-col items-center gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-center">
            <p className="text-sm font-bold text-rose-200">{saveError}</p>
            <button
              onClick={() => {
                setIsSaving(true);
                simpan().finally(() => setIsSaving(false));
              }}
              disabled={isSaving}
              className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {isSaving ? "Menyimpan..." : "Coba simpan lagi"}
            </button>
          </div>
        )}

        {adaptiveError && (
          <div className="mx-auto mb-4 flex w-full max-w-xl flex-col items-center gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-center">
            <p className="text-sm font-semibold text-amber-200">{adaptiveError}</p>
            {attemptTersimpan.current && (
              <button
                onClick={() => {
                  setIsSaving(true);
                  simpan().finally(() => setIsSaving(false));
                }}
                disabled={isSaving}
                className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-60"
              >
                Coba perbarui personalisasi
              </button>
            )}
          </div>
        )}

        <AdaptivePlanCard plan={adaptivePlan} />

        {newBadges.length > 0 && (
          <div className="mx-auto mb-4 mt-4 flex w-full max-w-xl flex-wrap justify-center gap-4">
            {newBadges.map((badge, i) => (
              <div
                key={i}
                className="flex animate-bounce items-center gap-3 rounded-2xl border border-[#ffc94a]/40 bg-[#ffc94a]/15 px-4 py-3 text-[#ffc94a] shadow-[0_0_24px_rgba(255,201,74,0.2)]"
              >
                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-[#ffc94a]/40 bg-[#1b1238]">
                  <img src={badge.icon_url} alt={badge.nama_badge} className="h-full w-full object-contain p-1" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold uppercase tracking-wide opacity-80">Badge Baru!</span>
                  <span className="text-sm font-black">{badge.nama_badge}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        <Link
          href="/profile"
          className="group mx-auto mb-8 mt-4 flex w-fit cursor-pointer flex-col items-center justify-center gap-2"
        >
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-[#ffc94a]/50 bg-[#2b1f4d] shadow-sm transition-transform group-hover:scale-105">
            <img src={displayAvatar} alt="Avatar" className="h-full w-full object-cover p-1" />
          </div>
          <span className="text-lg font-bold text-white transition-colors group-hover:text-[#ffc94a]">
            {displayName}
          </span>
        </Link>

        <div className="mx-auto mb-6 w-full max-w-xl space-y-5">
          <div className="relative h-3 overflow-hidden rounded-full bg-purple-500/20">
            <div
              className={`absolute left-0 top-0 h-full rounded-full transition-all duration-1000 ${hasil.lulus ? "bg-gradient-to-r from-emerald-500 to-teal-400" : "bg-gradient-to-r from-rose-500 to-red-400"
                }`}
              style={{ width: `${hasil.skor}%` }}
            />
          </div>
          <div className="flex w-full justify-center gap-4">
            <div className="flex-1 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-2 py-3 text-center text-sm font-black text-emerald-300 shadow-sm md:text-base">
              {hasil.benar} benar
            </div>
            <div className="flex-1 rounded-2xl border border-rose-500/40 bg-rose-500/15 px-2 py-3 text-center text-sm font-black text-rose-300 shadow-sm md:text-base">
              {hasil.salah} salah
            </div>
            <div className="flex-1 rounded-2xl border border-purple-500/40 bg-purple-500/20 px-2 py-3 text-center text-sm font-black text-white shadow-sm md:text-base">
              {hasil.skor}%
            </div>
          </div>
        </div>

        {/* SUB-TOPIK YANG PERLU DIPERKUAT */}
        {hasil.perSubTopik.length > 0 && (
          <div className="mx-auto mb-8 w-full max-w-xl rounded-2xl border border-purple-500/30 bg-[#1b1238] p-4 shadow-sm">
            <p className="mb-3 text-sm font-extrabold text-white">
              {lemah.length > 0 ? "Perlu diperkuat" : "Penguasaan per sub-topik"}
            </p>
            <ul className="space-y-2">
              {(lemah.length > 0 ? lemah : hasil.perSubTopik).map((h) => (
                <li key={h.id_sub_topik} className="flex items-center justify-between gap-3 text-xs font-bold">
                  <span className="text-purple-100">{h.judul}</span>
                  <span
                    className={`rounded-full px-3 py-1 ring-1 ${h.benar / h.total < PASSING_GRADE / 100
                      ? "bg-rose-500/15 text-rose-300 ring-rose-500/40"
                      : "bg-emerald-500/15 text-emerald-300 ring-emerald-500/40"
                      }`}
                  >
                    {h.benar}/{h.total} benar
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <h2 className="mb-4 text-center text-xl font-black text-white">Review Kuis</h2>

        <div className="no-scrollbar mx-auto flex h-[400px] w-full max-w-3xl flex-col gap-4 overflow-y-auto rounded-2xl bg-[#0f0a1f] p-3 pb-28 sm:p-4">
          {questions.map((q, i) => {
            const dipilih = jawabanDipilih(q);
            const isCorrect = Boolean(dipilih?.jawaban_benar);
            const borderClass = isCorrect
              ? "border-l-4 border-l-emerald-500"
              : "border-l-4 border-l-rose-500";

            return (
              <div
                key={q.id_soal}
                className={`relative rounded-2xl border border-purple-500/25 bg-[#1b1238] p-4 text-purple-100 shadow-sm sm:p-5 ${borderClass}`}
              >
                <h3 className="mb-4 pr-8 text-[15px] font-bold leading-relaxed text-white">
                  {i + 1}. {q.soal}
                </h3>
                <div className="flex flex-col gap-2 pl-2">
                  {q.jawaban.map((opt, optIdx) => {
                    let textStyle = "text-purple-300/70 text-sm px-3 py-1.5";
                    if (isCorrect && opt.jawaban_benar) {
                      textStyle =
                        "text-emerald-300 font-bold text-sm bg-emerald-500/15 px-3 py-1.5 rounded-lg w-fit";
                    } else if (opt.id_jawaban === dipilih?.id_jawaban && !isCorrect) {
                      textStyle =
                        "text-rose-300 font-bold text-sm bg-rose-500/15 px-3 py-1.5 rounded-lg w-fit";
                    }
                    return (
                      <span key={opt.id_jawaban} className={textStyle}>
                        {String.fromCharCode(97 + optIdx)}. {opt.jawaban}
                      </span>
                    );
                  })}
                </div>
                <div className="absolute right-5 top-5">
                  {isCorrect ? (
                    <CheckCircle2 className="h-6 w-6 text-emerald-400" />
                  ) : (
                    <XCircle className="h-6 w-6 text-rose-400" />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Tombol aksi */}
        <div className="absolute bottom-0 left-0 right-0 z-10 flex flex-col items-center gap-3 rounded-b-3xl bg-gradient-to-t from-[#140e28] via-[#140e28] to-transparent px-5 pb-5 pt-12 sm:px-8">
          {!hasil.lulus && (
            <div className="mb-1 text-sm font-bold text-rose-300">
              {onFailed
                ? `*Syarat lulus: ${PASSING_GRADE}%. Pelajari materi remedial sebelum mengulang.`
                : `*Syarat lulus: ${PASSING_GRADE}%. Silakan coba lagi.`}
            </div>
          )}
          <div className="flex gap-4">
            {!hasil.lulus && onFailed ? (
              <button
                onClick={onFailed}
                disabled={isSaving}
                className="min-w-[140px] rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-8 py-3 text-center font-black text-[#251a3d] shadow-[0_6px_24px_rgba(255,201,74,0.35)] transition-all hover:brightness-110 disabled:opacity-60"
              >
                Lihat Materi Remedial
              </button>
            ) : (
              <button
                onClick={mulaiUlang}
                disabled={isSaving}
                className="min-w-[140px] rounded-xl border border-purple-500/40 bg-[#1b1238] px-8 py-3 text-center font-bold text-purple-200 transition-all hover:bg-[#241748] disabled:opacity-60"
              >
                Ulangi
              </button>
            )}
            {hasil.lulus && onContinue && (
              <button
                onClick={() => onContinue(hasil.skor)}
                disabled={isSaving || Boolean(saveError)}
                className="min-w-[140px] rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-8 py-3 text-center font-black text-[#251a3d] shadow-[0_6px_24px_rgba(255,201,74,0.35)] transition-all hover:brightness-110 disabled:opacity-60"
              >
                Lanjut
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ---------------- SOAL AKTIF ----------------
  const q = questions[current];
  const progressPercent = ((current + 1) / questions.length) * 100;
  const sudahJawab = answers[q.id_soal] !== undefined;

  return (
    <div className="mx-auto flex h-full w-full max-w-3xl flex-col rounded-3xl border border-purple-500/30 bg-[#181133]/80 px-4 py-6 shadow-[0_10px_25px_rgba(8,4,18,0.45)]">
      <AdaptivePlanCard plan={adaptivePlan} />
      <div className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-bold uppercase tracking-wider text-purple-300/70">
            Pertanyaan {current + 1} dari {questions.length}
          </span>
          <span className="text-sm font-extrabold text-[#ffc94a]">{Math.round(progressPercent)}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-purple-500/20">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <h2 className="mb-8 text-2xl font-black leading-snug text-white md:text-3xl">{q.soal}</h2>

      <div className="flex-1 space-y-4">
        {q.jawaban.map((opt, index) => {
          const isSelected = answers[q.id_soal] === opt.id_jawaban;
          return (
            <button
              key={opt.id_jawaban}
              onClick={() => setAnswers((prev) => ({ ...prev, [q.id_soal]: opt.id_jawaban }))}
              className={`group flex w-full items-center gap-4 rounded-2xl border-2 p-4 text-left transition-all ${isSelected
                ? "border-[#ffc94a] bg-[#ffc94a]/10 shadow-[0_0_20px_rgba(255,201,74,0.15)]"
                : "border-purple-500/25 bg-[#1b1238] hover:border-purple-400/60 hover:bg-purple-500/10"
                }`}
            >
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl text-sm font-black transition-colors ${isSelected
                  ? "bg-gradient-to-br from-[#ffc94a] to-[#fbd36e] text-[#251a3d]"
                  : "bg-purple-500/20 text-purple-300 group-hover:bg-purple-500/30"
                  }`}
              >
                {String.fromCharCode(65 + index)}
              </div>
              <span className={`text-[15px] font-semibold ${isSelected ? "text-[#ffc94a]" : "text-purple-100"}`}>
                {opt.jawaban}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-10 flex items-center justify-between border-t border-purple-500/25 pt-6">
        <button
          onClick={() => setCurrent((c) => Math.max(0, c - 1))}
          disabled={current === 0 || isSaving}
          className="px-6 py-3 text-sm font-bold text-purple-400 transition-colors hover:text-white disabled:opacity-30"
        >
          Sebelumnya
        </button>

        <button
          onClick={handleNext}
          disabled={!sudahJawab || isSaving}
          className="flex min-w-[160px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5740a0] to-[#7858ca] px-8 py-3.5 text-sm font-black text-white shadow-[0_6px_24px_rgba(120,88,202,0.4)] transition-colors hover:brightness-110 disabled:opacity-50"
        >
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Merekap...
            </>
          ) : current === questions.length - 1 ? (
            "Selesai & Cek Nilai"
          ) : (
            "Selanjutnya"
          )}
        </button>
      </div>
    </div>
  );
}