"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { createPortal } from "react-dom";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useGameAudio } from "@/hooks/useGameAudio";
import { supabase } from "@/lib/supabase";
import {
  DEFAULT_MENTOR,
  getMentorByAvatar,
  getMentorCharacterId,
  getSelectedMentor,
} from "@/constants/mentors";
import {
  getCharacter,
  getExpressionPortraitSrc,
  getExpressionSrc,
  type CharacterId,
  type Expression,
} from "@/lib/game/characterRegistry";
import { formatDialogue } from "@/lib/game/dialogueFormatter";
import { getModuleBackground } from "@/lib/game/moduleBackgrounds";
import { getModuleArc } from "@/lib/game/moduleStoryScript";
import { getModulXpReward, MAX_HEARTS, getHeartsFromSatisfaction } from "@/lib/game/playerLevel";
import {
  getModulState,
  submitAttemptModul,
  simpanRiwayatJawaban,
  DEFAULT_PASS_SCORE,
  type ModulState,
} from "@/lib/remedial";
import {
  CharacterSprite,
  VnDialogCard,
  GameHUD,
  PauseMenu,
  MissionResultPanel,
} from "@/components/visual-novel";
import {
  Sparkles,
  MapPin,
  AlertCircle,
  BookOpen,
  Brain,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  Heart,
  Flame,
  CheckCircle2,
  XCircle,
} from "lucide-react";

const AVATAR_KEY = "sq_game_avatar";

type JawabanDB = {
  id_jawaban: number;
  id_soal: number;
  jawaban: string;
  jawaban_benar: boolean;
};

type SoalDB = {
  id_soal: number;
  id_modul: number;
  soal: string;
  jawaban: JawabanDB[];
};

type ModulDetail = {
  id_modul: number;
  nama_modul: string;
  id_level: number;
  parameter_nilai: number;
};

type Phase = "intro" | "narration" | "question" | "feedback" | "result";

export default function GamePage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-[#140e28] text-white">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-purple-500/30 border-t-[#ffc94a]" />
          <span className="ml-3 font-bold text-sm">Memuat Visual Novel...</span>
        </div>
      }
    >
      <GamePageContent />
    </Suspense>
  );
}

function GamePageContent() {
  const router = useRouter();
  const { profile, isLoading: isUserLoading } = useCurrentUser();
  const searchParams = useSearchParams();
  const modulIdParam = searchParams.get("modul");

  // Audio game: BGM + efek suara dengan preferensi tersimpan.
  const audio = useGameAudio({ bgmSrc: "/sounds/bgm-arena.mp3" });
  const { playSfx } = audio;

  // State Avatar & Karakter
  const [avatar, setAvatar] = useState<CharacterId | null>(null);

  // State Data Modul & Soal Aktual
  const [activeModul, setActiveModul] = useState<ModulDetail | null>(null);
  const [questions, setQuestions] = useState<SoalDB[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // State Gate Pembelajaran
  const [materiDilihat, setMateriDilihat] = useState<boolean | null>(null);
  const [modulState, setModulState] = useState<ModulState | null>(null);

  // Alur Visual Novel: intro → narration → question → feedback → result
  const [phase, setPhase] = useState<Phase>("intro");
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [lastAnswerWasCorrect, setLastAnswerWasCorrect] = useState<boolean | null>(null);

  // Meter kepuasan / nyawa
  const [satisfaction, setSatisfaction] = useState(100);

  // Combo beruntun & efek umpan balik
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [flash, setFlash] = useState<"correct" | "wrong" | null>(null);
  const [hitTick, setHitTick] = useState(0);
  const [damagePopup, setDamagePopup] = useState<string | null>(null);

  // Menu jeda
  const [isPaused, setIsPaused] = useState(false);

  // Record Jawaban Mahasiswa
  const [recordedAnswers, setRecordedAnswers] = useState<
    Array<{ id_soal: number; id_jawaban: number | null; is_benar: boolean }>
  >([]);

  // State Hasil Akhir
  const [isSavingResult, setIsSavingResult] = useState(false);
  const [finalResult, setFinalResult] = useState<{
    skor: number;
    benarCount: number;
    totalSoal: number;
    lulus: boolean;
    xpDidapat: number;
    eloSesudah: number;
    eloDelta: number;
  } | null>(null);
  const [isPortalReady, setIsPortalReady] = useState(false);

  // Handler keyboard disimpan di ref agar bisa didaftarkan sebelum early return
  // tanpa melanggar Rules of Hooks.
  const keyboardHandlerRef = useRef<((e: KeyboardEvent) => void) | null>(null);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Ambil Avatar Tersimpan (prioritaskan foto profil / pilihan mentor login, default pengajar laki-laki)
  useEffect(() => {
    const fromProfile = getMentorByAvatar(profile?.avatarUrl);
    if (fromProfile) {
      setAvatar(getMentorCharacterId(fromProfile.id));
      return;
    }
    if (profile?.authUserId) {
      const saved = localStorage.getItem(`${AVATAR_KEY}_${profile.authUserId}`) as CharacterId | null;
      if (saved) {
        setAvatar(saved);
        return;
      }
    }
    setAvatar(getMentorCharacterId(getSelectedMentor().id || DEFAULT_MENTOR.id));
  }, [profile]);

  // Muat Modul, Gate Materi, Remedial, dan Bank Soal Aktual dari Supabase
  useEffect(() => {
    let isCancelled = false;

    async function loadGameAndQuestions() {
      if (isUserLoading) return;
      setIsLoadingData(true);
      setErrorMessage(null);

      const studentId = profile?.idMahasiswa || 1;

      try {
        let targetModulId: number | null = modulIdParam ? Number(modulIdParam) : null;

        if (!targetModulId) {
          const { data: firstModul } = await supabase
            .from("modul")
            .select("id_modul")
            .eq("status", true)
            .order("id_modul", { ascending: true })
            .limit(1)
            .maybeSingle();

          if (firstModul) {
            targetModulId = firstModul.id_modul;
          }
        }

        if (!targetModulId) {
          targetModulId = 1;
        }

        const [modulRes, progressRes, stateRes, soalRes] = await Promise.all([
          supabase
            .from("modul")
            .select("id_modul, nama_modul, id_level, parameter_nilai")
            .eq("id_modul", targetModulId)
            .maybeSingle(),
          profile?.idMahasiswa
            ? supabase
                .from("progress_modul")
                .select("materi_dilihat")
                .eq("id_mahasiswa", studentId)
                .eq("id_modul", targetModulId)
                .maybeSingle()
            : Promise.resolve({ data: { materi_dilihat: true }, error: null }),
          profile?.idMahasiswa ? getModulState(studentId, targetModulId).catch(() => null) : Promise.resolve(null),
          supabase
            .from("soal")
            .select("id_soal, id_modul, soal, jawaban(id_jawaban, id_soal, jawaban, jawaban_benar)")
            .eq("id_modul", targetModulId),
        ]);

        if (isCancelled) return;

        if (modulRes.data) {
          setActiveModul(modulRes.data as ModulDetail);
        } else {
          setActiveModul({
            id_modul: targetModulId,
            nama_modul: "Pengantar Akad & Fiqih Muamalah",
            id_level: 1,
            parameter_nilai: DEFAULT_PASS_SCORE,
          });
        }

        setMateriDilihat(Boolean(progressRes.data?.materi_dilihat ?? true));
        setModulState(stateRes);

        const rawSoal = (soalRes.data ?? []) as any[];
        let formattedQuestions: SoalDB[] = rawSoal.map((s) => ({
          id_soal: s.id_soal,
          id_modul: s.id_modul,
          soal: s.soal,
          jawaban: [...(s.jawaban ?? [])].sort((a, b) => a.id_jawaban - b.id_jawaban),
        }));

        // Fallback studi kasus interaktif jika modul belum memiliki soal di database
        if (formattedQuestions.length === 0) {
          formattedQuestions = [
            {
              id_soal: 101,
              id_modul: targetModulId,
              soal: "Klien UMKM ingin mengajukan permodalan usaha dengan sistem bagi hasil tanpa bunga. Akad syariah manakah yang paling tepat untuk direkomendasikan?",
              jawaban: [
                { id_jawaban: 1, id_soal: 101, jawaban: "Akad Mudharabah atau Musyarakah dengan kesepakatan nisbah di awal", jawaban_benar: true },
                { id_jawaban: 2, id_soal: 101, jawaban: "Pinjaman qardh dengan tambahan bunga tetap 5% per bulan", jawaban_benar: false },
                { id_jawaban: 3, id_soal: 101, jawaban: "Jual beli gharar tanpa kepastian objek barang dagangan", jawaban_benar: false },
                { id_jawaban: 4, id_soal: 101, jawaban: "Sistem talangan dengan denda berbunga harian", jawaban_benar: false },
              ],
            },
            {
              id_soal: 102,
              id_modul: targetModulId,
              soal: "Dalam akad pembiayaan Murabahah, apakah penjual atau bank wajib memberitahukan harga perolehan pokok dan margin keuntungan?",
              jawaban: [
                { id_jawaban: 5, id_soal: 102, jawaban: "Wajib transparan memberitahukan harga beli pokok dan margin laba yang disepakati", jawaban_benar: true },
                { id_jawaban: 6, id_soal: 102, jawaban: "Tidak perlu memberitahukan margin laba kepada pembeli", jawaban_benar: false },
                { id_jawaban: 7, id_soal: 102, jawaban: "Harga pokok boleh disembunyikan agar pihak bank untung lebih besar", jawaban_benar: false },
                { id_jawaban: 8, id_soal: 102, jawaban: "Margin keuntungan ditentukan sepihak saat pelunasan", jawaban_benar: false },
              ],
            },
            {
              id_soal: 103,
              id_modul: targetModulId,
              soal: "Mengapa transaksi jual beli yang mengandung unsur ketidakjelasan berat (Gharar Fahisy) dilarang dalam syariat Islam?",
              jawaban: [
                { id_jawaban: 9, id_soal: 103, jawaban: "Karena berpotensi menimbulkan perselisihan dan merugikan salah satu pihak", jawaban_benar: true },
                { id_jawaban: 10, id_soal: 103, jawaban: "Karena keuntungan yang diperoleh terlalu sedikit", jawaban_benar: false },
                { id_jawaban: 11, id_soal: 103, jawaban: "Karena prosesnya memerlukan waktu lebih lama", jawaban_benar: false },
                { id_jawaban: 12, id_soal: 103, jawaban: "Hanya dilarang jika dilakukan di pasar tradisional", jawaban_benar: false },
              ],
            },
          ];
        }

        setQuestions(formattedQuestions);
      } catch (err: any) {
        console.error("Gagal memuat soal VN:", err);
        if (!isCancelled) {
          setErrorMessage("Terjadi kesalahan saat mempersiapkan soal visual novel.");
        }
      } finally {
        if (!isCancelled) setIsLoadingData(false);
      }
    }

    loadGameAndQuestions();

    return () => {
      isCancelled = true;
    };
  }, [isUserLoading, profile?.idMahasiswa, modulIdParam]);

  const isQuizActive = phase !== "result";

  useEffect(() => {
    setIsPortalReady(true);
    return () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isPortalReady || !isQuizActive) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isPortalReady, isQuizActive]);

  // Keyboard: semua tombol (termasuk Esc) ditangani handler per-render agar
  // selalu memakai state terbaru, sementara listener dipasang sekali saja.
  useEffect(() => {
    const dispatch = (event: KeyboardEvent) => keyboardHandlerRef.current?.(event);
    window.addEventListener("keydown", dispatch);
    return () => window.removeEventListener("keydown", dispatch);
  }, []);

  // Loading Screens
  if (isUserLoading || isLoadingData) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#140e28] text-white">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-purple-500/30 border-t-[#ffc94a]" />
        <p className="mt-4 text-sm font-bold tracking-wide text-purple-200">
          Menyiapkan Petualangan Visual Novel...
        </p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#140e28] p-6 text-white text-center">
        <p className="text-lg font-bold mb-4">Silakan login untuk mengakses permainan.</p>
        <Link href="/login" className="rounded-xl bg-[#5740a0] px-6 py-2.5 font-bold hover:bg-[#483387]">
          Halaman Login
        </Link>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#140e28] p-6 text-white text-center">
        <AlertCircle className="h-12 w-12 text-rose-400 mb-3" />
        <p className="text-lg font-bold mb-4">{errorMessage}</p>
        <Link href="/game/map" className="rounded-xl bg-[#5740a0] px-6 py-2.5 font-bold hover:bg-[#483387]">
          Kembali ke Peta Kota
        </Link>
      </div>
    );
  }

  // Gate 1: Materi Belum Dilihat
  if (activeModul && materiDilihat === false) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#140e28] p-6 text-white text-center">
        <div className="max-w-md rounded-3xl border border-[#ffc94a]/30 bg-[#21173d] p-8 shadow-2xl backdrop-blur-md">
          <BookOpen className="mx-auto h-12 w-12 text-[#ffc94a] mb-4" />
          <h2 className="text-2xl font-black mb-2 text-white">Materi Belum Selesai</h2>
          <p className="text-sm text-purple-200/80 mb-6 leading-relaxed">
            Untuk memulai kuis cerita modul <strong>{activeModul.nama_modul}</strong>, kamu perlu menyelesaikan materi pembelajarannya terlebih dahulu.
          </p>
          <div className="flex flex-col gap-3">
            <Link
              href={`/mahasiswa/modul/${activeModul.id_modul}`}
              className="rounded-xl bg-gradient-to-r from-[#ffc94a] to-amber-500 px-6 py-3 font-black text-[#21173d] shadow-lg hover:brightness-110"
            >
              Buka Materi Modul Sekarang
            </Link>
            <Link href="/game/map" className="text-xs text-purple-300 hover:underline py-1">
              Kembali ke Peta Kota
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Gate 2: Remedial Belum Selesai
  if (activeModul && modulState && modulState.status === "remedial" && !modulState.canRetake) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#140e28] p-6 text-white text-center">
        <div className="max-w-md rounded-3xl border border-rose-400/30 bg-[#21173d] p-8 shadow-2xl backdrop-blur-md">
          <Brain className="mx-auto h-12 w-12 text-rose-400 mb-4 animate-pulse" />
          <h2 className="text-2xl font-black mb-2 text-white">Remedial Diperlukan</h2>
          <p className="text-sm text-purple-200/80 mb-6 leading-relaxed">
            Nilai kuis sebelumnya belum mencapai batas minimal ({modulState.passScore}%). Selesaikan seluruh materi penguatan (remedial) sebelum kamu dapat mengulang kuis modul ini.
          </p>
          <div className="flex flex-col gap-3">
            <Link
              href={`/mahasiswa/modul/${activeModul.id_modul}`}
              className="rounded-xl bg-rose-600 px-6 py-3 font-bold text-white shadow-lg hover:bg-rose-700"
            >
              Buka Materi Remedial
            </Link>
            <Link href="/game/map" className="text-xs text-purple-300 hover:underline py-1">
              Kembali ke Peta Kota
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Jika bank soal kosong
  if (questions.length === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#140e28] p-6 text-white text-center">
        <div className="max-w-md rounded-3xl border border-white/10 bg-[#21173d] p-8 shadow-2xl backdrop-blur-md">
          <BookOpen className="mx-auto h-12 w-12 text-purple-400 mb-3" />
          <h2 className="text-xl font-bold mb-2">Soal Belum Tersedia</h2>
          <p className="text-sm text-purple-200/70 mb-6">
            Dosen belum menambahkan bank soal evaluasi untuk modul <strong>{activeModul?.nama_modul}</strong>.
          </p>
          <Link href="/game/map" className="rounded-xl bg-[#5740a0] px-6 py-2.5 font-bold hover:bg-[#483387]">
            Kembali ke Peta Kota
          </Link>
        </div>
      </div>
    );
  }

  // Karakter & Dialog Data
  const teacher = getCharacter(avatar || "teacher_male");
  const teacherName = teacher?.name || "Ustadz Rayhan (Mentor Fiqih)";
  const playerName = profile.namaMahasiswa || "Mahasiswa";
  const currentQ = questions[currentQuestionIndex];

  // Arc per modul (story context & client character)
  const moduleArc = getModuleArc(activeModul?.id_modul ?? 1);

  const hearts = getHeartsFromSatisfaction(satisfaction);
  const totalXpForHud = (profile.totalXp || 0) + (finalResult?.xpDidapat ?? 0);

  const resetSession = () => {
    setPhase("intro");
    setCurrentQuestionIndex(0);
    setSelectedOptionId(null);
    setLastAnswerWasCorrect(null);
    setRecordedAnswers([]);
    setFinalResult(null);
    setSatisfaction(100);
    setCombo(0);
    setBestCombo(0);
    setFlash(null);
    setDamagePopup(null);
    setIsPaused(false);
  };

  // Interaksi Pilihan & Submit
  const handleSelectAnswer = (option: JawabanDB) => {
    if (selectedOptionId !== null || isPaused) return;

    setSelectedOptionId(option.id_jawaban);
    const isCorrect = Boolean(option.jawaban_benar);
    setLastAnswerWasCorrect(isCorrect);

    if (isCorrect) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setBestCombo((prev) => Math.max(prev, nextCombo));
      playSfx("correct");
    } else {
      setCombo(0);
      playSfx("wrong");
      setHitTick((tick) => tick + 1);

      const totalQ = questions.length || 1;
      const damage = Math.max(1, Math.round(100 / totalQ));
      setSatisfaction((prev) => Math.max(0, prev - damage));
      setDamagePopup(`-${damage}%`);
    }

    setFlash(isCorrect ? "correct" : "wrong");
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    flashTimerRef.current = setTimeout(() => {
      setFlash(null);
      setDamagePopup(null);
    }, 1000);

    const newRecord = [
      ...recordedAnswers,
      {
        id_soal: currentQ.id_soal,
        id_jawaban: option.id_jawaban,
        is_benar: isCorrect,
      },
    ];
    setRecordedAnswers(newRecord);
    setPhase("feedback");
  };

  const handleNextStep = async () => {
    setSelectedOptionId(null);
    setLastAnswerWasCorrect(null);

    const nextIndex = currentQuestionIndex + 1;
    if (nextIndex < questions.length) {
      setCurrentQuestionIndex(nextIndex);
      // Jika arc punya narasi untuk kasus berikutnya, tampilkan dulu.
      const narration = moduleArc?.caseNarrations?.[nextIndex];
      setPhase(narration ? "narration" : "question");
    } else {
      await finishQuiz(recordedAnswers);
    }
  };

  const finishQuiz = async (
    answerRecords: Array<{ id_soal: number; id_jawaban: number | null; is_benar: boolean }> = recordedAnswers,
  ) => {
    if (!activeModul || !profile.idMahasiswa) return;
    setIsSavingResult(true);

    const correctCount = answerRecords.filter((a) => a.is_benar).length;
    const finalScore = Math.round((correctCount / questions.length) * 100);
    const passGrade = activeModul.parameter_nilai ?? DEFAULT_PASS_SCORE;
    const passed = finalScore >= passGrade;

    try {
      await simpanRiwayatJawaban(profile.idMahasiswa, activeModul.id_modul, answerRecords);
      const submitRes = await submitAttemptModul(profile.idMahasiswa, activeModul.id_modul, finalScore);

      setFinalResult({
        skor: finalScore,
        benarCount: correctCount,
        totalSoal: questions.length,
        lulus: passed,
        xpDidapat: submitRes.xpDidapat,
        eloSesudah: submitRes.eloSesudah,
        eloDelta: submitRes.eloDelta,
      });
    } catch (saveErr) {
      console.error("Gagal menyimpan hasil kuis VN:", saveErr);
      setFinalResult({
        skor: finalScore,
        benarCount: correctCount,
        totalSoal: questions.length,
        lulus: passed,
        xpDidapat: passed ? getModulXpReward(activeModul.id_level) : 0,
        eloSesudah: 1000,
        eloDelta: passed ? 10 : -10,
      });
    } finally {
      setIsSavingResult(false);
      setPhase("result");
      playSfx(passed ? "win" : "lose");
    }
  };

  // Update handler keyboard setiap render (setelah currentQ & helpers tersedia)
  keyboardHandlerRef.current = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      if (phase !== "result") setIsPaused((prev) => !prev);
      return;
    }

    if (isPaused) return;

    const target = event.target as HTMLElement | null;
    if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA") return;

    // Biarkan tombol/link yang sedang fokus menangani Enter & Spasi sendiri.
    if (phase === "result") return;
    if (target && (target.tagName === "BUTTON" || target.tagName === "A")) {
      if (event.key === "Enter" || event.key === " ") return;
    }

    if (phase === "question" && currentQ && selectedOptionId === null) {
      const optionIndex = Number(event.key) - 1;
      if (optionIndex >= 0 && optionIndex < currentQ.jawaban.length) {
        event.preventDefault();
        handleSelectAnswer(currentQ.jawaban[optionIndex]);
      }
      return;
    }

    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();

    if (phase === "intro") {
      const firstNarration = moduleArc?.caseNarrations?.[0];
      setPhase(firstNarration ? "narration" : "question");
    } else if (phase === "narration") {
      setPhase("question");
    } else if (phase === "feedback") {
      void handleNextStep();
    }
  };

  // Ekspresi karakter
  let teacherExpression: Expression = "normal";
  if (phase === "intro") teacherExpression = "smile";
  else if (phase === "narration") teacherExpression = "normal";
  else if (phase === "question") teacherExpression = "thinking";
  else if (phase === "feedback") {
    teacherExpression = lastAnswerWasCorrect ? "happy" : "thinking";
  } else if (phase === "result") {
    teacherExpression = finalResult?.lulus ? "happy" : "disappointed";
  }
  const clientExpression: Expression =
    phase === "feedback"
      ? lastAnswerWasCorrect
        ? "happy"
        : "confused"
      : phase === "narration" ? "normal" : "thinking";

  // Teks Dialog
  let dialogText = "";
  let speakerLabel = teacherName;

  // Mapping clientCharacterId → PNG path (sama seperti VisualNovelGame.tsx)
  const clientCharacterSrcMap: Record<string, string> = {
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
  const clientCharId = moduleArc?.clientCharacterId ?? "student_male";
  const clientAvatarSrc = clientCharacterSrcMap[clientCharId] ?? "/game/student-1.png";
  const clientDisplayName = moduleArc?.clientName ?? "Rian (Mahasiswa)";
  // Extra figuran karakter latar (kelas, masjid, dll) dari arc
  const extraCharsGame = moduleArc?.extraCharacters ?? [];
  const EXTRA_POS_GAME = ["left-[18%]", "left-[30%]", "left-[42%]"];

  if (phase === "intro") {
    dialogText = moduleArc?.mentorIntroText ?? `Assalamu’alaikum, {{playerName}}! Selamat datang di sesi studi kasus interaktif untuk modul "${activeModul?.nama_modul}". Pilihan analisismu akan menentukan keberhasilan konsultasi syariah ini. Siap untuk memulai?`;
  } else if (phase === "narration") {
    dialogText = moduleArc?.caseNarrations?.[currentQuestionIndex] ?? "";
    speakerLabel = "— Narasi —";
  } else if (phase === "question") {
    dialogText = currentQ?.soal ?? "";
    speakerLabel = clientDisplayName;
  } else if (phase === "feedback") {
    // Reaksi emosional karakter tanpa bocorkan jawaban benar
    if (lastAnswerWasCorrect) {
      const pool = [
        `${clientDisplayName} merasa senang dengan jawabanmu! Kepercayaannya padamu semakin bertambah.`,
        `"Luar biasa!" kata ${clientDisplayName}. Menurutnya analisismu sangat tepat!`,
        `${clientDisplayName} tersenyum lega — jawabanmu sesuai dengan prinsip syariah!`,
      ];
      dialogText = pool[currentQuestionIndex % pool.length];
    } else {
      const pool = [
        `${clientDisplayName} merasa ragu dengan jawabanmu... Ia tampak belum yakin dengan solusi tersebut.`,
        `Ekspresi ${clientDisplayName} berubah bingung. Sepertinya ada yang perlu dipertimbangkan lagi.`,
        `${clientDisplayName} menggelengkan kepala pelan — ia masih mencari jawaban yang lebih meyakinkan.`,
      ];
      dialogText = pool[currentQuestionIndex % pool.length];
    }
    speakerLabel = clientDisplayName;
  }

  // Huruf index opsi
  const letters = ["A", "B", "C", "D", "E"];

  // Arc-based background
  const sceneBackground = moduleArc
    ? moduleArc.background
    : activeModul
      ? getModuleBackground(activeModul.id_modul)
      : "/game/scene-6.jpg";

  const passGrade = activeModul?.parameter_nilai ?? DEFAULT_PASS_SCORE;

  const kepuasanMeterSlot = (
    <div
      key={`meter-${hitTick}`}
      className={`rounded-2xl border border-purple-500/40 bg-[#0d0820]/90 px-3.5 py-2 shadow-lg backdrop-blur-xl [@media(max-height:540px)]:px-3 [@media(max-height:540px)]:py-1.5 ${
        flash === "wrong" ? "animate-hit" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Heart
            className={`h-3.5 w-3.5 shrink-0 ${
              satisfaction >= 67 ? "text-rose-400" : satisfaction >= 34 ? "text-amber-400" : "text-rose-500"
            }`}
            aria-hidden="true"
          />
          <span className="truncate text-[10px] font-black uppercase tracking-wider text-purple-100 sm:text-[11px]">
            Kepuasan Klien
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center gap-0.5">
            {Array.from({ length: MAX_HEARTS }).map((_, idx) => (
              <Heart
                key={idx}
                aria-hidden="true"
                className={`h-3 w-3 transition-all ${
                  idx < hearts ? "fill-rose-500 text-rose-400" : "fill-transparent text-purple-500/40"
                }`}
              />
            ))}
          </div>
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-black tabular-nums ${
              satisfaction >= 67
                ? "bg-emerald-400/15 text-emerald-300"
                : satisfaction >= 34
                  ? "bg-amber-400/15 text-amber-300"
                  : "bg-rose-400/15 text-rose-300"
            }`}
          >
            {satisfaction}%
          </span>
        </div>
      </div>
      <div className="relative mt-1.5 h-2 w-full overflow-hidden rounded-full border border-white/10 bg-slate-950/90">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{
            width: `${satisfaction}%`,
            background:
              satisfaction >= 67
                ? "linear-gradient(90deg,#16a34a,#4ade80)"
                : satisfaction >= 34
                  ? "linear-gradient(90deg,#d97706,#fbbf24)"
                  : "linear-gradient(90deg,#dc2626,#fb7185)",
          }}
        />
      </div>
      {damagePopup && (
        <span className="animate-float-up absolute right-3 top-1 text-xs font-black text-rose-400">
          {damagePopup}
        </span>
      )}
    </div>
  );

  const gameScreen = (
    <div
      role={isQuizActive && isPortalReady ? "dialog" : undefined}
      aria-modal={isQuizActive && isPortalReady ? true : undefined}
      aria-label={isQuizActive && isPortalReady ? "Visual Novel Kuis" : undefined}
      className={`relative flex w-full flex-col select-none text-white ${
        phase === "result"
          ? `min-h-screen justify-between bg-[#140e28] p-3 sm:p-6 mx-auto ${
              isQuizActive && isPortalReady
                ? "fixed inset-0 z-[10000] h-[100dvh] w-screen max-w-none overflow-y-auto"
                : "max-w-5xl"
            }`
          : `${
              isQuizActive && isPortalReady
                ? "fixed inset-0 z-[10000] h-[100dvh] w-screen"
                : "h-[calc(100dvh-96px)] min-h-[460px] rounded-3xl border-2 border-purple-500/40 shadow-2xl"
            } justify-end overflow-hidden bg-[#0b0618]`
      }`}
    >
      {phase !== "result" && (
        <>
          <img
            src={sceneBackground}
            alt="Latar Visual Novel Syariah Quest"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-50 brightness-[1.0] contrast-[1.06]"
            style={{ imageRendering: "auto" }}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0618] via-[#0b0618]/75 to-[#0b0618]/35" />

          {flash && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 z-20 ${
                flash === "correct" ? "animate-flash-correct" : "animate-flash-wrong"
              }`}
            />
          )}

          {(phase === "narration" || phase === "question") && (
            <div
              key={`wipe-${currentQuestionIndex}-${phase}`}
              aria-hidden="true"
              className="animate-scene-wipe pointer-events-none absolute inset-0 z-20"
            />
          )}
        </>
      )}

      {/* ======================= HUD ======================= */}
      <div
        className={
          phase === "result"
            ? "mb-3 flex flex-col gap-2"
            : "relative z-30 shrink-0 px-3 pt-2.5 lg:px-5 lg:pt-4 [@media(max-height:540px)]:px-3 [@media(max-height:540px)]:pt-1.5"
        }
      >
        <div className="flex items-center gap-2">
          <Link
            href="/game/map"
            className="flex shrink-0 items-center gap-1.5 rounded-xl border border-purple-500/30 bg-[#21173d]/90 px-2.5 py-1.5 text-xs font-bold text-white backdrop-blur-md transition hover:bg-[#2d1f52] sm:px-3"
          >
            <ArrowLeft className="h-4 w-4 text-[#ffc94a]" />
            <span className="hidden sm:inline">Peta Kota</span>
          </Link>
          <div className="min-w-0 flex-1">
            <GameHUD
              totalXp={totalXpForHud}
              koin={profile.totalPoin || 0}
              lives={hearts}
              maxLives={MAX_HEARTS}
              combo={combo}
              bestCombo={bestCombo}
              chapterLabel={moduleArc?.chapterTitle}
              missionLabel={activeModul?.nama_modul}
              progress={{ current: recordedAnswers.length, total: questions.length }}
              onPause={() => setIsPaused(true)}
              audio={audio}
            />
          </div>
        </div>
      </div>

      {/* ======================= HASIL MISI ======================= */}
      {phase === "result" && finalResult ? (
        <div className="my-auto flex w-full flex-col items-center justify-center px-1 py-4">
          <MissionResultPanel
            className="max-w-2xl"
            xpBefore={profile.totalXp || 0}
            result={{
              score: finalResult.skor,
              passed: finalResult.lulus,
              passingScore: passGrade,
              correctCount: finalResult.benarCount,
              totalQuestions: finalResult.totalSoal,
              xpEarned: finalResult.xpDidapat,
              eloDelta: finalResult.eloDelta,
              eloAfter: finalResult.eloSesudah,
              chapterTitle: moduleArc?.chapterTitle ?? activeModul?.nama_modul ?? "Misi",
              mentorName: teacherName,
              mentorPortraitSrc: getExpressionPortraitSrc(
                avatar || "teacher_male",
                finalResult.lulus ? "happy" : "thinking",
              ),
              message: finalResult.lulus
                ? formatDialogue(moduleArc?.successMessage ?? "", playerName)
                : formatDialogue(moduleArc?.failMessage ?? "", playerName),
            }}
            onContinue={() => router.push("/game/map")}
            onRetry={resetSession}
            onRemedial={
              activeModul ? () => router.push(`/mahasiswa/modul/${activeModul.id_modul}`) : undefined
            }
          />

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <span className="rounded-full border border-purple-500/30 bg-[#21173d]/80 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-purple-300">
              Combo terbaik x{bestCombo}
            </span>
            <span className="rounded-full border border-purple-500/30 bg-[#21173d]/80 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-purple-300">
              Elo akhir {finalResult.eloSesudah}
            </span>
            {isSavingResult && (
              <span className="flex items-center gap-1.5 text-[10px] font-bold text-amber-300">
                <RefreshCw className="h-3 w-3 animate-spin" /> Menyimpan hasil...
              </span>
            )}
          </div>
        </div>
      ) : (
        /* ======================= PANGGUNG VN SERAGAM ======================= */
        <>
          <div
            key={`stage-${hitTick}`}
            className={`pointer-events-none relative z-10 mx-auto -mb-7 min-h-0 w-full max-w-5xl flex-1 overflow-hidden sm:-mb-9 [@media(max-height:540px)]:-mb-5 ${
              flash === "wrong" ? "animate-hit" : ""
            }`}
          >
            {phase === "intro" ? (
              <CharacterSprite
                src={getExpressionSrc(avatar, teacherExpression)}
                alt={teacherName}
                name={teacherName}
                position="center"
                framing="half"
                spotlight="active"
                expression={teacherExpression}
                portraitSrc={getExpressionPortraitSrc(avatar || "teacher_male", teacherExpression)}
              />
            ) : (
              <>
                {extraCharsGame.map((ec, idx) => {
                  const ecSrc = clientCharacterSrcMap[ec.characterId] ?? "/game/student-1.png";
                  const ecPos = EXTRA_POS_GAME[idx] ?? "left-[42%]";
                  return (
                    <div
                      key={ec.characterId + idx}
                      className={`pointer-events-none absolute bottom-0 ${ecPos} z-0 flex h-full w-[26%] flex-col items-center justify-end opacity-40 saturate-[0.65] brightness-[0.72] blur-[0.5px] transition-all duration-500 sm:w-[22%]`}
                      aria-hidden="true"
                    >
                      <div className="relative flex h-full max-h-[460px] w-[140%] items-start justify-center overflow-hidden">
                        <img
                          src={ecSrc}
                          alt={ec.name}
                          className="h-[195%] w-auto max-w-none drop-shadow-[0_4px_12px_rgba(10,5,25,0.50)] [@media(max-height:540px)]:h-[165%]"
                          style={{ imageRendering: "auto" }}
                        />
                      </div>
                    </div>
                  );
                })}

                <CharacterSprite
                  src={clientAvatarSrc}
                  alt={clientDisplayName}
                  name={clientDisplayName}
                  position="left"
                  framing="half"
                  spotlight={phase === "narration" ? "neutral" : "active"}
                  expression={clientExpression}
                  portraitSrc={getExpressionPortraitSrc(clientCharId as CharacterId, clientExpression)}
                />

                <CharacterSprite
                  src={getExpressionSrc(avatar, teacherExpression)}
                  alt={teacherName}
                  name={teacherName}
                  position="right"
                  framing="half"
                  spotlight={phase === "narration" ? "neutral" : "dim"}
                  expression={teacherExpression}
                  portraitSrc={getExpressionPortraitSrc(avatar || "teacher_male", teacherExpression)}
                />
              </>
            )}
          </div>

          {phase === "intro" && (
            <VnDialogCard
              speaker={speakerLabel}
              speakerPortrait={getExpressionPortraitSrc(avatar || "teacher_male", teacherExpression)}
              headerBadge={
                moduleArc?.chapterTitle && (
                  <span className="hidden rounded-full border border-[#ffc94a]/40 bg-[#1b1238]/60 px-2 py-0.5 text-[10px] font-black text-[#ffc94a] sm:inline-block">
                    {moduleArc.chapterTitle}
                  </span>
                )
              }
              hintText="Enter / Spasi untuk lanjut · Esc untuk menjeda"
              footerLeft={
                <span className="flex min-w-0 items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
                  <Sparkles className="h-3 w-3 shrink-0 text-[#ffc94a]" />
                  <span className="truncate">{activeModul?.nama_modul || "Misi Belajar"}</span>
                </span>
              }
              footerRight={
                <button
                  type="button"
                  onClick={() => {
                    const firstNarration = moduleArc?.caseNarrations?.[0];
                    setPhase(firstNarration ? "narration" : "question");
                  }}
                  className="group flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-4 py-2 text-xs font-black text-[#251a3d] shadow-[0_0_24px_rgba(255,201,74,0.4)] transition hover:brightness-110 active:scale-95"
                >
                  <span>Mulai Kasus</span>
                  <ArrowRight className="h-4 w-4 stroke-[3] transition group-hover:translate-x-0.5" />
                </button>
              }
            >
              <p className="min-h-[3.5rem] text-sm font-semibold leading-relaxed text-white sm:text-base [@media(max-height:540px)]:min-h-[2.25rem] [@media(max-height:540px)]:text-xs [@media(max-height:540px)]:leading-snug">
                {formatDialogue(dialogText, playerName)}
              </p>
            </VnDialogCard>
          )}

          {phase === "narration" && (
            <VnDialogCard
              speaker="— Narasi —"
              speakerPortrait={getExpressionPortraitSrc(avatar || "teacher_male", "normal")}
              headerRight={
                <span className="text-[10px] font-black uppercase tracking-wider text-purple-100/90">
                  Kasus {currentQuestionIndex + 1} / {questions.length}
                </span>
              }
              stepCount={questions.length}
              activeStep={currentQuestionIndex}
              topSlot={kepuasanMeterSlot}
              hintText="Enter / Spasi untuk lanjut · Esc untuk menjeda"
              footerRight={
                <button
                  type="button"
                  onClick={() => setPhase("question")}
                  className="group flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#5740a0] to-[#7858ca] px-4 py-2 text-xs font-black text-white shadow-lg transition hover:brightness-110 active:scale-95"
                >
                  <span>Lihat Pertanyaan</span>
                  <ArrowRight className="h-4 w-4 stroke-[3] text-[#ffc94a] transition group-hover:translate-x-0.5" />
                </button>
              }
            >
              <p className="min-h-[4.5rem] text-sm italic leading-relaxed text-purple-200/90 sm:min-h-[4rem] sm:text-base [@media(max-height:540px)]:min-h-[2.5rem] [@media(max-height:540px)]:text-xs [@media(max-height:540px)]:leading-snug">
                {formatDialogue(dialogText, playerName)}
              </p>
            </VnDialogCard>
          )}

          {phase === "question" && currentQ && (
            <VnDialogCard
              speaker={clientDisplayName}
              speakerPortrait={getExpressionPortraitSrc(clientCharId as CharacterId, clientExpression)}
              headerRight={
                <span className="text-[10px] font-black uppercase tracking-wider text-purple-100/90">
                  Kasus {currentQuestionIndex + 1} / {questions.length}
                </span>
              }
              stepCount={questions.length}
              activeStep={currentQuestionIndex}
              bodyClassName="max-h-[46dvh] overflow-y-auto [@media(max-height:540px)]:max-h-[36dvh]"
              topSlot={kepuasanMeterSlot}
              footerLeft={
                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
                  Pilih jawaban · atau tekan tombol 1–{Math.min(9, currentQ.jawaban.length)}
                </span>
              }
            >
              <div className="flex flex-col gap-2.5 [@media(max-height:540px)]:gap-1.5">
                <div className="rounded-2xl border border-purple-500/30 bg-[#1b1238]/70 p-3 [@media(max-height:540px)]:p-2">
                  <p className="text-sm font-bold leading-snug text-white sm:text-base [@media(max-height:540px)]:text-xs">
                    {currentQ.soal}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 [@media(max-height:540px)]:gap-1.5">
                  {currentQ.jawaban.map((opt, idx) => (
                    <button
                      key={opt.id_jawaban}
                      type="button"
                      onClick={() => handleSelectAnswer(opt)}
                      className={`group flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-all active:scale-[0.99] sm:p-3 [@media(max-height:540px)]:gap-2 [@media(max-height:540px)]:p-1.5 ${
                        selectedOptionId === opt.id_jawaban
                          ? "border-[#ffc94a] bg-[#2a1d54] text-white"
                          : "border-purple-500/35 bg-[#1b1238]/80 text-purple-100 hover:border-[#ffc94a]/70 hover:bg-[#2a1d54]"
                      }`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#5740a0] text-xs font-black text-[#ffc94a] transition group-hover:bg-[#ffc94a] group-hover:text-[#251a3d] [@media(max-height:540px)]:h-5 [@media(max-height:540px)]:w-5 [@media(max-height:540px)]:text-[11px]">
                        {letters[idx] || `${idx + 1}`}
                      </span>
                      <span className="text-xs font-semibold leading-snug sm:text-sm [@media(max-height:540px)]:text-[11px]">
                        {opt.jawaban}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </VnDialogCard>
          )}

          {phase === "feedback" && (
            <VnDialogCard
              speaker={speakerLabel}
              speakerPortrait={getExpressionPortraitSrc(clientCharId as CharacterId, clientExpression)}
              headerRight={
                <span className="text-[10px] font-black uppercase tracking-wider text-purple-100/90">
                  {currentQuestionIndex + 1} / {questions.length}
                </span>
              }
              stepCount={questions.length}
              activeStep={currentQuestionIndex}
              topSlot={kepuasanMeterSlot}
              hintText="Enter / Spasi untuk lanjut · Esc untuk menjeda"
              footerLeft={
                <div
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-1 text-[10px] font-black ${
                    lastAnswerWasCorrect
                      ? "border-emerald-500/40 bg-emerald-950/60 text-emerald-200"
                      : "border-rose-500/40 bg-rose-950/60 text-rose-200"
                  }`}
                >
                  {lastAnswerWasCorrect ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>{lastAnswerWasCorrect ? "Analisis tepat!" : "Analisis kurang tepat"}</span>
                  {lastAnswerWasCorrect && combo >= 2 && (
                    <span className="flex items-center gap-0.5 rounded-full bg-[#ffc94a] px-1.5 py-0.5 text-[9px] text-[#2a1c0a]">
                      <Flame className="h-2.5 w-2.5 fill-current" />
                      x{combo}
                    </span>
                  )}
                </div>
              }
              footerRight={
                <button
                  type="button"
                  onClick={() => void handleNextStep()}
                  className="group flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-4 py-2 text-xs font-black text-[#251a3d] shadow-[0_0_24px_rgba(255,201,74,0.4)] transition hover:brightness-110 active:scale-95"
                >
                  <span>
                    {currentQuestionIndex === questions.length - 1 ? "Selesaikan Bab" : "Lanjutkan"}
                  </span>
                  <ArrowRight className="h-4 w-4 stroke-[3] transition group-hover:translate-x-0.5" />
                </button>
              }
            >
              <p className="min-h-[3.5rem] text-sm font-semibold leading-relaxed text-white sm:text-base [@media(max-height:540px)]:min-h-[2.25rem] [@media(max-height:540px)]:text-xs [@media(max-height:540px)]:leading-snug">
                {formatDialogue(dialogText, playerName)}
              </p>
            </VnDialogCard>
          )}
        </>
      )}

      {phase === "result" && (
        <footer className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-purple-900/40 pt-2 text-[10px] font-black uppercase tracking-widest text-purple-300/60">
          <span>SYARIAH-QUEST • VISUAL NOVEL PEMBELAJARAN ADAPTIF</span>
          <span className="flex items-center gap-2">
            <MapPin className="h-3 w-3" />
            {isSavingResult ? "Menyimpan hasil misi..." : `${recordedAnswers.length}/${questions.length} kasus selesai`}
          </span>
        </footer>
      )}

      {/* Pause Menu */}
      <PauseMenu
        open={isPaused && isQuizActive}
        chapterLabel={moduleArc?.chapterTitle}
        missionLabel={activeModul?.nama_modul}
        progress={{ current: recordedAnswers.length, total: questions.length }}
        bestCombo={bestCombo}
        lives={hearts}
        maxLives={MAX_HEARTS}
        onResume={() => setIsPaused(false)}
        onRestart={resetSession}
        onExit={() => router.push("/game/map")}
        onOpenMateri={activeModul ? () => router.push(`/mahasiswa/modul/${activeModul.id_modul}`) : undefined}
        audio={audio}
      />
    </div>
  );

  return isQuizActive && isPortalReady ? createPortal(gameScreen, document.body) : gameScreen;
}
