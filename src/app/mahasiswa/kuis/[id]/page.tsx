"use client";

import { useState, useEffect, use, useMemo } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  Loader2,
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  XCircle,
  ShieldAlert,
  PartyPopper,
  AlertTriangle,
  Clock,
  Zap,
  ScrollText,
  Sparkles,
  Trophy,
  Star,
} from "lucide-react";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useGameAudio } from "@/hooks/useGameAudio";
import { GameHUD } from "@/components/visual-novel";
import { getPlayerLevel } from "@/lib/game/playerLevel";
import { calculateMasteryScore, selectAdaptiveQuestions, shuffleQuestions, MAX_QUESTION_COUNT, type AdaptiveProgress } from "@/lib/adaptiveLearning";
import { formatDeadline, isPastDeadline } from "@/lib/deadline";

interface Option {
  id_jawaban: number;
  teks_jawaban: string;
  is_benar: boolean;
}

interface Question {
  id_soal: number;
  teks_soal: string;
  opsi: Option[];
}

interface DetailKuisRow {
  id_soal: number;
  id_jawaban: number;
}

type ExamResult = {
  finalScore: number;
  correctCount: number;
  totalQuestions: number;
  xpEarned: number;
};

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

function getStars(score: number) {
  if (score >= 90) return 3;
  if (score >= 75) return 2;
  if (score >= 60) return 1;
  return 0;
}

export default function UjianPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: quizId } = use(params);
  const router = useRouter();
  const { profile, isLoading: isProfileLoading } = useCurrentUser();
  const audio = useGameAudio({ bgmSrc: "/sounds/bgm-arena.mp3" });

  const [allQuestions, setAllQuestions] = useState<Question[]>([]);
  const [masteryScore, setMasteryScore] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [result, setResult] = useState<ExamResult | null>(null);
  const [quizName, setQuizName] = useState<string>("");

  // Deadline kuis (dari tabel quis) — hanya untuk informasi, tidak
  // memengaruhi nilai karena tidak ada lagi nilai minimal / pematokan nilai.
  const [deadline, setDeadline] = useState<string | null>(null);

  // ==========================================
  // Penjaga Gerbang Kuis
  // Kuis TIDAK BISA DIULANG sama sekali. Begitu ada satu baris riwayat
  // (apa pun nilainya), mahasiswa dianggap sudah pernah mengerjakan
  // dan tidak bisa membuka ujian ini lagi.
  // ==========================================
  const [hasTaken, setHasTaken] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Popup konfirmasi kustom (menggantikan window.confirm bawaan browser).
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmMessage, setConfirmMessage] = useState("");

  useEffect(() => {
    async function fetchQuiz() {
      setIsLoading(true);
      try {
        // 1. CEK KEAMANAN: Apakah mahasiswa ini sudah PERNAH mengerjakan
        // kuis ini (nilai berapa pun)? Kalau sudah, kunci total.
        if (profile?.idMahasiswa) {
          const { data: historyData } = await supabase
            .from('riwayat_ujian')
            .select('id')
            .eq('id_quis', quizId)
            .eq('id_mahasiswa', profile.idMahasiswa)
            .limit(1);

          if (historyData && historyData.length > 0) {
            setHasTaken(true);
            setIsLoading(false);
            return;
          }
        }

        // 2. Ambil nama & deadline kuis (informasi saja)
        const { data: quizMeta } = await supabase
          .from('quis')
          .select('nama_kuis, deadline')
          .eq('id_quis', quizId)
          .maybeSingle();

        setDeadline(quizMeta?.deadline ?? null);
        setQuizName(quizMeta?.nama_kuis ?? "");

        // 3. Ambil relasi soal dan jawaban dari kuis.
        // Data jawaban disimpan sebagai baris terpisah di detail_kuis, jadi
        // limit harus diterapkan setelah soal dikelompokkan, bukan di query ini.
        const { data: detailData, error: detailError } = await supabase
          .from('detail_kuis')
          .select('id_soal, id_jawaban')
          .eq('id_quis', quizId);

        if (detailError) throw detailError;

        const detailRows = (detailData ?? []) as DetailKuisRow[];
        const soalIds = [...new Set(detailRows.map((row) => row.id_soal))];
        const jawabanIds = [...new Set(detailRows.map((row) => row.id_jawaban))];

        if (soalIds.length > 0) {
          const { data: soalData, error: soalError } = await supabase
            .from('soal')
            .select('id_soal, soal')
            .in('id_soal', soalIds);

          if (soalError) throw soalError;

          const { data: jawabanData, error: jawabanError } = await supabase
            .from('jawaban')
            .select('id_jawaban, id_soal, jawaban, jawaban_benar')
            .in('id_jawaban', jawabanIds);

          if (jawabanError) throw jawabanError;

          const soalTextMap = new Map(
            (soalData ?? []).map((row) => [row.id_soal, row.soal]),
          );
          const jawabanMap = new Map<number, Option[]>();

          for (const answer of jawabanData ?? []) {
            const options = jawabanMap.get(answer.id_soal) ?? [];
            options.push({
              id_jawaban: answer.id_jawaban,
              teks_jawaban: answer.jawaban,
              is_benar: Boolean(answer.jawaban_benar),
            });
            jawabanMap.set(answer.id_soal, options);
          }

          const questions = soalIds
            .map((idSoal) => ({
              id_soal: idSoal,
              teks_soal: soalTextMap.get(idSoal) || "Teks soal tidak tersedia",
              opsi: jawabanMap.get(idSoal) ?? [],
            }))
            .filter((question) => question.opsi.length > 0);

          setAllQuestions(shuffleQuestions(questions).slice(0, MAX_QUESTION_COUNT));
        }

        const mahasiswaId = profile?.idMahasiswa;
        if (!mahasiswaId) return;

        const { data: progressData } = await supabase
          .from("progress_modul")
          .select("id_modul, nilai, selesai")
          .eq("id_mahasiswa", mahasiswaId);
        setMasteryScore(calculateMasteryScore((progressData ?? []) as AdaptiveProgress[]));

      } catch (err) {
        console.error("Gagal memuat ujian:", err);
      } finally {
        setIsLoading(false);
      }
    }

    // Tunggu profil selesai dimuat. Kalau profil tidak ada, hentikan loading
    // (sebelumnya layar "Mempersiapkan Lembar Ujian..." bisa tidak pernah selesai).
    if (isProfileLoading) return;
    if (!profile?.idMahasiswa) {
      setIsLoading(false);
      return;
    }
    fetchQuiz();
  }, [quizId, profile?.idMahasiswa, isProfileLoading]);

  const questions = useMemo(
    () => selectAdaptiveQuestions(allQuestions, masteryScore),
    [allQuestions, masteryScore],
  );

  const handleSelectOption = (idSoal: number, idJawaban: number) => {
    if (isSubmitted) return;
    setAnswers(prev => ({ ...prev, [idSoal]: idJawaban }));
  };

  // Dipanggil saat tombol "Kumpulkan" ditekan. Tidak langsung
  // mengirim jawaban — hanya menyiapkan pesan & membuka popup konfirmasi.
  const openSubmitConfirmation = () => {
    if (Object.keys(answers).length < questions.length) {
      setConfirmMessage(
        "Masih ada soal yang belum kamu jawab! Yakin ingin mengumpulkan ujian sekarang? Kuis ini tidak bisa diulang setelah dikumpulkan.",
      );
    } else {
      setConfirmMessage(
        "Kuis ini hanya bisa dikerjakan satu kali dan tidak bisa diulang. Yakin ingin mengumpulkan jawabanmu sekarang?",
      );
    }
    setShowConfirmModal(true);
  };

  // Logika pengumpulan jawaban sesungguhnya, dipisah dari popup
  // konfirmasi supaya hanya dijalankan setelah mahasiswa menekan "Ya,
  // Kumpulkan" pada popup.
  const performSubmit = async () => {
    setShowConfirmModal(false);
    setIsSubmitting(true);

    let correctCount = 0;

    questions.forEach(q => {
      const userAnswerId = answers[q.id_soal];
      const correctOption = q.opsi.find(opt => opt.is_benar);
      const isCorrect = correctOption && userAnswerId === correctOption.id_jawaban;

      if (isCorrect) {
        correctCount++;
      }
    });

    const finalScore = Math.round((correctCount / questions.length) * 100);

    setResult({
      finalScore,
      correctCount,
      totalQuestions: questions.length,
      xpEarned: correctCount * 10,
    });

    // ==========================================
    // TIDAK ADA NILAI MINIMAL. Setiap percobaan
    // (hanya sekali seumur hidup per mahasiswa per
    // kuis) selalu dicatat apa adanya ke riwayat_ujian.
    // XP diberikan berdasarkan jumlah jawaban benar.
    // ==========================================
    try {
      if (profile?.idMahasiswa) {
        // Cegah exploit tab ganda / submit dobel
        const { data: checkHistory } = await supabase
          .from('riwayat_ujian')
          .select('id')
          .eq('id_quis', quizId)
          .eq('id_mahasiswa', profile.idMahasiswa)
          .limit(1);

        if (!checkHistory || checkHistory.length === 0) {
          // 1. Catat riwayat DULU. Kalau gagal, XP tidak diberikan supaya
          //    tidak ada XP tanpa catatan (yang bisa dimanfaatkan berulang).
          const { error: insertError } = await supabase.from('riwayat_ujian').insert({
            id_quis: Number(quizId),
            id_mahasiswa: profile.idMahasiswa,
            nilai: finalScore,
            lulus: true, // tidak ada lagi konsep lulus/tidak lulus; ditandai selesai
          });

          if (insertError) {
            console.error("Gagal menyimpan riwayat ujian:", insertError);
          } else {
            // 2. Tambah XP sesuai jumlah jawaban benar (1 soal benar = 10 XP)
            const { data: mhsData } = await supabase
              .from('mahasiswa')
              .select('total_xp')
              .eq('id_mahasiswa', profile.idMahasiswa)
              .single();
            const currentXp = mhsData?.total_xp || 0;

            await supabase
              .from('mahasiswa')
              .update({ total_xp: currentXp + correctCount * 10 })
              .eq('id_mahasiswa', profile.idMahasiswa);
          }
        }
      }
    } catch (err) {
      console.error("Gagal menyimpan hasil ujian:", err);
    }

    // Suara hasil
    if (finalScore >= 60) audio.playSfx("correct");
    else audio.playSfx("wrong");
    if (finalScore >= 90) setTimeout(() => audio.playSfx("win"), 400);

    setIsSubmitted(true);
    setIsSubmitting(false);
  };

  const levelInfo = getPlayerLevel(profile?.totalXp ?? 0);

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-[#ffc94a]" />
        <p className="text-sm font-bold text-purple-200">Mempersiapkan Lembar Ujian...</p>
      </div>
    );
  }

  // ==========================================
  // Layar Penolakan (Sudah Pernah Mengerjakan)
  // Berlaku untuk nilai berapa pun karena kuis
  // tidak bisa diulang sama sekali.
  // ==========================================
  if (hasTaken) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center p-4">
        <div className="w-full max-w-lg animate-panel-in rounded-3xl border-2 border-emerald-500/40 bg-gradient-to-b from-[#1f153a] to-[#160f2d] p-8 text-center shadow-[0_20px_50px_rgba(8,4,18,0.6)] sm:p-10">
          <div className="mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-full border-2 border-emerald-400/40 bg-emerald-500/15">
            <ShieldAlert className="h-12 w-12 text-emerald-300" />
          </div>
          <h2 className="mb-3 text-2xl font-black text-white">Ujian Sudah Diselesaikan!</h2>
          <p className="mb-8 text-sm font-medium leading-relaxed text-purple-200/80">
            Kamu sudah pernah mengerjakan kuis ujian ini. Kuis hanya bisa dikerjakan satu kali dan tidak bisa diulang.
          </p>
          <button
            onClick={() => router.push('/mahasiswa/kuis')}
            className="w-full rounded-2xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-8 py-3.5 font-black text-[#251a3d] shadow-[0_6px_20px_rgba(255,201,74,0.35)] transition hover:brightness-110 active:scale-[0.98]"
          >
            Kembali ke Daftar Ujian
          </button>
        </div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 p-4">
        <div className="flex h-20 w-20 items-center justify-center rounded-full border border-rose-500/40 bg-rose-500/15">
          <XCircle className="h-10 w-10 text-rose-300" />
        </div>
        <p className="text-center text-lg font-bold text-white">
          Ujian ini belum tersedia atau ID Kuis salah.
        </p>
        <button
          onClick={() => router.push('/mahasiswa/kuis')}
          className="rounded-xl border border-purple-400/40 bg-[#2b1f4d] px-6 py-2.5 text-sm font-black text-purple-100 transition hover:bg-[#382a63]"
        >
          Kembali ke Daftar Ujian
        </button>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const late = isPastDeadline(deadline);
  const answeredCount = Object.keys(answers).length;
  const unansweredCount = questions.length - answeredCount;
  const stars = result ? getStars(result.finalScore) : 0;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 pb-6">
      {/* ================= HUD UJIAN ================= */}
      <div className="rounded-3xl border border-purple-500/30 bg-gradient-to-br from-[#221641] to-[#1b1238] p-3.5 shadow-[0_10px_30px_rgba(10,5,25,0.5)] sm:p-4">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#ffc94a]/40 bg-[#ffc94a]/15 text-[#ffc94a]">
              <ScrollText className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[9px] font-black uppercase tracking-[0.22em] text-[#ffc94a]">
                Lembar Evaluasi
              </p>
              <h1 className="truncate text-sm font-black text-white sm:text-base">
                {quizName || `Evaluasi Pemahaman #${quizId}`}
              </h1>
            </div>
          </div>

          {deadline && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-black ${
                late
                  ? "border border-rose-500/50 bg-rose-500/15 text-rose-300"
                  : "border border-sky-500/40 bg-sky-500/15 text-sky-300"
              }`}
            >
              <Clock className="h-3 w-3" />
              {formatDeadline(deadline)}
              {late && " (lewat)"}
            </span>
          )}
        </div>

        <GameHUD
          totalXp={profile?.totalXp ?? 0}
          koin={profile?.totalPoin ?? 0}
          chapterLabel={`Level ${levelInfo.level}`}
          missionLabel={`Soal ${Math.min(currentIndex + 1, questions.length)} dari ${questions.length}`}
          progress={{ current: answeredCount, total: questions.length }}
          audio={audio}
        />
      </div>

      {/* Aturan sekali kesempatan */}
      {!isSubmitted && (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
          <p className="text-[11px] font-semibold leading-relaxed text-amber-200/90">
            Kuis ini hanya bisa dikerjakan <span className="font-black">satu kali</span> dan tidak bisa diulang.
            Nilai dicatat apa adanya — tidak ada nilai minimal kelulusan.
          </p>
        </div>
      )}

      {!isSubmitted ? (
        <>
          {/* QUESTION CARD */}
          <div className="relative overflow-hidden rounded-3xl border-2 border-purple-500/30 bg-gradient-to-b from-[#1f153a] to-[#160f2d] p-5 shadow-[0_14px_35px_rgba(8,4,18,0.55)] sm:p-7">
            <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[#ffc94a]/10 blur-3xl" />

            <div className="relative mb-4 flex items-center gap-2">
              <span className="rounded-lg border border-[#ffc94a]/40 bg-[#ffc94a]/15 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-[#ffc94a]">
                Soal {currentIndex + 1}
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#120b26]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-purple-500 via-fuchsia-400 to-[#ffc94a] transition-all duration-500"
                  style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
                />
              </div>
            </div>

            <h2 className="relative mb-6 text-base font-bold leading-relaxed text-white sm:text-lg">
              {currentQ.teks_soal}
            </h2>

            <div className="space-y-3">
              {currentQ.opsi.map((opt, optIdx) => {
                const isSelected = answers[currentQ.id_soal] === opt.id_jawaban;
                return (
                  <button
                    key={opt.id_jawaban}
                    type="button"
                    onClick={() => handleSelectOption(currentQ.id_soal, opt.id_jawaban)}
                    aria-pressed={isSelected}
                    className={`flex w-full items-center gap-3 rounded-2xl border-2 p-3.5 text-left transition-all active:scale-[0.99] sm:p-4 ${
                      isSelected
                        ? "border-[#ffc94a]/70 bg-[#ffc94a]/12 shadow-[0_0_20px_rgba(255,201,74,0.18)]"
                        : "border-purple-500/25 bg-[#1a1233]/70 hover:border-purple-400/50 hover:bg-[#241748]"
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-black transition ${
                        isSelected
                          ? "bg-gradient-to-br from-[#ffc94a] to-[#d99a1e] text-[#2a1c0a]"
                          : "bg-[#2b1f4d] text-purple-300"
                      }`}
                    >
                      {OPTION_LETTERS[optIdx] ?? optIdx + 1}
                    </span>
                    <span
                      className={`text-sm font-semibold leading-snug sm:text-base ${
                        isSelected ? "text-white" : "text-purple-100/90"
                      }`}
                    >
                      {opt.teks_jawaban}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Navigasi */}
            <div className="mt-7 flex items-center justify-between border-t border-purple-500/20 pt-5">
              <button
                type="button"
                onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                disabled={currentIndex === 0 || isSubmitting}
                className="flex items-center gap-1.5 rounded-xl border border-purple-500/30 bg-[#1a1233] px-4 py-2.5 text-xs font-black text-purple-200 transition hover:bg-[#241748] disabled:opacity-30"
              >
                <ArrowLeft className="h-4 w-4" /> Sebelumnya
              </button>

              {currentIndex === questions.length - 1 ? (
                <button
                  type="button"
                  onClick={openSubmitConfirmation}
                  disabled={isSubmitting}
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-6 py-2.5 text-xs font-black text-white shadow-[0_4px_18px_rgba(16,185,129,0.35)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Kumpulkan <CheckCircle className="h-4 w-4" /></>}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setCurrentIndex(prev => Math.min(questions.length - 1, prev + 1))}
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-6 py-2.5 text-xs font-black text-[#251a3d] shadow-[0_4px_18px_rgba(255,201,74,0.35)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
                >
                  Selanjutnya <ArrowRight className="h-4 w-4 stroke-[3]" />
                </button>
              )}
            </div>
          </div>

          {/* NAVIGATOR SOAL */}
          <div className="rounded-2xl border border-purple-500/25 bg-[#181133]/80 p-3">
            <div className="mb-2 flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-purple-300/80">
              <span>Navigasi Soal</span>
              <span className="text-[#ffc94a]">
                {answeredCount}/{questions.length} terjawab
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {questions.map((q, idx) => {
                const isAnswered = answers[q.id_soal] !== undefined;
                const isCurrent = idx === currentIndex;
                return (
                  <button
                    key={q.id_soal}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`Ke soal ${idx + 1}${isAnswered ? " (terjawab)" : ""}`}
                    aria-current={isCurrent}
                    className={`h-7 w-7 rounded-lg text-[10px] font-black transition ${
                      isCurrent
                        ? "bg-[#ffc94a] text-[#251a3d] shadow-[0_0_10px_rgba(255,201,74,0.5)]"
                        : isAnswered
                          ? "border border-emerald-500/50 bg-emerald-500/20 text-emerald-300"
                          : "border border-purple-500/30 bg-[#1a1233] text-purple-300 hover:bg-[#241748]"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        /* =====================================================
            LAYAR HASIL — SELALU MUNCUL SETELAH SUBMIT
        ===================================================== */
        <div className="relative overflow-hidden rounded-3xl border-2 border-[#ffc94a]/40 bg-gradient-to-b from-[#1f153a] to-[#160f2d] p-7 text-center shadow-[0_20px_50px_rgba(8,4,18,0.6)] sm:p-10">
          <div className="pointer-events-none absolute -top-16 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-[#ffc94a]/15 blur-3xl" />

          <div className="relative mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-2xl border-2 border-[#ffc94a]/60 bg-[#ffc94a]/10 shadow-[0_0_30px_rgba(255,201,74,0.35)]">
            <PartyPopper className="h-12 w-12 animate-bounce text-[#ffc94a]" />
          </div>

          <div className="relative mb-3 flex items-center justify-center gap-2">
            {[1, 2, 3].map((i) => (
              <Star
                key={i}
                className={`h-8 w-8 transition-all duration-500 ${
                  i <= stars
                    ? "animate-combo fill-[#ffc94a] text-[#ffc94a] drop-shadow-[0_0_10px_rgba(255,201,74,0.8)]"
                    : "fill-transparent text-purple-500/40"
                }`}
                style={{ animationDelay: `${i * 140}ms` }}
              />
            ))}
          </div>

          <h2 className="relative text-2xl font-black text-white sm:text-3xl">Ujian Selesai!</h2>
          <p className="relative mb-6 mt-1 text-sm font-medium text-purple-200/80">
            Jawabanmu sudah tersimpan dan XP kamu sudah diperbarui.
          </p>

          {result && (
            <div className="relative mb-6 grid grid-cols-3 gap-2">
              <div className="rounded-2xl border border-purple-500/25 bg-[#140e28]/70 p-3">
                <p className="text-2xl font-black tabular-nums text-white">
                  {result.finalScore}
                  <span className="ml-0.5 text-[10px] font-bold text-purple-300">/100</span>
                </p>
                <p className="mt-0.5 text-[9px] font-black uppercase tracking-wider text-purple-300/80">Nilai</p>
              </div>
              <div className="rounded-2xl border border-[#ffc94a]/30 bg-[#ffc94a]/10 p-3">
                <p className="flex items-center justify-center gap-0.5 text-2xl font-black tabular-nums text-[#ffc94a]">
                  <Zap className="h-4 w-4 fill-[#ffc94a]" />+{result.xpEarned}
                </p>
                <p className="mt-0.5 text-[9px] font-black uppercase tracking-wider text-purple-300/80">XP</p>
              </div>
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                <p className="flex items-center justify-center gap-0.5 text-2xl font-black tabular-nums text-emerald-300">
                  <Trophy className="h-4 w-4" />
                  {result.correctCount}/{result.totalQuestions}
                </p>
                <p className="mt-0.5 text-[9px] font-black uppercase tracking-wider text-purple-300/80">Benar</p>
              </div>
            </div>
          )}

          <div className="relative mb-6 flex items-center justify-center gap-2 rounded-2xl border border-purple-500/25 bg-[#140e28]/60 px-4 py-2.5 text-xs font-bold text-purple-200">
            <Sparkles className="h-3.5 w-3.5 text-[#ffc94a]" />
            Total XP sekarang: {(profile?.totalXp ?? 0).toLocaleString("id-ID")}
            {result && ` → ${((profile?.totalXp ?? 0) + result.xpEarned).toLocaleString("id-ID")}`}
          </div>

          <button
            onClick={() => router.push('/mahasiswa/kuis')}
            className="relative w-full rounded-2xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-10 py-3.5 text-base font-black text-[#251a3d] shadow-[0_6px_20px_rgba(255,201,74,0.35)] transition hover:brightness-110 active:scale-[0.98] sm:w-auto"
          >
            Kembali ke Daftar Ujian
          </button>
        </div>
      )}

      {/* =====================================================
          POPUP KONFIRMASI KUMPULKAN JAWABAN
      ===================================================== */}
      {showConfirmModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => !isSubmitting && setShowConfirmModal(false)}
        >
          <div
            className="w-full max-w-md animate-panel-in rounded-3xl border border-purple-500/40 bg-gradient-to-b from-[#221641] to-[#160f2d] p-7 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${
                unansweredCount > 0 ? "bg-amber-500/15" : "bg-[#ffc94a]/15"
              }`}
            >
              <AlertTriangle
                className={`h-8 w-8 ${
                  unansweredCount > 0 ? "text-amber-400" : "text-[#ffc94a]"
                }`}
              />
            </div>

            <h3 className="mb-2 text-xl font-black text-white">
              {unansweredCount > 0 ? "Masih Ada Soal Kosong" : "Kumpulkan Jawaban?"}
            </h3>
            <p className="mb-7 text-sm font-medium leading-relaxed text-purple-200/80">
              {confirmMessage}
            </p>

            <div className="flex flex-col gap-2.5 sm:flex-row-reverse">
              <button
                type="button"
                onClick={performSubmit}
                disabled={isSubmitting}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-3 text-sm font-black text-white shadow-lg transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
              >
                {isSubmitting ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>Ya, Kumpulkan <CheckCircle className="h-4 w-4" /></>
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                disabled={isSubmitting}
                className="flex-1 rounded-xl border border-purple-500/40 bg-[#1a1233] px-5 py-3 text-sm font-black text-purple-200 transition hover:bg-[#241748] active:scale-[0.98] disabled:opacity-60"
              >
                Cek Lagi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
