"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import {
  DEFAULT_MENTOR,
  getMentorByAvatar,
  getSelectedMentor,
  saveSelectedMentor,
  MentorCharacter,
} from "@/constants/mentors";
import { getModulXpReward, getPlayerLevel } from "@/lib/game/playerLevel";
import { getModuleAccess, type AdaptiveProgress } from "@/lib/adaptiveLearning";
import { getModuleArc } from "@/lib/game/moduleStoryScript";
import {
  LogOut,
  Coins,
  Award,
  Sparkles,
  Map as MapIcon,
  BookOpen,
  Gamepad2,
  Trophy,
  User,
  Zap,
  ChevronRight,
  TrendingUp,
  Lock,
  ArrowRight,
  X,
} from "lucide-react";

type SidebarModul = {
  id_modul: number;
  nama_modul: string;
  id_level: number;
  parameter_nilai: number | null;
};

type SidebarProgress = {
  id_modul: number;
  nilai: number | null;
  selesai: boolean;
};

type NextMission = {
  id_modul: number;
  nama_modul: string;
  chapterTitle: string;
  missionSubtitle: string;
  rewardXp: number;
  isUnlocked: boolean;
  lockReason: string;
};

export default function Sidebar({
  isCollapsed,
  setIsCollapsed,
  isMobileOpen,
  setIsMobileOpen,
}: {
  isCollapsed: boolean;
  setIsCollapsed: (val: boolean) => void;
  isMobileOpen?: boolean;
  setIsMobileOpen?: (val: boolean) => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { profile } = useCurrentUser();

  const [mentor, setMentor] = useState<MentorCharacter | null>(null);

  // Target perjalanan nyata: modul berikutnya yang belum selesai.
  const [nextMission, setNextMission] = useState<NextMission | null>(null);
  const [isMissionLoading, setIsMissionLoading] = useState(true);

  useEffect(() => {
    const fromProfile = getMentorByAvatar(profile?.avatarUrl);
    if (fromProfile) {
      saveSelectedMentor(fromProfile.id);
      setMentor(fromProfile);
    } else {
      setMentor(getSelectedMentor());
    }
  }, [profile?.avatarUrl]);

  useEffect(() => {
    let cancelled = false;

    async function loadNextMission(mahasiswaId: number) {
      setIsMissionLoading(true);

      const [modulRes, progressRes] = await Promise.all([
        supabase
          .from("modul")
          .select("id_modul, nama_modul, id_level, parameter_nilai")
          .eq("status", true)
          .order("id_modul", { ascending: true }),
        supabase
          .from("progress_modul")
          .select("id_modul, nilai, selesai")
          .eq("id_mahasiswa", mahasiswaId),
      ]);

      if (cancelled) return;

      const modules = (modulRes.data ?? []) as SidebarModul[];
      const progress = (progressRes.data ?? []) as SidebarProgress[];

      // Modul berikutnya = modul pertama yang belum selesai.
      const pending = modules.find(
        (modul) => !progress.some((item) => item.id_modul === modul.id_modul && item.selesai),
      );

      if (!pending) {
        // Semua modul tuntas — target berikutnya adalah arena/peringkat.
        setNextMission(null);
        setIsMissionLoading(false);
        return;
      }

      const access = getModuleAccess(
        pending,
        modules,
        progress as unknown as AdaptiveProgress[],
      );
      const arc = getModuleArc(pending.id_modul);

      setNextMission({
        id_modul: pending.id_modul,
        nama_modul: pending.nama_modul,
        chapterTitle: arc.chapterTitle,
        missionSubtitle: arc.missionSubtitle,
        rewardXp: getModulXpReward(pending.id_level),
        isUnlocked: access.isUnlocked,
        lockReason: access.reason,
      });
      setIsMissionLoading(false);
    }

    if (!profile?.idMahasiswa) {
      setNextMission(null);
      setIsMissionLoading(false);
      return () => {
        cancelled = true;
      };
    }

    loadNextMission(profile.idMahasiswa);
    return () => {
      cancelled = true;
    };
  }, [profile?.idMahasiswa]);

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (!error) {
      router.push("/login");
    } else {
      console.error("Gagal logout:", error.message);
      alert("Gagal logout, coba lagi.");
    }
  };

  // Kalkulasi Level & XP Gamifikasi Konsultan (kurva sama dengan HUD game)
  const totalXp = profile?.totalXp ?? 0;
  const levelInfo = getPlayerLevel(totalXp);
  const currentLevel = levelInfo.level;
  const roleTitle = levelInfo.title;
  const xpForNext = levelInfo.xpForLevel;
  const xpCurrentLevel = levelInfo.xpIntoLevel;
  const xpPercent = levelInfo.percent;

  const koin = profile?.totalPoin ? profile.totalPoin.toLocaleString("id-ID") : "0";
  const badgeCount = profile?.modulSelesai ?? 0;
  const eloRating = profile?.elo || 1000;
  const studentName = (profile?.namaMahasiswa && profile.namaMahasiswa.trim().length > 0)
    ? profile.namaMahasiswa
    : "Ahmad Fauzi";

  const NAV_ITEMS = [
    { label: "Peta Petualangan", href: "/game/map", icon: MapIcon },
    // { label: "Cerita & Kasus", href: "/game", icon: Sparkles },
    { label: "Modul Pembelajaran", href: "/mahasiswa/modul", icon: BookOpen },
    { label: "Arena Minigame", href: "/mahasiswa/arena", icon: Gamepad2 },
    { label: "Papan Peringkat", href: "/mahasiswa/leaderboard", icon: Trophy },
    { label: "Profil Konsultan", href: "/mahasiswa/profile", icon: User },
  ];

  return (
    <>
      <aside
        id="main-sidebar"
        suppressHydrationWarning
        aria-label="Profil dan Navigasi Syariah-Quest"
        className={`fixed left-0 top-0 z-50 flex h-dvh w-full max-w-72 flex-col overflow-y-auto overflow-x-hidden bg-[#181338] border-r-2 border-[#2f255c] text-white transition-all duration-300 no-scrollbar select-none ${
          isCollapsed
            ? "md:w-20 [@media(min-width:640px)_and_(max-height:539px)]:!w-16"
            : "md:w-72 [@media(min-width:640px)_and_(max-height:539px)]:!w-48"
        } ${
          isMobileOpen
            ? "translate-x-0"
            : "-translate-x-full md:translate-x-0 [@media(min-width:640px)_and_(max-height:539px)]:translate-x-0"
        }`}
      >
        {isMobileOpen && setIsMobileOpen && (
          <div className="flex shrink-0 justify-end px-3 pt-3">
            <button
              type="button"
              onClick={() => setIsMobileOpen(false)}
              aria-label="Tutup menu navigasi"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-purple-400/30 bg-[#241c4a] text-purple-100 transition hover:bg-[#33275f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffc94a]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Toggle Collapse Button */}
        {!isMobileOpen && (
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            aria-label={isCollapsed ? "Buka sidebar" : "Sembunyikan sidebar"}
            className="absolute -right-3 top-7 hidden md:flex [@media(min-width:640px)_and_(max-height:539px)]:flex [@media(hover:none)_and_(pointer:coarse)]:hidden items-center justify-center bg-[#2f255c] border border-purple-400/40 rounded-full p-1.5 text-purple-200 hover:text-white hover:bg-purple-600 shadow-lg z-50 transition-transform hover:scale-110 cursor-pointer"
          >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className={`h-3.5 w-3.5 transition-transform duration-300 ${
              isCollapsed ? "rotate-180" : ""
            }`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
          </svg>
          </button>
        )}

        {/* Branding stays on desktop & mobile landscape; mobile portrait drawer starts at profile. */}
        <div
          className={`hidden md:flex [@media(min-width:640px)_and_(max-height:539px)]:flex shrink-0 pt-5 pb-3 [@media(min-height:540px)_and_(max-height:760px)]:pt-3 [@media(min-height:540px)_and_(max-height:760px)]:pb-2 [@media(max-height:539px)]:pt-1.5 [@media(max-height:539px)]:pb-1.5 [@media(max-height:539px)]:px-2.5 [@media(max-height:539px)]:gap-2 px-5 items-center gap-3 transition-all border-b border-purple-900/40 ${
            isCollapsed ? "justify-center px-2" : ""
          }`}
        >
          <div className="relative shrink-0 flex items-center justify-center w-11 h-11 [@media(max-height:539px)]:w-7 [@media(max-height:539px)]:h-7 [@media(max-height:539px)]:rounded-lg [@media(max-height:539px)]:p-0.5 rounded-2xl overflow-hidden bg-white border border-purple-400/40 shadow-[0_0_15px_rgba(99,81,212,0.5)] p-1">
            <img
              src="/game/logo.png"
              alt="Logo Syariah-Quest"
              className="w-full h-full object-contain"
            />
          </div>

          {!isCollapsed && (
            <div className="min-w-0">
              <h1 className="text-base [@media(max-height:539px)]:text-xs font-black tracking-tight text-white leading-tight truncate">
                Syariah-Quest
              </h1>
              <p className="text-[10px] text-purple-200/70 font-semibold truncate [@media(max-height:539px)]:hidden">
                Belajar · Berpikir · Berkembang
              </p>
            </div>
          )}
        </div>

        {/* 2. PROFILE SECTION (DIBESARKAN & DISUSUN KE BAWAH) */}
        {/* 2. PROFILE SECTION (DIBESARKAN & DISUSUN KE BAWAH) */}
        {!isCollapsed ? (
          <div className="mx-3.5 my-3 shrink-0 p-4 [@media(min-height:540px)_and_(max-height:760px)]:my-2 [@media(min-height:540px)_and_(max-height:760px)]:p-3 [@media(max-height:539px)]:mx-2 [@media(max-height:539px)]:my-1.5 [@media(max-height:539px)]:p-2 rounded-3xl [@media(max-height:539px)]:rounded-2xl bg-gradient-to-b from-[#241c4a] via-[#1d163d] to-[#161030] border-2 border-purple-500/40 shadow-[0_10px_30px_rgba(0,0,0,0.5)] flex flex-col items-center text-center relative overflow-hidden">
            {/* Ambient Background Glow */}
            <div className="pointer-events-none absolute -top-8 -right-8 w-28 h-28 rounded-full bg-[#ffc94a]/15 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-8 -left-8 w-28 h-28 rounded-full bg-purple-600/20 blur-2xl" />

            {/* Avatar + Nama + Level (berubah jadi horizontal ringkas di mobile landscape) */}
            <div className="flex w-full flex-col items-center [@media(max-height:539px)]:flex-row [@media(max-height:539px)]:items-center [@media(max-height:539px)]:gap-2 [@media(max-height:539px)]:text-left z-10">
              <div className="relative mb-2.5 [@media(min-height:540px)_and_(max-height:760px)]:mb-1.5 [@media(max-height:539px)]:mb-0 shrink-0">
                <div className="w-24 h-24 [@media(min-height:540px)_and_(max-height:760px)]:w-16 [@media(min-height:540px)_and_(max-height:760px)]:h-16 [@media(max-height:539px)]:w-9 [@media(max-height:539px)]:h-9 rounded-full overflow-hidden border-3 [@media(max-height:539px)]:border-2 border-[#ffc94a] ring-4 [@media(max-height:539px)]:ring-2 ring-purple-500/40 shadow-[0_0_25px_rgba(255,201,74,0.4)] bg-gradient-to-b from-[#3a266b] to-[#1a1233] p-0.5">
                  <img
                    src={profile?.avatarUrl || mentor?.avatar || DEFAULT_MENTOR.avatar}
                    alt={mentor?.name || DEFAULT_MENTOR.name}
                    className="w-full h-full object-cover object-top scale-110"
                  />
                </div>
              </div>

              <div className="flex min-w-0 flex-1 flex-col items-center [@media(max-height:539px)]:items-start">
                <h2 className="text-base [@media(min-height:540px)_and_(max-height:760px)]:text-sm [@media(max-height:539px)]:text-xs font-black text-white mt-1.5 [@media(min-height:540px)_and_(max-height:760px)]:mt-0.5 [@media(max-height:539px)]:mt-0 tracking-tight truncate max-w-full">
                  {studentName}
                </h2>

                <div className="mt-1 [@media(max-height:539px)]:mt-0.5 px-3 [@media(max-height:539px)]:px-1.5 py-1 [@media(min-height:540px)_and_(max-height:760px)]:py-0.5 [@media(max-height:539px)]:py-0 rounded-full bg-purple-500/20 border border-purple-400/40 text-[11px] [@media(min-height:540px)_and_(max-height:760px)]:text-[10px] [@media(max-height:539px)]:text-[9px] font-bold text-[#ffc94a] flex items-center gap-1.5 shadow-sm max-w-full">
                  <Sparkles className="w-3 h-3 [@media(max-height:539px)]:w-2.5 [@media(max-height:539px)]:h-2.5 shrink-0 text-[#ffc94a]" />
                  <span className="truncate">Lv {currentLevel} · {roleTitle}</span>
                </div>
              </div>
            </div>

            {/* Progress Bar XP */}
            <div className="w-full mt-3.5 [@media(min-height:540px)_and_(max-height:760px)]:mt-2 [@media(max-height:539px)]:mt-1.5 z-10">
              <div className="flex items-center justify-between text-[11px] [@media(min-height:540px)_and_(max-height:760px)]:text-[10px] [@media(max-height:539px)]:text-[9px] text-purple-200/90 font-bold mb-1.5 [@media(min-height:540px)_and_(max-height:760px)]:mb-1 [@media(max-height:539px)]:mb-0.5 px-0.5">
                <span>Progres XP · Lv {currentLevel}</span>
                <span className="text-[#ffc94a] font-black">{xpCurrentLevel} / {xpForNext} XP</span>
              </div>
              <div className="w-full h-2.5 [@media(min-height:540px)_and_(max-height:760px)]:h-2 [@media(max-height:539px)]:h-1.5 rounded-full bg-[#100a20] overflow-hidden p-0.5 border border-purple-900/60 shadow-inner">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-purple-400 via-fuchsia-400 to-[#ffc94a] shadow-[0_0_12px_rgba(255,201,74,0.8)] transition-all duration-500"
                  style={{ width: `${xpPercent}%` }}
                />
              </div>
            </div>

            {/* Stacked Resources (Koin, Lencana, ELO, XP) */}
            <div className="w-full mt-3.5 pt-3 [@media(min-height:540px)_and_(max-height:760px)]:mt-2 [@media(min-height:540px)_and_(max-height:760px)]:pt-2 [@media(max-height:539px)]:mt-1.5 [@media(max-height:539px)]:pt-1.5 border-t border-purple-800/40 grid grid-cols-2 gap-2 [@media(min-height:540px)_and_(max-height:760px)]:gap-1.5 [@media(max-height:539px)]:gap-1 text-xs z-10">
              {/* Koin */}
              <div className="flex items-center gap-2 [@media(max-height:539px)]:gap-1.5 px-2.5 py-2 [@media(max-height:539px)]:px-1.5 [@media(max-height:539px)]:py-1 rounded-xl [@media(max-height:539px)]:rounded-lg bg-[#150e2c]/90 border border-purple-800/50 shadow-sm">
                <div className="w-6 h-6 [@media(max-height:539px)]:w-4 [@media(max-height:539px)]:h-4 rounded-lg bg-amber-500/20 flex items-center justify-center shrink-0 border border-amber-500/30">
                  <Coins className="w-3.5 h-3.5 [@media(max-height:539px)]:w-2.5 [@media(max-height:539px)]:h-2.5 text-amber-400" />
                </div>
                <div className="flex flex-col text-left min-w-0">
                  <span className="text-[9px] [@media(max-height:539px)]:hidden text-purple-300/70 font-semibold uppercase leading-none">Koin</span>
                  <span className="font-black text-amber-300 text-xs [@media(max-height:539px)]:text-[10px] truncate leading-tight mt-0.5 [@media(max-height:539px)]:mt-0">{koin}</span>
                </div>
              </div>

              {/* Lencana */}
              <div className="flex items-center gap-2 [@media(max-height:539px)]:gap-1.5 px-2.5 py-2 [@media(max-height:539px)]:px-1.5 [@media(max-height:539px)]:py-1 rounded-xl [@media(max-height:539px)]:rounded-lg bg-[#150e2c]/90 border border-purple-800/50 shadow-sm">
                <div className="w-6 h-6 [@media(max-height:539px)]:w-4 [@media(max-height:539px)]:h-4 rounded-lg bg-purple-500/20 flex items-center justify-center shrink-0 border border-purple-400/30">
                  <Award className="w-3.5 h-3.5 [@media(max-height:539px)]:w-2.5 [@media(max-height:539px)]:h-2.5 text-purple-300" />
                </div>
                <div className="flex flex-col text-left min-w-0">
                  <span className="text-[9px] [@media(max-height:539px)]:hidden text-purple-300/70 font-semibold uppercase leading-none">Lencana</span>
                  <span className="font-black text-purple-200 text-xs [@media(max-height:539px)]:text-[10px] truncate leading-tight mt-0.5 [@media(max-height:539px)]:mt-0">{badgeCount} Badge</span>
                </div>
              </div>

              {/* ELO Rating */}
              <div className="flex [@media(max-height:539px)]:hidden items-center gap-2 px-2.5 py-2 rounded-xl bg-[#150e2c]/90 border border-emerald-800/50 shadow-sm">
                <div className="w-6 h-6 rounded-lg bg-emerald-500/20 flex items-center justify-center shrink-0 border border-emerald-500/30">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                <div className="flex flex-col text-left min-w-0">
                  <span className="text-[9px] text-purple-300/70 font-semibold uppercase leading-none">ELO</span>
                  <span className="font-black text-emerald-300 text-xs truncate leading-tight mt-0.5">{eloRating.toLocaleString("id-ID")}</span>
                </div>
              </div>

              {/* Total XP */}
              <div className="flex [@media(max-height:539px)]:hidden items-center gap-2 px-2.5 py-2 rounded-xl bg-[#150e2c]/90 border border-cyan-800/50 shadow-sm">
                <div className="w-6 h-6 rounded-lg bg-cyan-500/20 flex items-center justify-center shrink-0 border border-cyan-500/30">
                  <Zap className="w-3.5 h-3.5 text-cyan-400" />
                </div>
                <div className="flex flex-col text-left min-w-0">
                  <span className="text-[9px] text-purple-300/70 font-semibold uppercase leading-none">Total XP</span>
                  <span className="font-black text-cyan-300 text-xs truncate leading-tight mt-0.5">{totalXp.toLocaleString("id-ID")}</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex shrink-0 flex-col items-center my-4 px-2">
            <div
              title={mentor?.name || DEFAULT_MENTOR.name}
              className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#ffc94a] shadow-md bg-[#251e4f]"
            >
              <img
                src={profile?.avatarUrl || mentor?.avatar || DEFAULT_MENTOR.avatar}
                alt={mentor?.name || "Avatar"}
                className="w-full h-full object-cover object-top"
              />
            </div>
          </div>
        )}

        {/* 3. MENU NAVIGASI (MENGISI RUANG SIDEBAR AGAR TIDAK KOSONG) */}
        {!isCollapsed && (
          <div className="shrink-0 px-3.5 py-1 [@media(max-height:539px)]:px-2 [@media(max-height:539px)]:py-0.5">
            <div className="px-3 mb-2 [@media(min-height:540px)_and_(max-height:760px)]:mb-1 [@media(max-height:539px)]:hidden text-[10px] font-black tracking-widest text-purple-300/60 uppercase">
              Petualangan Syariah
            </div>

            <nav className="flex flex-col gap-1.5 [@media(min-height:540px)_and_(max-height:760px)]:gap-1 [@media(max-height:539px)]:gap-0.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/game" && pathname.startsWith(item.href));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMobileOpen && setIsMobileOpen(false)}
                    className={`flex items-center justify-between px-3.5 py-2.5 [@media(min-height:540px)_and_(max-height:760px)]:py-1.5 [@media(max-height:539px)]:px-2 [@media(max-height:539px)]:py-1 rounded-xl [@media(max-height:539px)]:rounded-lg font-bold text-xs [@media(min-height:540px)_and_(max-height:760px)]:text-[11px] [@media(max-height:539px)]:text-[10px] transition-all cursor-pointer group ${
                      isActive
                        ? "bg-gradient-to-r from-[#7858ca] to-[#5740a0] text-white shadow-md border border-[#ffc94a]/40"
                        : "text-purple-200/80 hover:bg-[#281f4f] hover:text-white"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3 [@media(max-height:539px)]:gap-2">
                      <Icon
                        className={`w-4 h-4 [@media(max-height:539px)]:w-3.5 [@media(max-height:539px)]:h-3.5 shrink-0 transition-transform group-hover:scale-110 ${
                          isActive ? "text-[#ffc94a]" : "text-purple-300"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </div>

                    <ChevronRight
                      className={`w-3.5 h-3.5 transition-transform ${
                        isActive
                          ? "text-[#ffc94a] translate-x-0.5"
                          : "text-purple-400/40 group-hover:text-white group-hover:translate-x-0.5"
                      }`}
                    />
                  </Link>
                );
              })}
            </nav>
          </div>
        )}

        {/* 4. MISI AKTIF & STATUS BELAJAR WIDGET */}
        {!isCollapsed && (
          <div className="mx-3.5 mt-3 mb-2 [@media(max-height:760px)]:mt-2 [@media(max-height:760px)]:mb-1 [@media(max-height:539px)]:hidden flex shrink-0 flex-col gap-2">
            {isMissionLoading ? (
              <div className="animate-pulse rounded-2xl border border-purple-800/40 bg-[#1d163a] p-3">
                <div className="mb-2 h-2.5 w-24 rounded-full bg-purple-700/40" />
                <div className="mb-1.5 h-3 w-40 rounded-full bg-purple-700/30" />
                <div className="h-2.5 w-full rounded-full bg-purple-700/20" />
              </div>
            ) : nextMission ? (
              <Link
                href={
                  nextMission.isUnlocked
                    ? `/mahasiswa/modul/${nextMission.id_modul}`
                    : "/mahasiswa/modul"
                }
                onClick={() => setIsMobileOpen && setIsMobileOpen(false)}
                title={nextMission.isUnlocked ? undefined : nextMission.lockReason}
                className="group rounded-2xl border border-purple-800/40 bg-gradient-to-br from-[#1d163a] to-[#251c4a] p-3 text-xs shadow-md transition hover:border-[#ffc94a]/50 hover:shadow-[0_0_18px_rgba(255,201,74,0.15)]"
              >
                <div className="mb-1 flex items-center justify-between gap-2 text-[10px] font-black text-amber-300">
                  <span className="flex min-w-0 items-center gap-1.5">
                    {nextMission.isUnlocked ? (
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#ffc94a]" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 shrink-0 text-purple-400" />
                    )}
                    <span className="truncate">
                      {nextMission.isUnlocked ? "Misi Berikutnya" : "Misi Terkunci"}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full border border-purple-800/60 bg-[#150f2a] px-2 py-0.5 font-extrabold text-[#ffc94a]">
                    +{nextMission.rewardXp} XP
                  </span>
                </div>
                <p className="truncate text-[12px] font-black text-white">
                  Bab {String(nextMission.id_modul).padStart(2, "0")} · {nextMission.chapterTitle}
                </p>
                <p className="mt-0.5 line-clamp-1 text-[10px] text-purple-200/70">
                  {nextMission.missionSubtitle}
                </p>
                <span className="mt-1.5 flex items-center gap-1 text-[10px] font-bold text-[#ffc94a] transition group-hover:gap-2">
                  {nextMission.isUnlocked ? "Lanjutkan misi" : "Lihat syaratnya"}
                  <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            ) : (
              <Link
                href="/mahasiswa/arena"
                onClick={() => setIsMobileOpen && setIsMobileOpen(false)}
                className="group rounded-2xl border border-[#ffc94a]/40 bg-gradient-to-br from-[#2a1f0f] to-[#1d163a] p-3 text-xs shadow-md transition hover:border-[#ffc94a]/70"
              >
                <div className="mb-1 flex items-center gap-1.5 text-[10px] font-black text-amber-300">
                  <Trophy className="h-3.5 w-3.5 text-[#ffc94a]" />
                  <span>Semua Bab Tuntas</span>
                </div>
                <p className="truncate text-[12px] font-black text-white">
                  Uji dirimu di Arena Minigame
                </p>
                <span className="mt-1.5 flex items-center gap-1 text-[10px] font-bold text-[#ffc94a] transition group-hover:gap-2">
                  Masuk arena
                  <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            )}
          </div>
        )}

        <div className="flex-1" />

        {/* 5. FOOTER & TOMBOL LOGOUT */}
        <div className="mt-auto w-full shrink-0 p-3.5 [@media(max-height:760px)]:p-2.5 [@media(max-height:539px)]:p-2 border-t border-purple-900/40 flex flex-col gap-2">
          <button
            onClick={handleLogout}
            aria-label="Keluar"
            className={`flex items-center justify-center text-rose-300 hover:text-white bg-rose-500/10 hover:bg-rose-600/80 border border-rose-500/30 transition-all rounded-xl [@media(max-height:539px)]:rounded-lg cursor-pointer ${
              isCollapsed ? "w-10 h-10 p-0 mx-auto" : "w-full gap-2.5 px-4 py-2.5 [@media(max-height:760px)]:py-2 [@media(max-height:539px)]:py-1 [@media(max-height:539px)]:px-2"
            }`}
            title="Keluar"
          >
            <LogOut className="h-4 w-4 [@media(max-height:539px)]:h-3.5 [@media(max-height:539px)]:w-3.5 shrink-0" />
            {!isCollapsed && <span className="text-xs [@media(max-height:539px)]:text-[10px] font-bold tracking-wide">Keluar</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
