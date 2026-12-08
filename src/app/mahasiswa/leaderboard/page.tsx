"use client";

import { useLeaderboard } from "@/hooks/useLeaderboard";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useGameAudio } from "@/hooks/useGameAudio";
import { GameHUD } from "@/components/visual-novel";
import { getPlayerLevel } from "@/lib/game/playerLevel";
import Link from "next/link";
import {
  Loader2,
  Trophy,
  Sparkles,
  Zap,
  RotateCcw,
  AlertCircle,
  Crown,
  BookOpen,
  Swords,
  Map as MapIcon,
} from "lucide-react";

export default function LeaderboardPage() {
  const { profile } = useCurrentUser();
  const { leaderboard, isLoading, error, refetch, myRankInfo } = useLeaderboard(
    profile?.idMahasiswa,
  );
  const audio = useGameAudio({ bgmSrc: "/sounds/bgm-arena.mp3" });

  // Helper pembuat avatar kalau belum ada foto
  const getAvatar = (url?: string | null, name?: string | null) =>
    url ||
    `/game/npc-1.png`;

  const levelInfo = getPlayerLevel(profile?.totalXp ?? 0);

  // Loading State
  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-4 py-4">
        <div className="h-36 animate-pulse rounded-3xl border border-purple-500/25 bg-[#181133]/80" />
        <div className="flex flex-col items-center justify-center gap-3 py-16">
          <Loader2 className="h-10 w-10 animate-spin text-[#ffc94a]" />
          <p className="text-sm font-bold text-purple-200">
            Menghitung Skor & Mempersiapkan Podium...
          </p>
        </div>
      </div>
    );
  }

  // Error State
  if (error) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-16 text-center">
        <div className="rounded-3xl border border-rose-500/40 bg-[#1f1030] p-8">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-300">
            <AlertCircle className="h-8 w-8" />
          </div>
          <h2 className="mb-2 text-xl font-black text-white">Gagal Memuat Peringkat</h2>
          <p className="mb-6 text-sm text-purple-200/70">{error}</p>
          <button
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-6 py-2.5 text-sm font-black text-[#251a3d] shadow-md transition hover:brightness-110"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Coba Lagi</span>
          </button>
        </div>
      </div>
    );
  }

  // Pisahkan Top 3 dan Peringkat 4+
  const top3 = leaderboard.slice(0, 3);
  const rest = leaderboard.slice(3);

  const rank1 = top3[0];
  const rank2 = top3[1];
  const rank3 = top3[2];

  const hasData = leaderboard.length > 0;

  return (
    <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col gap-3 lg:overflow-hidden [@media(max-height:520px)]:overflow-visible">
      {/* ================= BANNER HALL OF FAME ================= */}
      <div className="relative shrink-0 overflow-hidden rounded-3xl border border-purple-500/30 bg-gradient-to-br from-[#2a1d52] via-[#221641] to-[#1b1238] px-5 py-3.5 shadow-[0_10px_30px_rgba(10,5,25,0.5)]">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#ffc94a]/12 blur-3xl" />
        <div className="pointer-events-none absolute -left-16 bottom-0 h-64 w-64 rounded-full bg-purple-600/20 blur-3xl" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-[#ffc94a]/50 bg-[#ffc94a]/10 shadow-[0_0_20px_rgba(255,201,74,0.25)]">
              <Trophy className="h-5 w-5 text-[#ffc94a]" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[#ffc94a]">
                <Sparkles className="h-3 w-3" />
                Papan Peringkat Mahasiswa
              </span>
              <h1 className="text-xl font-black tracking-wide text-white sm:text-2xl">
                Hall of Fame
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/game/map"
              className="flex items-center gap-1.5 rounded-xl border border-purple-400/40 bg-[#2b1f4d] px-3 py-1.5 text-[11px] font-black text-purple-100 transition hover:bg-[#382a63]"
            >
              <MapIcon className="h-3.5 w-3.5 text-[#ffc94a]" />
              Peta Kota
            </Link>
            <Link
              href="/mahasiswa/arena"
              className="flex items-center gap-1.5 rounded-xl border border-purple-400/40 bg-[#2b1f4d] px-3 py-1.5 text-[11px] font-black text-purple-100 transition hover:bg-[#382a63]"
            >
              <Swords className="h-3.5 w-3.5 text-[#ffc94a]" />
              Arena
            </Link>
          </div>
        </div>
      </div>

      {/* ================= HUD PEMAIN & PERINGKATKU ================= */}
      <div className="grid shrink-0 grid-cols-1 gap-3 lg:grid-cols-12">
        <div className={profile?.idMahasiswa && myRankInfo ? "lg:col-span-7" : "lg:col-span-12"}>
          <GameHUD
            totalXp={profile?.totalXp ?? 0}
            koin={profile?.totalPoin ?? 0}
            chapterLabel={`Level ${levelInfo.level}`}
            missionLabel={
              myRankInfo
                ? `Peringkat #${myRankInfo.rank} dari ${leaderboard.length} konsultan`
                : "Peringkat belum tersedia"
            }
            progress={{
              current: myRankInfo ? Math.max(0, leaderboard.length - myRankInfo.rank + 1) : 0,
              total: Math.max(1, leaderboard.length),
            }}
            audio={audio}
          />
        </div>

        {profile?.idMahasiswa && myRankInfo && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#ffc94a]/40 bg-gradient-to-r from-[#2e1d52] via-[#24173f] to-[#1a1230] px-4 py-2.5 shadow-[0_0_24px_rgba(255,201,74,0.12)] lg:col-span-5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 border-[#ffc94a] bg-[#2b1f4d]">
                <img
                  src={getAvatar(profile.avatarUrl, profile.namaMahasiswa)}
                  alt="Avatar Anda"
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div className="min-w-0">
                <span className="text-[9px] font-black uppercase tracking-wider text-amber-300">
                  Peringkatmu
                </span>
                <h3 className="truncate text-sm font-black text-white">
                  {profile.namaMahasiswa}
                </h3>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <div className="text-center">
                <span className="text-[9px] font-black uppercase text-purple-300/80">Posisi</span>
                <p className="text-base font-black text-[#ffc94a]">
                  #{myRankInfo.rank}
                </p>
              </div>

              <div className="text-center">
                <span className="text-[9px] font-black uppercase text-purple-300/80">XP</span>
                <p className="flex items-center gap-1 text-base font-black text-emerald-300">
                  <Zap className="h-3.5 w-3.5 fill-emerald-300" />
                  {myRankInfo.total_xp.toLocaleString("id-ID")}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ================= JIKA DATA KOSONG ================= */}
      {!hasData ? (
        <div className="rounded-3xl border border-dashed border-purple-500/30 bg-[#181133]/60 p-12 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ffc94a]/15 text-[#ffc94a]">
            <Trophy className="h-7 w-7" />
          </div>
          <h3 className="text-lg font-black text-white">Belum Ada Catatan Peringkat</h3>
          <p className="mx-auto mt-1 max-w-sm text-xs text-purple-200/70">
            Jadilah mahasiswa pertama yang menyelesaikan kuis dan menempati puncak podium Hall of
            Fame!
          </p>
          <Link
            href="/mahasiswa/modul"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-6 py-2.5 text-xs font-black text-[#251a3d] shadow-md transition hover:brightness-110"
          >
            <BookOpen className="h-4 w-4" />
            <span>Mulai Pembelajaran Modul</span>
          </Link>
        </div>
      ) : (
        <>
          {/* ================= PODIUM TOP 3 ================= */}
          <div className="grid shrink-0 grid-cols-3 items-end justify-center gap-2 pt-3 sm:flex sm:gap-4 md:gap-8">
            {/* JUARA 2 (KIRI) */}
            {rank2 ? (
              <div className="order-1 flex min-w-0 flex-col items-center sm:order-none">
                <div className="relative mb-2">
                  <div className="relative z-10 h-14 w-14 overflow-hidden rounded-full border-4 border-slate-300/70 bg-[#2b1f4d] shadow-[0_0_18px_rgba(203,213,225,0.25)] sm:h-16 sm:w-16">
                    <img
                      src={getAvatar(rank2.avatar_url, rank2.nama_mahasiswa)}
                      alt={rank2.nama_mahasiswa}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="absolute -bottom-2 left-1/2 z-20 -translate-x-1/2 rounded-full border-2 border-[#160f2d] bg-slate-400 px-2 py-0.5 text-[9px] font-black text-slate-900 shadow-md">
                    #2
                  </div>
                </div>
                <div className="mb-1.5 w-full min-w-0 text-center">
                  <p className="mx-auto w-full max-w-[88px] truncate text-xs font-bold text-purple-100 sm:max-w-[128px]">
                    {rank2.nama_mahasiswa}
                  </p>
                  <p className="flex items-center justify-center gap-0.5 text-[11px] font-extrabold text-emerald-300">
                    <Zap className="h-3 w-3 shrink-0 fill-emerald-300" />
                    {rank2.total_xp.toLocaleString("id-ID")} XP
                  </p>
                </div>
                <div className="flex h-12 w-full max-w-[88px] items-center justify-center rounded-t-2xl border border-slate-300/40 bg-gradient-to-t from-slate-600/60 to-slate-400/40 text-sm font-black text-slate-100 shadow-lg sm:h-14 sm:max-w-[128px]">
                  2
                </div>
              </div>
            ) : null}

            {/* JUARA 1 (TENGAH) */}
            {rank1 ? (
              <div className="order-2 z-10 flex min-w-0 flex-col items-center sm:order-none">
                <div className="relative mb-2">
                  <div className="absolute -top-4 left-1/2 z-30 -translate-x-1/2 animate-bounce text-2xl drop-shadow-[0_0_10px_rgba(255,201,74,0.7)]">
                    👑
                  </div>
                  <div className="relative z-10 h-16 w-16 overflow-hidden rounded-full border-4 border-[#ffc94a] bg-[#2b1f4d] shadow-[0_0_30px_rgba(255,201,74,0.45)] sm:h-20 sm:w-20">
                    <img
                      src={getAvatar(rank1.avatar_url, rank1.nama_mahasiswa)}
                      alt={rank1.nama_mahasiswa}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="absolute -bottom-2.5 left-1/2 z-20 -translate-x-1/2 rounded-full border-2 border-[#160f2d] bg-gradient-to-r from-[#ffc94a] to-[#d99a1e] px-2.5 py-0.5 text-[10px] font-black text-[#2a1c0a] shadow-md">
                    #1
                  </div>
                </div>
                <div className="mb-1.5 w-full min-w-0 text-center">
                  <p className="mx-auto w-full max-w-[100px] truncate text-xs font-black text-white sm:max-w-[160px] sm:text-sm">
                    {rank1.nama_mahasiswa}
                  </p>
                  <p className="flex items-center justify-center gap-0.5 text-[11px] font-extrabold text-emerald-300">
                    <Zap className="h-3 w-3 shrink-0 fill-emerald-300" />
                    {rank1.total_xp.toLocaleString("id-ID")} XP
                  </p>
                </div>
                <div className="flex h-16 w-full max-w-[100px] items-center justify-center rounded-t-2xl border border-[#ffc94a]/50 bg-gradient-to-t from-[#c99a1e]/70 to-[#ffc94a]/60 text-base font-black text-[#2a1c0a] shadow-[0_-4px_24px_rgba(255,201,74,0.25)] sm:h-20 sm:max-w-[160px]">
                  1
                </div>
              </div>
            ) : null}

            {/* JUARA 3 (KANAN) */}
            {rank3 ? (
              <div className="order-3 flex min-w-0 flex-col items-center sm:order-none">
                <div className="relative mb-2">
                  <div className="relative z-10 h-14 w-14 overflow-hidden rounded-full border-4 border-amber-700/70 bg-[#2b1f4d] shadow-[0_0_18px_rgba(180,83,9,0.3)] sm:h-16 sm:w-16">
                    <img
                      src={getAvatar(rank3.avatar_url, rank3.nama_mahasiswa)}
                      alt={rank3.nama_mahasiswa}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="absolute -bottom-2 left-1/2 z-20 -translate-x-1/2 rounded-full border-2 border-[#160f2d] bg-amber-700 px-2 py-0.5 text-[9px] font-black text-white shadow-md">
                    #3
                  </div>
                </div>
                <div className="mb-1.5 w-full min-w-0 text-center">
                  <p className="mx-auto w-full max-w-[88px] truncate text-xs font-bold text-purple-100 sm:max-w-[128px]">
                    {rank3.nama_mahasiswa}
                  </p>
                  <p className="flex items-center justify-center gap-0.5 text-[11px] font-extrabold text-emerald-300">
                    <Zap className="h-3 w-3 shrink-0 fill-emerald-300" />
                    {rank3.total_xp.toLocaleString("id-ID")} XP
                  </p>
                </div>
                <div className="flex h-10 w-full max-w-[88px] items-center justify-center rounded-t-2xl border border-amber-700/40 bg-gradient-to-t from-amber-800/60 to-amber-600/40 text-sm font-black text-amber-100 shadow-lg sm:h-12 sm:max-w-[128px]">
                  3
                </div>
              </div>
            ) : null}
          </div>

          {/* ================= DAFTAR PERINGKAT 4+ ================= */}
          <div className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col gap-2 lg:overflow-hidden [@media(max-height:520px)]:overflow-visible">
            <h3 className="shrink-0 flex items-center gap-2 px-2 text-[11px] font-black uppercase tracking-wider text-purple-300/80">
              <Crown className="h-3.5 w-3.5 text-[#ffc94a]" />
              Daftar Penantang (Peringkat 4+)
            </h3>
            <div className="no-scrollbar flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-0.5">
              {rest.length > 0 ? (
                rest.map((player) => {
                  const isMe = player.id_mahasiswa === profile?.idMahasiswa;
                  return (
                    <div
                      key={player.id_mahasiswa}
                      className={`flex min-w-0 shrink-0 items-center justify-between gap-2 rounded-2xl p-2.5 transition-all ${
                        isMe
                          ? "border border-[#ffc94a]/50 bg-[#ffc94a]/10 shadow-[0_0_18px_rgba(255,201,74,0.12)]"
                          : "border border-purple-500/25 bg-[#181133]/80 hover:border-purple-400/50"
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="w-7 shrink-0 text-center text-xs font-black text-purple-400">
                          #{player.rank}
                        </span>
                        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-purple-500/40 bg-[#2b1f4d]">
                          <img
                            src={getAvatar(player.avatar_url, player.nama_mahasiswa)}
                            alt={player.nama_mahasiswa}
                            className="h-full w-full object-cover object-top"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`truncate text-xs font-bold sm:text-sm ${
                              isMe ? "text-[#ffc94a]" : "text-purple-100"
                            }`}
                          >
                            {player.nama_mahasiswa}
                            {isMe && (
                              <span className="ml-2 inline-block rounded-md bg-[#ffc94a] px-1.5 py-0.5 text-[10px] font-black text-[#2a1c0a]">
                                Kamu
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      <span className="flex shrink-0 items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-black text-emerald-300">
                        <Zap className="h-3 w-3 fill-emerald-300" />
                        {player.total_xp.toLocaleString("id-ID")} XP
                      </span>
                    </div>
                  );
                })
              ) : (
                <p className="py-4 text-center text-xs text-purple-300/60">
                  Belum ada penantang lainnya di daftar ini.
                </p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
