"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  Loader2,
  Star,
  Trophy,
  BookOpen,
  ArrowRight,
  Lock,
  Sparkles,
  Zap,
  Target,
  CheckCircle2,
  Crown,
  Swords,
} from "lucide-react";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useLeaderboard } from "@/hooks/useLeaderboard";
import { useGameAudio } from "@/hooks/useGameAudio";
import MissionMap, { MissionNode } from "@/components/Modul/MissionMap";
import CharacterSelectionModal from "@/components/visual-novel/CharacterSelectionModal";
import { GameHUD } from "@/components/visual-novel";
import { getModuleAccess, type AdaptiveProgress } from "@/lib/adaptiveLearning";
import { getSelectedMentor } from "@/constants/mentors";
import { getModulXpReward, getPlayerLevel } from "@/lib/game/playerLevel";
import { getModuleArc } from "@/lib/game/moduleStoryScript";

type ModulDB = {
  id_modul: number;
  nama_modul: string;
  id_level: number;
  parameter_nilai: number | null;
};

type ProgressDB = {
  id_modul: number;
  nilai: number;
  selesai: boolean;
  materi_dilihat: boolean;
  kuis_dicoba: boolean;
  modul: {
    nama_modul: string;
    id_level: number;
  };
};

function getLevelInfo(idLevel: number) {
  if (idLevel === 1)
    return { label: "E", name: "Mudah", color: "from-emerald-500 to-teal-600", stars: 1 };
  if (idLevel === 2)
    return { label: "M", name: "Sedang", color: "from-amber-400 to-orange-500", stars: 2 };
  return { label: "H", name: "Sulit", color: "from-rose-500 to-pink-600", stars: 3 };
}

function LevelStars({ count }: { count: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3].map((i) => (
        <Star
          key={i}
          className={`h-3 w-3 ${
            i <= count
              ? "fill-[#ffc94a] text-[#ffc94a] drop-shadow-[0_0_4px_rgba(255,201,74,0.6)]"
              : "fill-transparent text-purple-500/40"
          }`}
        />
      ))}
    </div>
  );
}

const LEVEL_FILTERS = ["Semua", "Mudah", "Sedang", "Sulit"] as const;
type LevelFilter = (typeof LEVEL_FILTERS)[number];

export default function Dashboard() {
  const { profile, isLoading: isProfileLoading } = useCurrentUser();
  const { leaderboard, isLoading: isLeaderboardLoading } = useLeaderboard();
  const audio = useGameAudio({ bgmSrc: "/sounds/bgm-arena.mp3" });

  const [modulTersedia, setModulTersedia] = useState<ModulDB[]>([]);
  const [progressList, setProgressList] = useState<ProgressDB[]>([]);

  const [isModulLoading, setIsModulLoading] = useState(true);
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("Semua");

  // State untuk Pemilihan Karakter Pertama Kali Signin
  const [showMentorOnboarding, setShowMentorOnboarding] = useState(false);

  useEffect(() => {
    // getSelectedMentor() tetap dipanggil agar pilihan tersimpan terbaca sejak awal
    getSelectedMentor();
    if (typeof window !== "undefined") {
      const hasChosen = localStorage.getItem("syariah_mentor_chosen");
      if (!hasChosen) {
        setShowMentorOnboarding(true);
      }
    }
  }, []);

  const filteredModul = useMemo(() => {
    if (levelFilter === "Semua") return modulTersedia;
    return modulTersedia.filter(
      (m) => getLevelInfo(m.id_level).name === levelFilter
    );
  }, [modulTersedia, levelFilter]);

  useEffect(() => {
    async function fetchDashboardData() {
      if (!profile?.idMahasiswa) {
        // Tanpa profil, jangan biarkan daftar modul "memuat" selamanya
        setIsModulLoading(false);
        return;
      }
      setIsModulLoading(true);

      // Hanya modul aktif (sama seperti halaman Modul Pembelajaran)
      const { data: dataModul } = await supabase
        .from("modul")
        .select("id_modul, nama_modul, id_level, parameter_nilai")
        .eq("status", true)
        .order("id_modul", { ascending: true });

      if (dataModul) setModulTersedia(dataModul);

      const { data: dataProgress } = await supabase
        .from("progress_modul")
        .select(`
          id_modul,
          nilai,
          selesai,
          materi_dilihat,
          kuis_dicoba,
          modul (
            nama_modul,
            id_level
          )
        `)
        .eq("id_mahasiswa", profile.idMahasiswa)
        .order("tanggal_selesai", { ascending: false });

      if (dataProgress) {
        const formattedProgress = dataProgress as unknown as ProgressDB[];
        setProgressList(formattedProgress);
      }

      setIsModulLoading(false);
    }

    fetchDashboardData();
  }, [profile?.idMahasiswa]);

  // Transform modul & progress menjadi Nodes untuk Peta Misi
  const missionNodes: MissionNode[] = useMemo(() => {
    if (!modulTersedia || modulTersedia.length === 0) {
      return [];
    }

    return modulTersedia.map((m) => {
      const prog = progressList.find((p) => p.id_modul === m.id_modul);
      const isDone = !!prog?.selesai;
      const access = getModuleAccess(
        m as never,
        modulTersedia as never,
        (progressList as unknown as AdaptiveProgress[]) ?? [],
      );

      let status: "selesai" | "aktif" | "terkunci" = "terkunci";
      if (isDone) {
        status = "selesai";
      } else if (access.isUnlocked) {
        status = "aktif";
      }

      return {
        id_modul: m.id_modul,
        nama_modul: m.nama_modul,
        id_level: m.id_level,
        status: status,
        nilai: prog?.nilai ?? null,
        parameter_nilai: m.parameter_nilai ?? undefined,
      };
    });
  }, [modulTersedia, progressList]);

  // Ringkasan progres dunia untuk HUD
  const completedCount = missionNodes.filter((m) => m.status === "selesai").length;
  const totalModul = missionNodes.length;
  const nextMission = missionNodes.find((m) => m.status === "aktif") ?? null;
  const levelInfo = getPlayerLevel(profile?.totalXp ?? 0);

  if (isProfileLoading) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-[#ffc94a]" />
        <p className="text-sm font-bold text-purple-200">Memuat markas konsultan...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 pt-2 lg:pt-4">
      {/* ============ HUD MARKAS ============ */}
      <section className="animate-fade-in">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.28em] text-[#ffc94a]">
              Markas Konsultan
            </p>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">
              Selamat datang, {profile?.namaMahasiswa?.split(" ")[0] || "Konsultan"}!
            </h1>
            <p className="mt-1 text-xs font-medium text-purple-200/70 sm:text-sm">
              {nextMission
                ? `Misi berikutnya menantimu di ${getModuleArc(nextMission.id_modul).chapterTitle}.`
                : totalModul > 0
                  ? "Semua bab tuntas — uji dirimu di Arena Minigame!"
                  : "Belum ada modul aktif dari dosen."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/mahasiswa/arena"
              className="flex items-center gap-1.5 rounded-xl border border-purple-400/40 bg-[#2b1f4d] px-3 py-2 text-[11px] font-black text-purple-100 transition hover:bg-[#382a63]"
            >
              <Swords className="h-3.5 w-3.5 text-[#ffc94a]" />
              Arena
            </Link>
            <Link
              href="/game/map"
              className="flex items-center gap-1.5 rounded-xl border border-[#ffc94a]/50 bg-[#ffc94a]/15 px-3 py-2 text-[11px] font-black text-[#ffc94a] transition hover:bg-[#ffc94a]/25"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Buka Peta Kota
            </Link>
          </div>
        </div>

        <GameHUD
          totalXp={profile?.totalXp ?? 0}
          koin={profile?.totalPoin ?? 0}
          chapterLabel={`Level ${levelInfo.level}`}
          missionLabel={
            nextMission
              ? `Misi aktif: ${nextMission.nama_modul}`
              : "Semua misi selesai"
          }
          progress={{ current: completedCount, total: Math.max(1, totalModul) }}
          audio={audio}
        />
      </section>

      {/* ============ PETA MISI UTAMA ============ */}
      <section className="animate-fade-in">
        <MissionMap missions={missionNodes} />
      </section>

      {/* ============ QUEST & LEADERBOARD ============ */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-8">
        {/* KOLOM 1 & 2: MODUL PEMBELAJARAN */}
        <div className="flex flex-col gap-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-lg font-black text-white">
              <BookOpen className="h-5 w-5 text-[#ffc94a]" />
              <span>Daftar Misi Pembelajaran</span>
            </h3>
            {!isModulLoading && modulTersedia.length > 0 && (
              <span className="rounded-full border border-purple-400/40 bg-[#2b1f4d] px-3 py-1 text-[11px] font-black text-purple-100">
                {modulTersedia.length} Misi Tersedia
              </span>
            )}
          </div>

          {/* Filter Level */}
          <div className="flex flex-wrap gap-2">
            {LEVEL_FILTERS.map((f) => {
              const active = levelFilter === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setLevelFilter(f)}
                  aria-pressed={active}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-black transition ${
                    active
                      ? "bg-gradient-to-r from-[#5740a0] to-[#7858ca] text-white shadow-[0_4px_16px_rgba(120,88,202,0.4)]"
                      : "border border-purple-500/25 bg-[#181133]/80 text-purple-200/80 hover:border-purple-400/50 hover:text-white"
                  }`}
                >
                  {f}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {isModulLoading ? (
              <p className="col-span-full rounded-2xl border border-purple-500/25 bg-[#181133]/80 px-4 py-6 text-center text-sm font-bold text-purple-300">
                Memuat data misi...
              </p>
            ) : filteredModul.length > 0 ? (
              filteredModul.map((modul) => {
                const lvl = getLevelInfo(modul.id_level);
                const prog = progressList.find((p) => p.id_modul === modul.id_modul);
                const isSelesai = !!prog?.selesai;
                // Aturan kunci yang sama dengan halaman Modul Pembelajaran
                const access = getModuleAccess(
                  modul as never,
                  modulTersedia as never,
                  progressList as unknown as AdaptiveProgress[],
                );
                const isLocked = !access.isUnlocked;
                const arc = getModuleArc(modul.id_modul);
                const rewardXp = getModulXpReward(modul.id_level);

                return (
                  <div
                    key={modul.id_modul}
                    className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-gradient-to-br from-[#1f153a] via-[#1b1238] to-[#160f2d] p-4 shadow-[0_10px_25px_rgba(8,4,18,0.45)] transition-all duration-300 hover:-translate-y-1 ${
                      isLocked
                        ? "border-purple-900/60"
                        : isSelesai
                          ? "border-emerald-500/40 hover:border-emerald-400/70"
                          : "border-purple-500/30 hover:border-[#ffc94a]/60"
                    }`}
                  >
                    <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-[#ffc94a]/10 blur-2xl transition-opacity group-hover:opacity-100" />

                    <div className="relative flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-lg font-black text-white shadow-inner ${
                            isLocked ? "from-slate-600 to-slate-700 opacity-60" : lvl.color
                          }`}
                        >
                          {lvl.label}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[9px] font-black uppercase tracking-widest text-[#ffc94a]">
                            Bab {String(modul.id_modul).padStart(2, "0")}
                          </p>
                          <h4 className="mt-0.5 line-clamp-1 text-sm font-black leading-snug text-white">
                            {modul.nama_modul}
                          </h4>
                          <div className="mt-1 flex items-center gap-2">
                            <LevelStars count={lvl.stars} />
                            <span className="text-[10px] font-bold text-purple-200/70">
                              {lvl.name}
                            </span>
                          </div>
                        </div>
                      </div>

                      {isSelesai ? (
                        <span className="flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          Tuntas
                        </span>
                      ) : isLocked ? (
                        <Lock className="h-4 w-4 shrink-0 text-purple-500/70" />
                      ) : (
                        <span className="flex shrink-0 items-center gap-1 rounded-full border border-[#ffc94a]/50 bg-[#ffc94a]/15 px-2 py-0.5 text-[10px] font-black text-[#ffc94a]">
                          <Sparkles className="h-3 w-3" />
                          Aktif
                        </span>
                      )}
                    </div>

                    <p className="relative mt-2 line-clamp-1 text-[11px] italic text-purple-300/70">
                      {arc.missionSubtitle}
                    </p>

                    <div className="relative mt-3 flex items-center justify-between border-t border-purple-500/20 pt-2.5">
                      <span className="flex items-center gap-2 text-[11px] font-bold text-purple-200/80">
                        <span className="inline-flex items-center gap-0.5 font-black text-[#ffc94a]">
                          <Zap className="h-3 w-3 fill-[#ffc94a]" />+{rewardXp} XP
                        </span>
                        {prog?.kuis_dicoba && (
                          <span className="inline-flex items-center gap-1 text-emerald-300/90">
                            <Target className="h-3 w-3" />
                            {prog.nilai}%
                          </span>
                        )}
                      </span>

                      {isLocked ? (
                        <span
                          className="inline-flex items-center gap-1 rounded-lg border border-purple-900/60 bg-[#150f2a] px-2.5 py-1 text-[10px] font-black text-purple-400"
                          title={access.reason}
                        >
                          <Lock className="h-3 w-3" />
                          Terkunci
                        </span>
                      ) : (
                        <Link
                          href={`/mahasiswa/modul/${modul.id_modul}`}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-black transition ${
                            isSelesai
                              ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                              : "bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] text-[#251a3d] shadow-md hover:brightness-110"
                          }`}
                        >
                          <span>{isSelesai ? "Tinjau" : "Mulai Misi"}</span>
                          <ArrowRight className="h-3 w-3 stroke-[3]" />
                        </Link>
                      )}
                    </div>

                    {isLocked && (
                      <p className="relative mt-1.5 text-[10px] font-medium leading-snug text-purple-400/70">
                        {access.reason}
                      </p>
                    )}
                  </div>
                );
              })
            ) : (
              <p className="col-span-full rounded-2xl border border-dashed border-purple-500/30 bg-[#181133]/60 px-4 py-8 text-center text-sm font-bold text-purple-300">
                Tidak ada misi ditemukan.
              </p>
            )}
          </div>
        </div>

        {/* KOLOM 3: LEADERBOARD RINGKAS */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-lg font-black text-white">
              <Trophy className="h-5 w-5 text-[#ffc94a]" />
              <span>Peringkat Konsultan</span>
            </h3>
            <Link
              href="/mahasiswa/leaderboard"
              className="text-xs font-black text-[#ffc94a] hover:text-[#ffe6a3] hover:underline"
            >
              Lihat Semua
            </Link>
          </div>

          <div className="flex flex-col gap-2 rounded-3xl border border-purple-500/30 bg-[#181133]/80 p-4 shadow-[0_10px_25px_rgba(8,4,18,0.45)]">
            {isLeaderboardLoading ? (
              <p className="py-4 text-center text-xs font-bold text-purple-300">Memuat peringkat...</p>
            ) : leaderboard.length === 0 ? (
              <p className="py-4 text-center text-xs font-bold text-purple-300">
                Belum ada data peringkat.
              </p>
            ) : (
              leaderboard.slice(0, 5).map((player, idx) => {
                const isMe = player.id_mahasiswa === profile?.idMahasiswa;
                return (
                  <div
                    key={player.id_mahasiswa}
                    className={`flex items-center justify-between rounded-xl px-2 py-2 transition ${
                      isMe ? "border border-[#ffc94a]/40 bg-[#ffc94a]/10" : "hover:bg-purple-500/10"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${
                          idx === 0
                            ? "bg-gradient-to-br from-[#ffc94a] to-[#d99a1e] text-[#2a1c0a] shadow-[0_0_10px_rgba(255,201,74,0.6)]"
                            : idx === 1
                              ? "bg-slate-300 text-slate-800"
                              : idx === 2
                                ? "bg-amber-700 text-white"
                                : "bg-[#2b1f4d] text-purple-300"
                        }`}
                      >
                        {idx === 0 ? <Crown className="h-3 w-3" /> : idx + 1}
                      </span>
                      <span
                        className={`truncate text-xs font-bold ${
                          isMe ? "text-[#ffc94a]" : "text-purple-100"
                        }`}
                      >
                        {player.nama_mahasiswa}
                        {isMe && <span className="ml-1 text-[9px] opacity-80">(kamu)</span>}
                      </span>
                    </div>
                    <span className="flex shrink-0 items-center gap-0.5 text-xs font-black text-[#ffc94a]">
                      <Zap className="h-3 w-3 fill-[#ffc94a]" />
                      {player.total_xp?.toLocaleString("id-ID")}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          {/* Ringkasan pencapaian */}
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: "Bab Selesai", value: `${completedCount}/${totalModul}`, icon: CheckCircle2 },
              { label: "Total XP", value: (profile?.totalXp ?? 0).toLocaleString("id-ID"), icon: Zap },
              { label: "Koin", value: (profile?.totalPoin ?? 0).toLocaleString("id-ID"), icon: Sparkles },
              { label: "Badge", value: String(profile?.modulSelesai ?? 0), icon: Trophy },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-purple-500/25 bg-[#181133]/80 p-3 text-center"
                >
                  <Icon className="mx-auto h-3.5 w-3.5 text-[#ffc94a]" />
                  <p className="mt-1 text-sm font-black tabular-nums text-white">{stat.value}</p>
                  <p className="text-[9px] font-black uppercase tracking-wider text-purple-300/80">
                    {stat.label}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Onboarding Dialog Pemilihan Karakter Mentor Pertama Kali */}
      <CharacterSelectionModal
        isOpen={showMentorOnboarding}
        onSelect={() => {
          setShowMentorOnboarding(false);
        }}
      />
    </div>
  );
}
