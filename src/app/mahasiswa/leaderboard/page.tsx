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
    `https://api.dicebear.com/7.x/micah/svg?seed=${name || "Mahasiswa"}&backgroundColor=transparent`;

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
    <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col gap-5 py-2">
      {/* ================= BANNER HALL OF FAME ================= */}
      <div className="relative overflow-hidden rounded-3xl border border-purple-500/30 bg-gradient-to-br from-[#2a1d52] via-[#221641] to-[#1b1238] p-5 text-center shadow-[0_10px_30px_rgba(10,5,25,0.5)] sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#ffc94a]/12 blur-3xl" />
        <div className="pointer-events-none absolute -left-16 bottom-0 h-64 w-64 rounded-full bg-purple-600/20 blur-3xl" />

        <div className="relative z-10 flex flex-col items-center">
          <div className="mb-3 inline-flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#ffc94a]/50 bg-[#ffc94a]/10 shadow-[0_0_28px_rgba(255,201,74,0.3)]">
            <Trophy className="h-8 w-8 text-[#ffc94a]" />
          </div>

          <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#ffc94a]/40 bg-[#ffc94a]/15 px-3.5 py-1 text-[11px] font-black text-[#ffc94a]">
            <Sparkles className="h-3 w-3" />
            Papan Peringkat Mahasiswa
          </span>

          <h1 className="text-2xl font-black tracking-wide text-white sm:text-4xl">
            Hall of Fame
          </h1>

          <p className="mt-2 max-w-md text-xs font-medium leading-relaxed text-purple-200/80 sm:text-sm">
            Peringkat akumulasi poin XP mahasiswa Syariah-Quest berdasarkan aktivitas kuis,
            modul, dan evaluasi adaptif.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <Link
              href="/game/map"
              className="flex items-center gap-1.5 rounded-xl border border-purple-400/40 bg-[#2b1f4d] px-3 py-2 text-[11px] font-black text-purple-100 transition hover:bg-[#382a63]"
            >
              <MapIcon className="h-3.5 w-3.5 text-[#ffc94a]" />
              Peta Kota
            </Link>
            <Link
              href="/mahasiswa/arena"
              className="flex items-center gap-1.5 rounded-xl border border-purple-400/40 bg-[#2b1f4d] px-3 py-2 text-[11px] font-black text-purple-100 transition hover:bg-[#382a63]"
            >
              <Swords className="h-3.5 w-3.5 text-[#ffc94a]" />
              Arena
            </Link>
          </div>
        </div>
      </div>

      {/* ================= HUD PEMAIN ================= */}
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

      {/* ================= KARTU PERINGKATKU ================= */}
      {profile?.idMahasiswa && myRankInfo && (
        <div className="rounded-2xl border border-[#ffc94a]/40 bg-gradient-to-r from-[#2e1d52] via-[#24173f] to-[#1a1230] p-4 shadow-[0_0_24px_rgba(255,201,74,0.12)]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="relative h-12 w-12 overflow-hidden rounded-full border-2 border-[#ffc94a] bg-[#2b1f4d]">
                <img
                  src={getAvatar(profile.avatarUrl, profile.namaMahasiswa)}
                  alt="Avatar Anda"
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                  Peringkatmu Saat Ini
                </span>
                <h3 className="text-sm font-black text-white sm:text-base">
                  {profile.namaMahasiswa}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-4 sm:gap-6">
              <div className="text-center">
                <span className="text-[10px] font-black uppercase text-purple-300/80">Posisi</span>
                <p className="text-lg font-black text-[#ffc94a] sm:text-xl">
                  #{myRankInfo.rank}
                </p>
              </div>

              <div className="text-center">
                <span className="text-[10px] font-black uppercase text-purple-300/80">Total XP</span>
                <p className="flex items-center gap-1 text-lg font-black text-emerald-300 sm:text-xl">
                  <Zap className="h-4 w-4 fill-emerald-300" />
                  {myRankInfo.total_xp.toLocaleString("id-ID")}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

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
          <div className="grid grid-cols-3 items-end justify-center gap-2 sm:flex sm:gap-4 md:gap-8">
            {/* JUARA 2 (KIRI) */}
            {rank2 ? (
              <div className="order-1 flex min-w-0 flex-col items-center sm:order-none">
                <div className="relative mb-3">
                  <div className="relative z-10 h-16 w-16 overflow-hidden rounded-full border-4 border-slate-300/70 bg-[#2b1f4d] shadow-[0_0_18px_rgba(203,213,225,0.25)] sm:h-20 sm:w-20 md:h-24 md:w-24">
                    <img
                      src={getAvatar(rank2.avatar_url, rank2.nama_mahasiswa)}
                      alt={rank2.nama_mahasiswa}
                      className="h-full w-full object-cover p-1"
                    />
                  </div>
                  <div className="absolute -bottom-2.5 left-1/2 z-20 -translate-x-1/2 rounded-full border-2 border-[#160f2d] bg-slate-400 px-2.5 py-0.5 text-[10px] font-black text-slate-900 shadow-md">
                    #2
                  </div>
                </div>
                <div className="mb-2 w-full min-w-0 text-center">
                  <p className="mx-auto w-full max-w-[88px] truncate text-xs font-bold text-purple-100 sm:max-w-[128px] sm:text-sm">
                    {rank2.nama_mahasiswa}
                  </p>
                  <p className="flex items-center justify-center gap-0.5 text-xs font-extrabold text-emerald-300 sm:text-sm">
                    <Zap className="h-3 w-3 shrink-0 fill-emerald-300" />
                    {rank2.total_xp.toLocaleString("id-ID")} XP
                  </p>
                </div>
                <div className="flex h-20 w-full max-w-[88px] items-center justify-center rounded-t-2xl border border-slate-300/40 bg-gradient-to-t from-slate-600/60 to-slate-400/40 text-sm font-black text-slate-100 shadow-lg sm:h-24 sm:max-w-[128px] md:h-28">
                  2
                </div>
              </div>
            ) : null}

            {/* JUARA 1 (TENGAH) */}
            {rank1 ? (
              <div className="order-2 z-10 flex min-w-0 flex-col items-center sm:order-none">
                <div className="relative mb-3">
                  <div className="absolute -top-5 left-1/2 z-30 -translate-x-1/2 animate-bounce text-3xl drop-shadow-[0_0_10px_rgba(255,201,74,0.7)] sm:-top-6 sm:text-4xl">
                    👑
                  </div>
                  <div className="relative z-10 h-20 w-20 overflow-hidden rounded-full border-[5px] border-[#ffc94a] bg-[#2b1f4d] shadow-[0_0_30px_rgba(255,201,74,0.45)] sm:h-28 sm:w-28 md:h-32 md:w-32">
                    <img
                      src={getAvatar(rank1.avatar_url, rank1.nama_mahasiswa)}
                      alt={rank1.nama_mahasiswa}
                      className="h-full w-full object-cover p-1.5"
                    />
                  </div>
                  <div className="absolute -bottom-3 left-1/2 z-20 -translate-x-1/2 rounded-full border-2 border-[#160f2d] bg-gradient-to-r from-[#ffc94a] to-[#d99a1e] px-3 py-0.5 text-xs font-black text-[#2a1c0a] shadow-md">
                    #1
                  </div>
                </div>
                <div className="mb-2 w-full min-w-0 text-center">
                  <p className="mx-auto w-full max-w-[100px] truncate text-xs font-black text-white sm:max-w-[160px] sm:text-base">
                    {rank1.nama_mahasiswa}
                  </p>
                  <p className="flex items-center justify-center gap-0.5 text-xs font-extrabold text-emerald-300 sm:text-sm">
                    <Zap className="h-3 w-3 shrink-0 fill-emerald-300" />
                    {rank1.total_xp.toLocaleString("id-ID")} XP
                  </p>
                </div>
                <div className="flex h-28 w-full max-w-[100px] items-center justify-center rounded-t-2xl border border-[#ffc94a]/50 bg-gradient-to-t from-[#c99a1e]/70 to-[#ffc94a]/60 text-base font-black text-[#2a1c0a] shadow-[0_-4px_24px_rgba(255,201,74,0.25)] sm:h-32 sm:max-w-[160px] md:h-40">
                  1
                </div>
              </div>
            ) : null}

            {/* JUARA 3 (KANAN) */}
            {rank3 ? (
              <div className="order-3 flex min-w-0 flex-col items-center sm:order-none">
                <div className="relative mb-3">
                  <div className="relative z-10 h-16 w-16 overflow-hidden rounded-full border-4 border-amber-700/70 bg-[#2b1f4d] shadow-[0_0_18px_rgba(180,83,9,0.3)] sm:h-20 sm:w-20 md:h-24 md:w-24">
                    <img
                      src={getAvatar(rank3.avatar_url, rank3.nama_mahasiswa)}
                      alt={rank3.nama_mahasiswa}
                      className="h-full w-full object-cover p-1"
                    />
                  </div>
                  <div className="absolute -bottom-2.5 left-1/2 z-20 -translate-x-1/2 rounded-full border-2 border-[#160f2d] bg-amber-700 px-2.5 py-0.5 text-[10px] font-black text-white shadow-md">
                    #3
                  </div>
                </div>
                <div className="mb-2 w-full min-w-0 text-center">
                  <p className="mx-auto w-full max-w-[88px] truncate text-xs font-bold text-purple-100 sm:max-w-[128px] sm:text-sm">
                    {rank3.nama_mahasiswa}
                  </p>
                  <p className="flex items-center justify-center gap-0.5 text-xs font-extrabold text-emerald-300 sm:text-sm">
                    <Zap className="h-3 w-3 shrink-0 fill-emerald-300" />
                    {rank3.total_xp.toLocaleString("id-ID")} XP
                  </p>
                </div>
                <div className="flex h-16 w-full max-w-[88px] items-center justify-center rounded-t-2xl border border-amber-700/40 bg-gradient-to-t from-amber-800/60 to-amber-600/40 text-sm font-black text-amber-100 shadow-lg sm:h-20 sm:max-w-[128px] md:h-24">
                  3
                </div>
              </div>
            ) : null}
          </div>

          {/* ================= DAFTAR PERINGKAT 4+ ================= */}
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-2">
            <h3 className="mb-1 flex items-center gap-2 px-2 text-[11px] font-black uppercase tracking-wider text-purple-300/80">
              <Crown className="h-3.5 w-3.5 text-[#ffc94a]" />
              Daftar Penantang (Peringkat 4+)
            </h3>
            {rest.length > 0 ? (
              rest.map((player) => {
                const isMe = player.id_mahasiswa === profile?.idMahasiswa;
                return (
                  <div
                    key={player.id_mahasiswa}
                    className={`flex min-w-0 items-center justify-between gap-2 rounded-2xl p-3 transition-all ${
                      isMe
                        ? "border border-[#ffc94a]/50 bg-[#ffc94a]/10 shadow-[0_0_18px_rgba(255,201,74,0.12)]"
                        : "border border-purple-500/25 bg-[#181133]/80 hover:border-purple-400/50"
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="w-7 shrink-0 text-center text-xs font-black text-purple-400">
                        #{player.rank}
                      </span>
                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-purple-500/40 bg-[#2b1f4d]">
                        <img
                          src={getAvatar(player.avatar_url, player.nama_mahasiswa)}
                          alt={player.nama_mahasiswa}
                          className="h-full w-full object-cover"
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
                    <span className="flex shrink-0 items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-black text-emerald-300">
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
        </>
      )}
    </div>
  );
}
