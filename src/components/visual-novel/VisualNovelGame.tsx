"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  DEFAULT_MENTOR,
  getMentorByAvatar,
  getMentorCharacterId,
  getSelectedMentor,
  MentorCharacter,
  saveSelectedMentor,
} from "@/constants/mentors";
import {
  getExpressionPortraitSrc,
  type Expression,
} from "@/lib/game/characterRegistry";
import { getModuleArc } from "@/lib/game/moduleStoryScript";
import type { CharacterId } from "@/lib/game/characterRegistry";
import { supabase } from "@/lib/supabase";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useGameAudio } from "@/hooks/useGameAudio";
import { getHeartsFromSatisfaction, MAX_HEARTS } from "@/lib/game/playerLevel";
import {
  simpanRiwayatJawaban,
  DEFAULT_PASS_SCORE,
  type ModulState,
} from "@/lib/remedial";
import {
  selectQuestionsForBktPlan,
  type AdaptiveLearningPlan,
} from "@/lib/adaptiveLearning";
import {
  fetchAdaptiveLearningPlan,
  recordAdaptiveResponses,
  isAdaptiveUnavailable,
} from "@/lib/adaptiveLearningClient";
import PauseMenu from "@/components/visual-novel/PauseMenu";
import CharacterSprite from "@/components/visual-novel/CharacterSprite";
import VnDialogCard from "@/components/visual-novel/VnDialogCard";
import {
  Sparkles,
  Trophy,
  RotateCcw,
  BookOpen,
  ArrowRight,
  AlertTriangle,
  Award,
  Brain,
  Heart,
  Maximize2,
  Minimize2,
  Lock,
  BookMarked,
  CheckCircle2,
  XCircle,
  Flame,
  Pause,
  Music,
  Music2,
  Volume2,
  VolumeX,
} from "lucide-react";

/** Typewriter hook — returns displayed text that grows one character at a time */
function useTypewriter(text: string, speed = 28): { displayed: string; isDone: boolean } {
  const [displayed, setDisplayed] = useState("");
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    setDisplayed("");
    setIsDone(false);
    if (!text) { setIsDone(true); return; }
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setDisplayed(text.slice(0, i));
      if (i >= text.length) { clearInterval(id); setIsDone(true); }
    }, speed);
    return () => clearInterval(id);
  }, [text, speed]);

  return { displayed, isDone };
}

export type SoalVN = {
  id_soal: number;
  id_sub_topik?: number | null;
  lo_code?: string | null;
  difficulty_rating?: number | null;
  pertanyaan: string;
  kasusKlien: string;
  pilihan: {
    id_jawaban: number;
    teks: string;
    is_benar: boolean;
    penjelasan: string;
  }[];
};

/** Reward nyata yang dikembalikan halaman induk setelah menyimpan hasil. */
export type MissionFinishReward = {
  xp: number;
  eloDelta?: number;
  eloAfter?: number;
};

type Props = {
  idModul: number;
  namaModul: string;
  parameterNilai?: number;
  jumlahSoalKuis?: number;
  onFinish?: (
    lulus: boolean,
    nilai: number,
  ) => void | MissionFinishReward | Promise<void | MissionFinishReward>;
  onAdaptiveProgressUpdated?: () => void | Promise<void>;
  onOpenRemedial: () => void;
  onExitFullscreen?: () => void;
  embeddedFullscreen?: boolean;
  modulState?: ModulState | null;
  remedialLocked?: boolean;
};

export default function VisualNovelGame({
  idModul,
  namaModul,
  parameterNilai = DEFAULT_PASS_SCORE,
  jumlahSoalKuis,
  onFinish,
  onAdaptiveProgressUpdated,
  onOpenRemedial,
  onExitFullscreen,
  embeddedFullscreen = false,
  modulState = null,
  remedialLocked,
}: Props) {
  const router = useRouter();
  const { profile } = useCurrentUser();

  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Ambil arc cerita untuk modul ini
  const moduleArc = getModuleArc(idModul);

  const [mentor, setMentor] = useState<MentorCharacter | null>(null);
  const [soalList, setSoalList] = useState<SoalVN[]>([]);
  const [questionBank, setQuestionBank] = useState<SoalVN[]>([]);
  const [adaptivePlan, setAdaptivePlan] = useState<AdaptiveLearningPlan | null>(null);
  const [adaptiveError, setAdaptiveError] = useState<string | null>(null);
  const [adaptiveStatus, setAdaptiveStatus] = useState<string | null>(null);
  const [hasAdaptiveQuestionSet, setHasAdaptiveQuestionSet] = useState(false);
  const [isSavingAdaptive, setIsSavingAdaptive] = useState(false);
  const adaptiveSubmissionKey = useRef<string | null>(null);
  const kepuasanRef = useRef(100);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<
    { id_soal: number; id_jawaban: number | null; is_benar: boolean; teks_soal: string; penjelasan: string }[]
  >([]);

  // State alur dialog
  // 'intro' -> 'narration' -> 'soal' -> 'feedback' -> 'narration' -> ... -> 'selesai'
  const [dialogStage, setDialogStage] = useState<"intro" | "narration" | "soal" | "feedback" | "selesai">("intro");
  // Intro phase: mentor speaks first, then client replies
  const [introPhase, setIntroPhase] = useState<"mentor" | "client">("mentor");
  // Feedback phase: client reacts first, then mentor reacts
  const [feedbackPhase, setFeedbackPhase] = useState<"client" | "mentor">("client");
  const [isSubmittingScore, setIsSubmittingScore] = useState(false);
  const [finishReward, setFinishReward] = useState<MissionFinishReward | null>(null);
  const [kepuasan, setKepuasan] = useState(100);
  // last answer correctness — used for feedback stage expression/text
  const [lastAnswerCorrect, setLastAnswerCorrect] = useState<boolean | null>(null);

  // Game feel: combo beruntun, kilat layar, dan menu jeda.
  const audio = useGameAudio({ bgmSrc: "/sounds/bgm-arena.mp3" });
  const { playSfx } = audio;
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [flash, setFlash] = useState<"correct" | "wrong" | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, []);
  // answer flash removed
  // const [answerFlash, setAnswerFlash] = useState<"correct" | "wrong" | null>(null);

  // Gate remedial: kuis terkunci jika status "remedial" dan belum semua remedial selesai (canRetake false)
  const isLocked =
    remedialLocked ??
    Boolean(
      modulState &&
        modulState.status === "remedial" &&
        modulState.canRetake === false,
    );

  // Ambil karakter mentor (sinkron dengan foto profil jika ada, default Ustadz Rayhan)
  useEffect(() => {
    const fromProfile = getMentorByAvatar(profile?.avatarUrl);
    if (fromProfile) {
      saveSelectedMentor(fromProfile.id);
      setMentor(fromProfile);
    } else {
      setMentor(getSelectedMentor());
    }
  }, [profile?.avatarUrl]);

  // Sinkronkan state fullscreen (termasuk saat user menekan Esc)
  useEffect(() => {
    const onChange = () => setIsFullscreen(document.fullscreenElement === containerRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch (e) {
      console.error("Fullscreen tidak didukung:", e);
    }
  };

  // Animasi bar kepuasan: turun dengan efek game saat jawaban salah
  useEffect(() => {
    const prev = kepuasanRef.current;
    if (kepuasan < prev) {
      kepuasanRef.current = kepuasan;
    } else {
      kepuasanRef.current = kepuasan;
    }
  }, [kepuasan]);

  // Ambil soal kuis dari database Supabase
  useEffect(() => {
    async function loadQuestions() {
      try {
        const [questionsResult, planResult] = await Promise.all([
          supabase
            .from("soal")
            .select("id_soal, soal, id_sub_topik, lo_code, difficulty_rating, jawaban(id_jawaban, jawaban, jawaban_benar, penjelasan)")
            .eq("id_modul", idModul)
            .order("id_soal", { ascending: true }),
          fetchAdaptiveLearningPlan(idModul)
            .then((plan) => ({ plan, error: null as string | null }))
            .catch((error: unknown) => ({
              plan: null,
              // BKT tidak berlaku (mis. user bukan mahasiswa) → jangan tampilkan
              // pesan error palsu; cukup nonaktifkan personalisasi diam-diam.
              error: isAdaptiveUnavailable(error)
                ? null
                : error instanceof Error
                  ? error.message
                  : "Gagal memuat personalisasi.",
            })),
        ]);
        const { data: dbQuestions, error } = questionsResult;
        setAdaptivePlan(planResult.plan);
        setAdaptiveError(
          planResult.error
            ? "Personalisasi belum tersedia. Kuis tetap dapat dikerjakan, tetapi rute BKT tidak aktif."
            : null,
        );

        if (!error && dbQuestions && dbQuestions.length > 0) {
          const mapped: SoalVN[] = dbQuestions.map((q: any) => ({
            id_soal: q.id_soal,
            id_sub_topik: q.id_sub_topik,
            lo_code: q.lo_code,
            difficulty_rating: q.difficulty_rating,
            pertanyaan: q.soal,
            kasusKlien: moduleArc.caseContextTemplate,
            pilihan: (q.jawaban || []).map((j: any) => ({
              id_jawaban: j.id_jawaban,
              teks: j.jawaban,
              // support both column names: jawaban_benar (older) and is_benar (newer)
              is_benar: !!(j.jawaban_benar ?? j.is_benar),
              penjelasan:
                j.penjelasan ||
                ((j.jawaban_benar ?? j.is_benar)
                  ? "Pilihan ini tepat sesuai dengan kaidah rukun dan syarat fiqih muamalah."
                  : "Pilihan ini kurang tepat karena belum memenuhi syarat keabsahan akad syariah."),
            })),
          }))
          // only keep soal that have at least 2 pilihan
          .filter((s) => s.pilihan.length >= 2);
          setQuestionBank(mapped);
          setHasAdaptiveQuestionSet(mapped.length > 0);
          setSoalList(selectQuestionsForBktPlan(mapped, planResult.plan, jumlahSoalKuis));
        } else {
          if (error) console.error("Gagal memuat bank soal visual novel:", error);
          setHasAdaptiveQuestionSet(false);
          // Fallback soal skenario studi kasus jika modul belum ada soal di DB
          const fallbackQuestions: SoalVN[] = [
            {
              id_soal: 101,
              pertanyaan: "Bagaimana hukum transaksi jual beli barang yang belum jelas spesifikasi dan waktu penyerahannya?",
              kasusKlien: "Halo Konsultan! Teman saya mengajak memesan barang pre-order tanpa keterangan waktu kirim dan jenis barang yang pasti. Bagaimana pandangan syariah terhadap kasus saya ini?",
              pilihan: [
                {
                  id_jawaban: 1,
                  teks: "Dilarang karena mengandung unsur Gharar (ketidakjelasan yang memicu sengketa).",
                  is_benar: true,
                  penjelasan: "Gharar dalam obyek akad dan waktu penyerahan dilarang oleh Rasulullah SAW karena merugikan salah satu pihak.",
                },
                {
                  id_jawaban: 2,
                  teks: "Boleh asal kedua pihak sama-sama ikhlas tanpa syarat apapun.",
                  is_benar: false,
                  penjelasan: "Kerelaan saja tidak membatalkan larangan gharar fakhisy (berat) yang bisa merusak akad.",
                },
                {
                  id_jawaban: 3,
                  teks: "Termasuk akad Salam yang sah tanpa ketentuan pembatasan.",
                  is_benar: false,
                  penjelasan: "Akad salam justru mewajibkan kejelasan kriteria, takaran, dan waktu penyerahan yang pasti.",
                },
                {
                  id_jawaban: 4,
                  teks: "Sah jika pembayaran dilakukan secara tunai di akhir.",
                  is_benar: false,
                  penjelasan: "Ketidakjelasan spesifikasi tetap membatalkan jual beli.",
                },
              ],
            },
            {
              id_soal: 102,
              pertanyaan: "Akad kemitraan usaha di mana satu pihak menyetor modal 100% dan pihak lain sebagai pengelola dinamakan...",
              kasusKlien: "Saya berencana membiayai usaha kuliner rekan saya secara penuh dan dia yang menjalankannya. Akad apa yang kami gunakan?",
              pilihan: [
                {
                  id_jawaban: 5,
                  teks: "Mudharabah",
                  is_benar: true,
                  penjelasan: "Mudharabah adalah akad kerjasama modal 100% dari Shahibul Maal dan keahlian dari Mudharib dengan nisbah bagi hasil yang disepakati.",
                },
                {
                  id_jawaban: 6,
                  teks: "Musyarakah",
                  is_benar: false,
                  penjelasan: "Musyarakah mengharuskan kedua belah pihak sama-sama menyetorkan modal.",
                },
                {
                  id_jawaban: 7,
                  teks: "Murabahah",
                  is_benar: false,
                  penjelasan: "Murabahah adalah akad jual beli dengan penegasan harga pokok dan keuntungan, bukan kemitraan modal.",
                },
                {
                  id_jawaban: 8,
                  teks: "Ijarah",
                  is_benar: false,
                  penjelasan: "Ijarah adalah sewa-menyewa atau upah tenaga kerja, bukan kemitraan laba rugi.",
                },
              ],
            },
            {
              id_soal: 103,
              pertanyaan: "Apakah tambahan uang atas pinjaman hutang pokok (Qardh) diperbolehkan dalam Islam?",
              kasusKlien: "Pemberi pinjaman meminta tambahan 5% dari total pinjaman sebagai biaya administrasi tanpa rincian riil. Bolehkah?",
              pilihan: [
                {
                  id_jawaban: 9,
                  teks: "Haram karena setiap pinjaman yang mensyaratkan manfaat lebih adalah Riba.",
                  is_benar: true,
                  penjelasan: "Kaidah fiqih menyatakan: 'Kullu qardin jarra manfa'atan fahuwa riba' (Setiap utang yang menarik manfaat bersyarat adalah riba).",
                },
                {
                  id_jawaban: 10,
                  teks: "Boleh asalkan nilainya di bawah tingkat inflasi bank konvensional.",
                  is_benar: false,
                  penjelasan: "Riba tetap haram berapapun persentasenya.",
                },
                {
                  id_jawaban: 11,
                  teks: "Boleh jika peminjam tidak merasa keberatan.",
                  is_benar: false,
                  penjelasan: "Riba dilarang syariat secara mutlak sekalipun ada kerelaan.",
                },
                {
                  id_jawaban: 12,
                  teks: "Boleh dengan akad hibah paksa.",
                  is_benar: false,
                  penjelasan: "Hibah yang dipersyaratkan di awal akad qardh dihukumi riba.",
                },
              ],
            },
          ];
          setQuestionBank(fallbackQuestions);
          setSoalList(fallbackQuestions);
        }
      } catch (e) {
        console.error("Gagal memuat soal visual novel:", e);
        setHasAdaptiveQuestionSet(false);
      }
    }

    loadQuestions();
  }, [idModul, namaModul, jumlahSoalKuis]);

  const currentSoal = soalList[currentIndex];

  function handleNextQuestion(answerRecords: typeof userAnswers) {
    if (currentIndex + 1 < soalList.length) {
      setCurrentIndex((prev) => prev + 1);
      setDialogStage("soal");
    } else {
      void finishNovelGame(answerRecords);
    }
  }

  const handleConfirmAnswer = (answerId: number) => {
    if (!currentSoal) return;

    const chosen = currentSoal.pilihan.find((p) => p.id_jawaban === answerId);
    const isCorrect = !!chosen?.is_benar;
    const updatedAnswers = [
      ...userAnswers,
      {
        id_soal: currentSoal.id_soal,
        id_jawaban: answerId,
        is_benar: isCorrect,
        teks_soal: currentSoal.pertanyaan,
        penjelasan: chosen?.penjelasan || "",
      },
    ];
    const wrongCount = updatedAnswers.filter((answer) => !answer.is_benar).length;
    const totalQuestions = Math.max(1, soalList.length);
    setKepuasan(Math.round(((totalQuestions - wrongCount) / totalQuestions) * 100));
    setUserAnswers(updatedAnswers);

    // Efek game: combo bertambah saat tepat, reset saat keliru.
    if (isCorrect) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setBestCombo((prev) => Math.max(prev, nextCombo));
      playSfx("correct");
    } else {
      setCombo(0);
      playSfx("wrong");
    }
    setFlash(isCorrect ? "correct" : "wrong");
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    flashTimerRef.current = setTimeout(() => setFlash(null), 1000);

    // Show feedback stage with emotional reaction, then advance on button click
    setLastAnswerCorrect(isCorrect);
    // flash removed
    // setTimeout(() => setAnswerFlash(null), 700);
    setFeedbackPhase("client");
    setDialogStage("feedback");
    // store updatedAnswers so the feedback "Lanjut" button can pass them along
    pendingAnswersRef.current = updatedAnswers;
  };

  // Ref to pass updatedAnswers from feedback stage to next-question handler
  const pendingAnswersRef = useRef<typeof userAnswers>([]);

  const handleChooseOption = (id_jawaban: number) => {
    handleConfirmAnswer(id_jawaban);
  };

  const saveAdaptiveProgress = async (
    answerRecords: typeof userAnswers = userAnswers,
  ) => {
    if (!hasAdaptiveQuestionSet || answerRecords.length === 0) return;

    // Validasi dan deduplikasi sebelum kirim ke server agar tidak terjadi
    // error "Daftar jawaban tidak valid" (id_soal duplikat atau id tidak valid)
    const validRecords: Array<{ id_soal: number; id_jawaban: number | null }> = [];
    const seenIds = new Set<number>();
    for (const r of answerRecords) {
      const idSoal = Number(r.id_soal);
      const idJawaban =
        r.id_jawaban === null ? null : Number(r.id_jawaban);
      if (
        !Number.isSafeInteger(idSoal) ||
        idSoal <= 0 ||
        seenIds.has(idSoal) ||
        (idJawaban !== null && (!Number.isSafeInteger(idJawaban) || idJawaban <= 0))
      ) {
        continue;
      }
      seenIds.add(idSoal);
      validRecords.push({ id_soal: idSoal, id_jawaban: idJawaban });
    }

    if (validRecords.length === 0) {
      setAdaptiveError("Tidak ada data jawaban yang valid untuk disimpan.");
      setIsSavingAdaptive(false);
      return;
    }

    setIsSavingAdaptive(true);
    setAdaptiveError(null);
    setAdaptiveStatus(null);
    adaptiveSubmissionKey.current ??= crypto.randomUUID();
    try {
      const result = await recordAdaptiveResponses(
        idModul,
        adaptiveSubmissionKey.current,
        validRecords,
      );
      setAdaptivePlan(result.plan);
      try {
        await onAdaptiveProgressUpdated?.();
      } catch (refreshError) {
        console.error("BKT tersimpan, tetapi status remedial gagal diperbarui:", refreshError);
      }
      if (result.unmapped > 0) {
        setAdaptiveError(
          `${result.unmapped} soal belum terhubung ke Learning Object dan tidak ikut menghitung penguasaan.`,
        );
      } else {
        setAdaptiveStatus("Progres penguasaan BKT berhasil diperbarui.");
      }
    } catch (error) {
      // Endpoint BKT hanya untuk mahasiswa. Jika user bukan mahasiswa (401/403),
      // nilai kuis tetap tersimpan — cukup lewati personalisasi tanpa error.
      if (isAdaptiveUnavailable(error)) {
        setAdaptiveError(null);
        setAdaptiveStatus(null);
      } else {
        console.error("Gagal memperbarui penguasaan BKT visual novel:", error);
        setAdaptiveError(
          "Nilai kuis tersimpan, tetapi progres personalisasi belum diperbarui. Kamu bisa mencoba lagi.",
        );
      }
    } finally {
      setIsSavingAdaptive(false);
    }
  };

  // Simpan hasil nilai ke progress_modul di Supabase
  const finishNovelGame = async (
    answerRecords: typeof userAnswers = userAnswers,
  ) => {
    setDialogStage("selesai");
    setIsSubmittingScore(true);

    const totalQuestions = soalList.length;
    const correctCount = answerRecords.filter((a) => a.is_benar).length;
    const finalScore = Math.round((correctCount / totalQuestions) * 100);
    const isPassed = finalScore >= parameterNilai;

    try {
      if (profile?.idMahasiswa) {
        await simpanRiwayatJawaban(
          profile.idMahasiswa,
          idModul,
          answerRecords.map(({ id_soal, id_jawaban, is_benar }) => ({
            id_soal,
            id_jawaban,
            is_benar,
          })),
        );

        // The module page owns attempt/progress/XP submission. Keep this
        // fallback only for callers that use the component without a parent.
        if (!onFinish) {
          await supabase.from("progress_modul").upsert(
            {
              id_mahasiswa: profile.idMahasiswa,
              id_modul: idModul,
              nilai: finalScore,
              selesai: isPassed,
              kuis_dicoba: true,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "id_mahasiswa,id_modul" },
          );

          if (isPassed) {
            await supabase
              .from("mahasiswa")
              .update({
                total_xp: (profile.totalXp || 0) + 100,
                total_poin: (profile.totalPoin || 0) + 50,
              })
              .eq("id_mahasiswa", profile.idMahasiswa);
          }
        }
      }
    } catch (e) {
      console.error("Gagal menyimpan progress visual novel:", e);
    } finally {
      await saveAdaptiveProgress(answerRecords);
      setIsSubmittingScore(false);
      playSfx(isPassed ? "win" : "lose");
      if (onFinish) {
        const reward = await onFinish(isPassed, finalScore);
        if (reward && typeof reward === "object") {
          setFinishReward(reward);
        }
      } else {
        // Tanpa halaman induk, komponen ini sendiri yang menulis XP legacy (+100).
        setFinishReward({ xp: isPassed ? 100 : 0 });
      }
    }
  };

  const totalQuestions = soalList.length || 1;
  const correctCount = userAnswers.filter((a) => a.is_benar).length;
  const finalScore = Math.round((correctCount / totalQuestions) * 100);
  const isPassed = finalScore >= parameterNilai;
  // Nyawa diturunkan dari kepuasan klien (sama seperti halaman /game).
  const heartsLeft = getHeartsFromSatisfaction(kepuasan);

  const handleStart = () => {
    // Start with narration if available, otherwise go straight to soal
    const hasNarration = (moduleArc.caseNarrations ?? []).length > 0;
    setDialogStage(hasNarration ? "narration" : "soal");
    setIntroPhase("mentor");
    containerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleRestartVN = () => {
    if (isLocked) return;
    setCurrentIndex(0);
    setUserAnswers([]);
    setKepuasan(100);
    setLastAnswerCorrect(null);
    setIntroPhase("mentor");
    setFeedbackPhase("client");
    setCombo(0);
    setBestCombo(0);
    setFlash(null);
    setIsPaused(false);
    setFinishReward(null);
    // setAnswerFlash(null); // flash removed
    const hasNarration = (moduleArc.caseNarrations ?? []).length > 0;
    setDialogStage(hasNarration ? "narration" : "soal");
    adaptiveSubmissionKey.current = null;
    setAdaptiveError(null);
    setAdaptiveStatus(null);
    setSoalList(
      hasAdaptiveQuestionSet
        ? selectQuestionsForBktPlan(questionBank, adaptivePlan, jumlahSoalKuis)
        : questionBank,
    );
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (dialogStage !== "selesai") setIsPaused((prev) => !prev);
        return;
      }

      if (isPaused) return;

      const target = event.target as HTMLElement | null;
      if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA") return;
      if (dialogStage === "selesai") return;
      // Biarkan tombol/link yang fokus menangani Enter & Spasi sendiri.
      if (target && (target.tagName === "BUTTON" || target.tagName === "A")) {
        if (event.key === "Enter" || event.key === " ") return;
      }

      if (dialogStage === "soal" && currentSoal) {
        const optionIndex = Number(event.key) - 1;
        if (optionIndex >= 0 && optionIndex < currentSoal.pilihan.length) {
          event.preventDefault();
          handleChooseOption(currentSoal.pilihan[optionIndex].id_jawaban);
        }
        return;
      }

      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (dialogStage === "intro" && !isLocked) {
        if (introPhase === "mentor" && moduleArc.clientGreeting) {
          setIntroPhase("client");
        } else {
          handleStart();
        }
      } else if (dialogStage === "narration") {
        // advance narration on Enter/Space
        const hasNarration = (moduleArc.caseNarrations ?? []).length > 0;
        const narrationText = hasNarration ? moduleArc.caseNarrations![currentIndex] : null;
        if (narrationText) setDialogStage("soal");
      } else if (dialogStage === "feedback") {
        if (feedbackPhase === "client") {
          setFeedbackPhase("mentor");
        } else {
          handleNextQuestion(pendingAnswersRef.current);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentSoal, dialogStage, isLocked, introPhase, feedbackPhase, isPaused]);

  // Progres bar: jumlah kasus yang sudah dijawab
  const progressPercent =
    dialogStage === "selesai"
      ? 100
      : soalList.length > 0
        ? Math.round((userAnswers.length / soalList.length) * 100)
        : 0;

  // Karakter klien tampil saat kasus berlangsung
  const showClient = dialogStage === "soal" || dialogStage === "narration" || dialogStage === "feedback" || dialogStage === "intro";
  const isIntro = dialogStage === "intro";
  const sceneBackground = moduleArc.background;
  const clientCharacterId: CharacterId = moduleArc.clientCharacterId;
  const clientAvatarSrc = (() => {
    const avatarMap: Record<CharacterId, string> = {
      teacher_male: "/game/npc-1.png",
      teacher_female: "/game/npc-2.png",
      student_male: "/game/student-1.png",
      student_female: "/game/student-2.png",
      npc_pedagang: "/game/npc-5.png",
      npc_banker: "/game/npc-4.png",
      npc_umkm: "/game/npc-6.png",
      npc_klien: "/game/npc-6-alt.png",
      npc_mahasiswa: "/game/npc-3.png",
      npc_koperasi: "/game/npc-6b.png",
    };
    return avatarMap[clientCharacterId] ?? "/game/student-1.png";
  })();
  const mentorExpression: Expression =
    dialogStage === "intro"
      ? introPhase === "mentor" ? "smile" : "normal"
      : dialogStage === "narration"
        ? "normal"
        : dialogStage === "soal"
          ? "thinking"
          : dialogStage === "feedback"
            ? (feedbackPhase === "mentor" ? (lastAnswerCorrect ? "happy" : "thinking") : "normal")
            : isPassed
              ? "happy"
              : "disappointed";
  const clientExpression: Expression =
    dialogStage === "intro"
      ? introPhase === "client" ? "smile" : "normal"
      : dialogStage === "feedback"
        ? (feedbackPhase === "client" ? (lastAnswerCorrect ? "happy" : "confused") : "normal")
        : dialogStage === "narration"
          ? "normal"
          : "thinking";
  const mentorCharacterId: CharacterId = getMentorCharacterId(mentor?.id ?? DEFAULT_MENTOR.id);
  // Typewriter for narration — must be top-level (Rules of Hooks)
  const narrationText = moduleArc.caseNarrations?.[currentIndex] ?? "";
  const { displayed: narDisplayed, isDone: narDone } = useTypewriter(narrationText);

  // Extra background characters (e.g. classroom / masjid crowd)
  const extraChars = moduleArc.extraCharacters ?? [];
  const AVATAR_MAP_EXTRA: Record<string, string> = {
    teacher_male:   "/game/npc-1.png",
    teacher_female: "/game/npc-2.png",
    student_male:   "/game/student-1.png",
    student_female: "/game/student-2.png",
    npc_pedagang:   "/game/npc-5.png",
    npc_banker:     "/game/npc-4.png",
    npc_umkm:       "/game/npc-6.png",
    npc_klien:      "/game/npc-6-alt.png",
    npc_mahasiswa:  "/game/npc-3.png",
    npc_koperasi:   "/game/npc-6b.png",
  };
  // Position slots for extra characters (spread between far-left and center)
  const EXTRA_POSITIONS = ["left-[18%]", "left-[30%]", "left-[42%]"];

  /**
   * activeSpeaker — determines which character is spotlit on stage.
   * "mentor"  → only mentor fully visible, client/extras dimmed.
   * "client"  → only client fully visible, mentor/extras dimmed.
   * "both"    → everyone fully visible (selesai, etc.).
   */
  const activeSpeaker: "mentor" | "client" | "both" = (() => {
    if (dialogStage === "intro") return introPhase === "mentor" ? "mentor" : "client";
    if (dialogStage === "narration") return "both";
    if (dialogStage === "soal") return "client";
    if (dialogStage === "feedback") return feedbackPhase === "client" ? "client" : "mentor";
    return "both"; // selesai
  })();

  const mentorSpotlight =
    activeSpeaker === "mentor" ? "active" : activeSpeaker === "client" ? "dim" : "neutral";
  const clientSpotlight =
    activeSpeaker === "client" ? "active" : activeSpeaker === "mentor" ? "dim" : "neutral";
  const extraSpotClass =
    activeSpeaker === "both"
      ? "opacity-45 saturate-[0.7] brightness-[0.75] blur-[0.5px]"
      : "opacity-30 saturate-[0.5] brightness-[0.6] blur-[0.8px]";

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden border-2 border-purple-500/40 bg-[#0b0618] text-white shadow-2xl flex flex-col justify-end select-none ${embeddedFullscreen
          ? "h-[100dvh] min-h-0 max-h-none rounded-none border-0"
          : isFullscreen
            ? "h-screen rounded-none"
            : "h-[calc(100dvh-96px)] min-h-[460px] max-h-[920px] rounded-3xl"
        }`}
    >
      {/* 1. SCENE BACKGROUND: Ruang Kelas / Kantor Konsultan */}
      <img
        src={sceneBackground}
        alt="Ruang Kelas Syariah Quest"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-50 brightness-[1.0] contrast-[1.06]"
        style={{ imageRendering: "auto" }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0618] via-[#0b0618]/75 to-[#0b0618]/35" />

      {/* Efek kilat jawaban benar / salah */}
      {flash && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-20 ${
            flash === "correct" ? "animate-flash-correct" : "animate-flash-wrong"
          }`}
        />
      )}

      {/* Transisi adegan setiap kasus baru dimulai */}
      {(dialogStage === "narration" || dialogStage === "soal") && (
        <div
          key={`wipe-${currentIndex}-${dialogStage}`}
          aria-hidden="true"
          className="animate-scene-wipe pointer-events-none absolute inset-0 z-20"
        />
      )}

      {/* TOP BAR (gaya pill seragam dengan StoryBriefing) */}
      <div className="relative z-30 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 lg:px-5 lg:py-4 [@media(max-height:540px)]:px-3 [@media(max-height:540px)]:py-1.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex min-w-0 items-center gap-2 rounded-2xl border border-[#ffc94a]/40 bg-[#1b1238]/90 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-[#ffc94a] shadow-lg backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#ffc94a]" />
              <span className="truncate">{namaModul}</span>
            </div>
            <span className="hidden rounded-xl border border-purple-400/30 bg-[#1b1238]/80 px-2.5 py-1 text-[11px] font-bold text-purple-200/90 backdrop-blur-md sm:inline">
              Kasus {isIntro ? 0 : Math.min(currentIndex + 1, soalList.length)} / {soalList.length}
            </span>
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5 sm:gap-2">
            {/* Nyawa dari kepuasan klien */}
            <div className="flex items-center gap-0.5 rounded-xl border border-rose-400/35 bg-[#1b1238]/90 px-2.5 py-1.5 backdrop-blur-md">
              {Array.from({ length: MAX_HEARTS }).map((_, idx) => {
                return (
                  <Heart
                    key={idx}
                    aria-hidden="true"
                    className={`h-3.5 w-3.5 transition-all ${
                      idx < heartsLeft
                        ? "fill-rose-500 text-rose-400 drop-shadow-[0_0_5px_rgba(244,63,94,0.9)]"
                        : "fill-transparent text-purple-500/40"
                    }`}
                  />
                );
              })}
            </div>

            {/* Combo */}
            {combo >= 2 && (
              <div className="animate-combo flex items-center gap-1 rounded-xl border border-[#ffc94a]/60 bg-gradient-to-r from-[#7c2d12]/90 to-[#b45309]/90 px-2.5 py-1.5 text-[10px] font-black text-[#ffe6a3] shadow-[0_0_14px_rgba(251,146,60,0.5)]">
                <Flame className="h-3 w-3 fill-[#ffc94a] text-[#ffc94a]" />
                <span className="tabular-nums">x{combo}</span>
              </div>
            )}

            {dialogStage === "soal" && (
              <div className="hidden items-center gap-1.5 rounded-xl border border-[#ffc94a]/35 bg-[#1b1238]/90 px-3 py-1.5 text-[11px] font-black text-[#ffc94a] backdrop-blur-md sm:flex">
                <Trophy className="h-3.5 w-3.5 text-[#ffc94a]" />
                <span>Target: {parameterNilai}%</span>
              </div>
            )}
            <button
              type="button"
              onClick={audio.toggleBgm}
              title={audio.bgmEnabled ? "Matikan musik latar" : "Nyalakan musik latar"}
              aria-label={audio.bgmEnabled ? "Matikan musik latar" : "Nyalakan musik latar"}
              className={`pointer-events-auto flex h-8 w-8 items-center justify-center rounded-xl border border-purple-400/40 bg-[#1b1238]/90 backdrop-blur-md transition hover:bg-purple-800/60 ${
                audio.bgmEnabled ? "text-[#ffc94a]" : "text-purple-400/60"
              }`}
            >
              {audio.bgmEnabled ? <Music2 className="h-4 w-4" /> : <Music className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={audio.toggleSfx}
              title={audio.sfxEnabled ? "Matikan efek suara" : "Nyalakan efek suara"}
              aria-label={audio.sfxEnabled ? "Matikan efek suara" : "Nyalakan efek suara"}
              className={`pointer-events-auto flex h-8 w-8 items-center justify-center rounded-xl border border-purple-400/40 bg-[#1b1238]/90 backdrop-blur-md transition hover:bg-purple-800/60 ${
                audio.sfxEnabled ? "text-[#ffc94a]" : "text-purple-400/60"
              }`}
            >
              {audio.sfxEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setIsPaused(true)}
              title="Jeda permainan (Esc)"
              aria-label="Jeda permainan"
              className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-xl border border-purple-400/40 bg-[#1b1238]/90 text-purple-200 backdrop-blur-md transition hover:bg-purple-800/60 hover:text-white"
            >
              <Pause className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? "Keluar layar penuh" : "Layar penuh"}
              aria-label={isFullscreen ? "Keluar layar penuh" : "Layar penuh"}
              className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-xl border border-purple-400/40 bg-[#1b1238]/90 text-purple-200 backdrop-blur-md transition hover:bg-purple-800/60 hover:text-white"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
            {embeddedFullscreen && onExitFullscreen && (
              <button
                type="button"
                onClick={onExitFullscreen}
                title="Keluar dari mode kuis penuh"
                aria-label="Keluar dari mode kuis penuh"
                className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-xl border border-purple-400/40 bg-[#1b1238]/90 text-purple-200 backdrop-blur-md transition hover:bg-purple-800/60 hover:text-white"
              >
                <Minimize2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Progress bar tipis */}
        <div className="mx-3 h-1 overflow-hidden rounded-full bg-white/10 sm:mx-5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#5740a0] via-[#7858ca] to-[#ffc94a] transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* ========================================================
          2. PANGGUNG KARAKTER — setengah badan & tertanam di belakang kotak dialog (sama seperti StoryBriefing)
      ======================================================== */}
      <div
        className={`pointer-events-none relative z-10 mx-auto -mb-7 min-h-0 w-full max-w-5xl flex-1 overflow-hidden sm:-mb-9 [@media(max-height:540px)]:-mb-5 ${
          flash === "wrong" ? "animate-hit" : ""
        }`}
      >
        {/* Karakter Tambahan — figuran latar (kelas, masjid, keramaian) */}
        {showClient && extraChars.map((ec, idx) => {
          const ecSrc = AVATAR_MAP_EXTRA[ec.characterId] ?? "/game/student-1.png";
          const ecPos = EXTRA_POSITIONS[idx] ?? "left-[42%]";
          return (
            <div
              key={ec.characterId + idx}
              className={`pointer-events-none absolute bottom-0 ${ecPos} z-0 flex h-full w-[26%] flex-col items-center justify-end transition-all duration-500 sm:w-[22%] ${extraSpotClass}`}
              aria-hidden="true"
            >
              <div className="relative flex h-full max-h-[460px] w-[140%] items-start justify-center overflow-hidden">
                <img
                  src={ecSrc}
                  alt={ec.name}
                  className="h-[195%] w-auto max-w-none drop-shadow-[0_4px_12px_rgba(10,5,25,0.50)] [@media(max-height:540px)]:h-[235%]"
                  style={{ imageRendering: "auto" }}
                />
              </div>
            </div>
          );
        })}

        {/* Klien (kiri) — karakter sesuai arc modul */}
        {showClient && (
          <CharacterSprite
            src={clientAvatarSrc}
            alt={moduleArc.clientName}
            name={moduleArc.clientName}
            position="left"
            framing="half"
            spotlight={clientSpotlight}
            expression={clientExpression}
            portraitSrc={getExpressionPortraitSrc(clientCharacterId, clientExpression)}
          />
        )}

        {/* Mentor (kanan) */}
        <CharacterSprite
          src={mentor?.avatar || DEFAULT_MENTOR.avatar}
          alt={mentor?.name || DEFAULT_MENTOR.name}
          name={mentor?.name || DEFAULT_MENTOR.name}
          position="right"
          framing="half"
          spotlight={mentorSpotlight}
          expression={mentorExpression}
          portraitSrc={getExpressionPortraitSrc(mentorCharacterId, mentorExpression)}
        />
      </div>

      {/* ========================================================
          3. TAHAP 1: DIALOG INTRO PENGAJAR
      ======================================================== */}
      {dialogStage === "intro" && (
        <VnDialogCard
          speaker={introPhase === "mentor" ? (mentor?.name || "Pengajar Pembimbing") : moduleArc.clientName}
          speakerPortrait={
            introPhase === "mentor"
              ? getExpressionPortraitSrc(mentorCharacterId, mentorExpression)
              : getExpressionPortraitSrc(clientCharacterId, clientExpression)
          }
          headerBadge={
            <span className="hidden rounded-full border border-[#ffc94a]/40 bg-[#1b1238]/60 px-2 py-0.5 text-[10px] font-black text-[#ffc94a] sm:inline-block">
              {moduleArc.chapterTitle}
            </span>
          }
          stepCount={moduleArc.clientGreeting ? 2 : 1}
          activeStep={introPhase === "mentor" ? 0 : 1}
          hintText="Enter / Spasi untuk lanjut · Esc untuk menjeda"
          footerLeft={
            <span className="flex min-w-0 items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
              <Sparkles className="h-3 w-3 shrink-0 text-[#ffc94a]" />
              <span className="truncate">{moduleArc.chapterTitle}</span>
            </span>
          }
          footerRight={
            introPhase === "mentor" && moduleArc.clientGreeting ? (
              <button
                type="button"
                onClick={() => setIntroPhase("client")}
                disabled={isLocked}
                className="group flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#5740a0] to-[#7858ca] px-4 py-2 text-xs font-black text-white shadow-lg transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>Dengarkan {moduleArc.clientName}</span>
                <ArrowRight className="h-4 w-4 stroke-[3] text-[#ffc94a] transition group-hover:translate-x-0.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStart}
                disabled={soalList.length === 0 || isLocked}
                className="group flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-4 py-2 text-xs font-black text-[#251a3d] shadow-[0_0_24px_rgba(255,201,74,0.4)] transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>{soalList.length === 0 ? "Memuat kasus..." : moduleArc.ctaLabel}</span>
                <ArrowRight className="h-4 w-4 stroke-[3] transition group-hover:translate-x-0.5" />
              </button>
            )
          }
        >
          {introPhase === "mentor" ? (
            <>
              {moduleArc.introNarration && (
                <p className="mb-2 border-l-2 border-purple-500/50 pl-3 text-xs italic leading-relaxed text-purple-300/80">
                  {moduleArc.introNarration}
                </p>
              )}
              <p className="min-h-[3.5rem] text-sm font-semibold leading-relaxed text-white sm:text-base [@media(max-height:540px)]:min-h-[2.25rem] [@media(max-height:540px)]:text-xs [@media(max-height:540px)]:leading-snug">
                &quot;{moduleArc.mentorIntroText}&quot;
              </p>
            </>
          ) : (
            <p className="min-h-[3.5rem] text-sm font-semibold italic leading-relaxed text-purple-100 sm:text-base [@media(max-height:540px)]:min-h-[2.25rem] [@media(max-height:540px)]:text-xs [@media(max-height:540px)]:leading-snug">
              &quot;{moduleArc.clientGreeting}&quot;
            </p>
          )}

          {isLocked && (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-950/30 p-2.5 text-xs text-rose-200">
              <Lock className="h-4 w-4 shrink-0 text-rose-400" />
              <span>
                Kuis terkunci. Nilai terakhir Anda ({modulState?.bestScore}%) di bawah target lulus ({modulState?.passScore}%). Selesaikan semua materi remedial terlebih dahulu sebelum mengerjakan kuis ulang.
              </span>
            </div>
          )}

          {(adaptivePlan || adaptiveError || adaptiveStatus) && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-violet-300/20 bg-violet-950/60 px-3 py-2 text-[10px] sm:text-xs">
              <div className="flex min-w-0 flex-1 items-start gap-2">
                <Brain className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" />
                <div className="min-w-0 text-violet-100">
                  <p>
                    {adaptivePlan?.nextLearningObject
                      ? `Rute BKT: ${adaptivePlan.nextLearningObject.judul} · Penguasaan ${Math.round(adaptivePlan.nextLearningObject.masteryProbability * 100)}% · ${adaptivePlan.difficulty.label}`
                      : adaptivePlan?.reason || adaptiveStatus}
                  </p>
                  {adaptiveError && <p className="mt-1 text-amber-200">{adaptiveError}</p>}
                  {adaptiveStatus && !adaptiveError && <p className="mt-1 text-emerald-200">{adaptiveStatus}</p>}
                </div>
              </div>
              {adaptiveError && hasAdaptiveQuestionSet && (
                <button
                  type="button"
                  onClick={() => void saveAdaptiveProgress()}
                  disabled={isSavingAdaptive || isSubmittingScore}
                  className="shrink-0 rounded-lg border border-violet-300/30 px-2.5 py-1 font-bold text-violet-100 transition hover:bg-violet-800/70 disabled:opacity-50"
                >
                  {isSavingAdaptive ? "Menyimpan..." : "Coba simpan progres"}
                </button>
              )}
            </div>
          )}
        </VnDialogCard>
      )}

      {/* ========================================================
          3b. NARASI CERITA SEBELUM SOAL
      ======================================================== */}
      {dialogStage === "narration" && narrationText && (
        <VnDialogCard
          speaker="— Narasi —"
          headerIcon={<BookMarked className="h-3.5 w-3.5 shrink-0 text-[#ffc94a]" />}
          headerRight={
            <span className="text-[10px] font-black uppercase tracking-wider text-purple-100/90">
              Kasus {currentIndex + 1} / {soalList.length}
            </span>
          }
          stepCount={soalList.length}
          activeStep={currentIndex}
          hintText="Enter / Spasi untuk lanjut · Esc untuk menjeda"
          footerLeft={
            <span className="flex min-w-0 items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
              <Sparkles className="h-3 w-3 shrink-0 text-[#ffc94a]" />
              <span className="truncate">{moduleArc.chapterTitle}</span>
            </span>
          }
          footerRight={
            <button
              type="button"
              onClick={() => setDialogStage("soal")}
              disabled={!narDone}
              className={`group flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#5740a0] to-[#7858ca] px-4 py-2 text-xs font-black text-white shadow-lg transition ${
                narDone ? "hover:brightness-110 active:scale-95" : "cursor-default opacity-50"
              }`}
            >
              <span>Lihat Pertanyaan</span>
              <ArrowRight className="h-4 w-4 stroke-[3] text-[#ffc94a] transition group-hover:translate-x-0.5" />
            </button>
          }
        >
          <p className="min-h-[4.5rem] text-sm italic leading-relaxed text-purple-200/90 sm:min-h-[4rem] sm:text-base [@media(max-height:540px)]:min-h-[2.5rem] [@media(max-height:540px)]:text-xs [@media(max-height:540px)]:leading-snug">
            {narDisplayed}
            {!narDone && <span className="ml-0.5 inline-block h-4 w-[2px] animate-pulse bg-[#ffc94a] align-middle" />}
          </p>
        </VnDialogCard>
      )}

      {/* ========================================================
          4. TAHAP 2: DIALOG PERTANYAAN STUDI KASUS DARI KLIEN
      ======================================================== */}
      {dialogStage === "soal" && currentSoal && (
        <VnDialogCard
          speaker={moduleArc.clientName}
          speakerPortrait={getExpressionPortraitSrc(clientCharacterId, clientExpression)}
          headerRight={
            <span className="text-[10px] font-black uppercase tracking-wider text-purple-100/90">
              Kasus {currentIndex + 1} / {soalList.length}
            </span>
          }
          stepCount={soalList.length}
          activeStep={currentIndex}
          bodyClassName="max-h-[46dvh] overflow-y-auto [@media(max-height:540px)]:max-h-[36dvh]"
          topSlot={
            <div className="rounded-2xl border border-purple-500/40 bg-[#0d0820]/90 px-3.5 py-2 shadow-lg backdrop-blur-xl [@media(max-height:540px)]:px-3 [@media(max-height:540px)]:py-1.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <Heart className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                  <span className="truncate text-[10px] font-black uppercase tracking-wider text-purple-100 sm:text-[11px]">
                    Kepuasan Klien
                  </span>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-black tabular-nums ${
                    kepuasan >= 60
                      ? "bg-emerald-400/15 text-emerald-300"
                      : kepuasan >= 30
                        ? "bg-amber-400/15 text-amber-300"
                        : "bg-rose-400/15 text-rose-300"
                  }`}
                >
                  {kepuasan}%
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Kepuasan klien"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={kepuasan}
                className="relative mt-1.5 h-2 w-full overflow-hidden rounded-full border border-white/10 bg-slate-950/90"
              >
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out"
                  style={{
                    width: `${kepuasan}%`,
                    background:
                      kepuasan >= 60
                        ? "linear-gradient(90deg, #16a34a, #4ade80)"
                        : kepuasan >= 30
                          ? "linear-gradient(90deg, #d97706, #fbbf24)"
                          : "linear-gradient(90deg, #dc2626, #fb7185)",
                  }}
                />
                {kepuasan < 30 && (
                  <div className="pointer-events-none absolute inset-0 animate-pulse rounded-full bg-rose-500/30" />
                )}
              </div>
            </div>
          }
          footerLeft={
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
              Pilih jawaban · atau tekan tombol 1–{Math.min(9, currentSoal.pilihan.length)}
            </span>
          }
        >
          <div className="flex flex-col gap-2.5 [@media(max-height:540px)]:gap-1.5">
            <div className="rounded-2xl border border-purple-500/30 bg-[#1b1238]/70 p-3 [@media(max-height:540px)]:p-2">
              <p className="mb-1 text-xs italic text-purple-300/90 [@media(max-height:540px)]:text-[11px]">&quot;{currentSoal.kasusKlien}&quot;</p>
              <h3 className="text-sm font-bold leading-snug text-white sm:text-base [@media(max-height:540px)]:text-xs">{currentSoal.pertanyaan}</h3>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 [@media(max-height:540px)]:gap-1.5">
              {currentSoal.pilihan.map((opsi, idx) => {
                const alphabet = ["A", "B", "C", "D"][idx] || "-";

                return (
                  <button
                    key={opsi.id_jawaban}
                    type="button"
                    onClick={() => handleChooseOption(opsi.id_jawaban)}
                    className="group flex items-start gap-2.5 rounded-xl border border-purple-500/35 bg-[#1b1238]/80 p-2.5 text-left text-purple-100 transition-all hover:border-[#ffc94a]/70 hover:bg-[#2a1d54] active:scale-[0.99] sm:p-3 [@media(max-height:540px)]:gap-2 [@media(max-height:540px)]:p-1.5"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#5740a0] text-xs font-black text-[#ffc94a] transition group-hover:bg-[#ffc94a] group-hover:text-[#251a3d] [@media(max-height:540px)]:h-5 [@media(max-height:540px)]:w-5 [@media(max-height:540px)]:text-[11px]">
                      {alphabet}
                    </span>
                    <span className="text-xs font-semibold leading-snug sm:text-sm [@media(max-height:540px)]:text-[11px]">{opsi.teks}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </VnDialogCard>
      )}

      {/* ========================================================
          4b. FEEDBACK STAGE — REAKSI KARAKTER BERGANTIAN
      ======================================================== */}
      {dialogStage === "feedback" && currentSoal && (() => {
        const isCorrect = lastAnswerCorrect ?? false;
        const mentorName = mentor?.name || "Pembimbing";
        const clientName = moduleArc.clientName;

        const mentorPools = {
          correct: [
            `"${mentorName} mengangguk puas — analisismu tepat sekali!"`,
            `"Bagus! ${mentorName} sangat senang dengan pilihanmu."`,
            `"Masya Allah, ${mentorName} bangga dengan jawabanmu!"`,
          ],
          wrong: [
            `"${mentorName} terlihat khawatir — sepertinya ada yang perlu dipertimbangkan lagi."`,
            `"${mentorName} menggeleng pelan. Menurutnya pilihan ini masih perlu dikaji ulang."`,
            `"${mentorName} tampak ragu — coba renungkan kaidahnya lebih dalam ya."`,
          ],
        };
        const clientPools = {
          correct: [
            `"${clientName} tersenyum lega — jawabanmu membuatnya lebih tenang!"`,
            `"${clientName} merasa puas dengan rekomendasi konsultannya."`,
            `"Wajah ${clientName} cerah — solusimu sangat meyakinkan!"`,
          ],
          wrong: [
            `"${clientName} tampak bingung — ia masih mencari jawaban yang lebih meyakinkan."`,
            `"${clientName} menggaruk kepala. Sepertinya ia butuh penjelasan yang lebih jelas."`,
            `"Ekspresi ${clientName} berubah ragu — solusi ini belum menjawab masalahnya."`,
          ],
        };

        const reactionText = (isCorrect ? clientPools.correct : clientPools.wrong)[currentIndex % 3];
        const mentorReactionText = (isCorrect ? mentorPools.correct : mentorPools.wrong)[currentIndex % 3];
        const isClientFeedback = feedbackPhase === "client";
        const isLastCase = currentIndex + 1 >= soalList.length;

        return (
          <VnDialogCard
            speaker={isClientFeedback ? clientName : mentorName}
            speakerPortrait={
              isClientFeedback
                ? getExpressionPortraitSrc(clientCharacterId, clientExpression)
                : getExpressionPortraitSrc(mentorCharacterId, mentorExpression)
            }
            headerBadge={
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-black ${
                  isCorrect
                    ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                    : "border-rose-400/50 bg-rose-500/20 text-rose-200"
                }`}
              >
                {isCorrect ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                {isCorrect ? "Tepat" : "Kurang tepat"}
              </span>
            }
            headerRight={
              isCorrect && combo >= 2 ? (
                <span className="animate-combo flex items-center gap-1 rounded-full bg-[#ffc94a] px-2 py-0.5 text-[10px] font-black text-[#2a1c0a]">
                  <Flame className="h-3 w-3 fill-current" />
                  x{combo}
                </span>
              ) : !isCorrect ? (
                <span className="text-[10px] font-bold text-rose-200/90">
                  Nyawa {heartsLeft}/{MAX_HEARTS}
                </span>
              ) : null
            }
            stepCount={2}
            activeStep={isClientFeedback ? 0 : 1}
            hintText="Enter / Spasi untuk lanjut · Esc untuk menjeda"
            footerLeft={
              <span className="flex min-w-0 items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
                <Heart
                  className={`h-3 w-3 shrink-0 ${
                    kepuasan >= 60 ? "text-emerald-400" : kepuasan >= 30 ? "text-amber-400" : "text-rose-400"
                  }`}
                />
                <span>Kepuasan Klien: {kepuasan}%</span>
              </span>
            }
            footerRight={
              isClientFeedback ? (
                <button
                  type="button"
                  onClick={() => setFeedbackPhase("mentor")}
                  className="group flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#5740a0] to-[#7858ca] px-4 py-2 text-xs font-black text-white shadow-lg transition hover:brightness-110 active:scale-95"
                >
                  <span>Dengarkan {mentorName}</span>
                  <ArrowRight className="h-4 w-4 stroke-[3] text-[#ffc94a] transition group-hover:translate-x-0.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleNextQuestion(pendingAnswersRef.current)}
                  className={`group flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black shadow-lg transition hover:brightness-110 active:scale-95 ${
                    isLastCase
                      ? "bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] text-[#251a3d] shadow-[0_0_24px_rgba(255,201,74,0.4)]"
                      : "bg-gradient-to-r from-[#5740a0] to-[#7858ca] text-white"
                  }`}
                >
                  <span>
                    {isLastCase ? "Lihat Hasil Evaluasi Misi" : "Lanjut Kasus Berikutnya"}
                  </span>
                  <ArrowRight
                    className={`h-4 w-4 stroke-[3] transition group-hover:translate-x-0.5 ${
                      isLastCase ? "text-[#251a3d]" : "text-[#ffc94a]"
                    }`}
                  />
                </button>
              )
            }
          >
            <p
              className={`min-h-[4rem] text-sm leading-relaxed sm:text-base ${
                isClientFeedback ? "font-semibold text-white" : "italic text-purple-100"
              }`}
            >
              {isClientFeedback ? reactionText : mentorReactionText}
            </p>
          </VnDialogCard>
        );
      })()}

      {/* ========================================================
          5. TAHAP 3: KESIMPULAN AKHIR & FITUR REMEDIAL
      ======================================================== */}
      {dialogStage === "selesai" && (
        <VnDialogCard
          speaker={isPassed ? "Misi Berhasil Diselesaikan!" : "Perlu Remedial Evaluasi"}
          speakerPortrait={getExpressionPortraitSrc(mentorCharacterId, isPassed ? "happy" : "disappointed")}
          headerBadge={
            <span className="hidden rounded-full border border-[#ffc94a]/40 bg-[#1b1238]/60 px-2 py-0.5 text-[10px] font-black text-[#ffc94a] sm:inline-block">
              {moduleArc.chapterTitle}
            </span>
          }
          maxWidthClass="max-w-3xl"
          bodyClassName="max-h-[54dvh] overflow-y-auto"
          footerLeft={
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
              Skor Akhir: {finalScore}% · Minimal {parameterNilai}%
            </span>
          }
          footerRight={
            isPassed ? (
              <>
                <button
                  type="button"
                  onClick={handleRestartVN}
                  className="flex items-center gap-1.5 rounded-xl border border-purple-500/30 px-3 py-2 text-[11px] font-bold text-purple-300 transition hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Mainkan Ulang</span>
                </button>
                <button
                  type="button"
                  onClick={() => router.push("/game/map")}
                  disabled={isSubmittingScore}
                  className="group flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-4 py-2 text-xs font-black text-[#251a3d] shadow-[0_0_24px_rgba(255,201,74,0.4)] transition hover:brightness-110 active:scale-95 disabled:opacity-60"
                >
                  <span>{isSubmittingScore ? "Menyimpan hasil..." : "Kembali ke Peta · Lanjutkan Cerita"}</span>
                  <ArrowRight className="h-4 w-4 stroke-[3] transition group-hover:translate-x-0.5" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleRestartVN}
                  className="flex items-center gap-1.5 rounded-xl border border-purple-500/30 px-3 py-2 text-[11px] font-bold text-purple-300 transition hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Ulang Kuis VN</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenRemedial}
                  className="group flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-4 py-2 text-xs font-black text-[#251a3d] shadow-[0_0_24px_rgba(255,201,74,0.4)] transition hover:brightness-110 active:scale-95"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>Buka Pembahasan Remedial</span>
                  <ArrowRight className="h-4 w-4 stroke-[3] transition group-hover:translate-x-0.5" />
                </button>
              </>
            )
          }
        >
          <div className="flex flex-col items-center text-center">
            {isPassed ? (
              <>
                <div className="mb-2 flex h-12 w-12 animate-bounce items-center justify-center rounded-2xl border-2 border-emerald-400 bg-emerald-500/20 shadow-[0_0_20px_rgba(16,185,129,0.45)]">
                  <Award className="h-7 w-7 text-emerald-400" />
                </div>
                <p className="text-sm font-black text-emerald-300">
                  Skor Akhir: {finalScore}% (Minimal Lulus: {parameterNilai}%)
                </p>
                <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-purple-200/85 sm:text-sm">
                  &quot;{moduleArc.successMessage}&quot;
                </p>

                <div className="mt-3 flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-purple-500/30 bg-[#1b1238]/80 px-4 py-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-black text-[#ffc94a]">
                    <Sparkles className="h-4 w-4 text-[#ffc94a]" />
                    <span>
                      {isSubmittingScore
                        ? "Menghitung XP..."
                        : `+${finishReward?.xp ?? 0} XP Konsultan`}
                    </span>
                  </div>
                  {(finishReward?.eloDelta ?? 0) !== 0 && (
                    <div className="flex items-center gap-1.5 text-xs font-black text-emerald-300">
                      <Trophy className="h-4 w-4 text-emerald-400" />
                      <span>
                        {(finishReward?.eloDelta ?? 0) > 0 ? "+" : ""}
                        {finishReward?.eloDelta} Elo
                      </span>
                    </div>
                  )}
                  {bestCombo > 1 && (
                    <div className="flex items-center gap-1.5 text-xs font-black text-orange-300">
                      <Flame className="h-4 w-4 text-orange-400" />
                      <span>Combo terbaik x{bestCombo}</span>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-rose-400 bg-rose-500/20 shadow-[0_0_20px_rgba(244,63,94,0.45)]">
                  <AlertTriangle className="h-7 w-7 text-rose-400" />
                </div>
                <p className="text-sm font-black text-rose-300">
                  Skormu: {finalScore}% (Batas Minimal: {parameterNilai}%)
                </p>
                <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-purple-200/85 sm:text-sm">
                  &quot;{moduleArc.failMessage}&quot;
                </p>
              </>
            )}
          </div>
        </VnDialogCard>
      )}

      {/* ========================================================
          6. PAUSE MENU
      ======================================================== */}
      {isPaused && (
        <PauseMenu
          open={isPaused}
          chapterLabel={moduleArc.chapterTitle}
          missionLabel={namaModul}
          progress={{ current: userAnswers.length, total: soalList.length }}
          bestCombo={bestCombo}
          lives={heartsLeft}
          maxLives={MAX_HEARTS}
          onResume={() => setIsPaused(false)}
          onRestart={handleRestartVN}
          onExit={
            onExitFullscreen
              ? () => {
                  setIsPaused(false);
                  onExitFullscreen();
                }
              : () => router.push("/game/map")
          }
          exitLabel={onExitFullscreen ? "Keluar dari Kuis" : "Keluar ke Peta Kota"}
          audio={audio}
        />
      )}
    </div>
  );
}
