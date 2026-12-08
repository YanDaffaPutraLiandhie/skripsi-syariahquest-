"use client";

import { useState } from "react";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useBadges } from "@/hooks/useBadges";
import { useProgressModul } from "@/hooks/useProgressModul";
import { Loader2, Trophy, ArrowRight, TrendingUp } from "lucide-react";
import EditProfileModal from "@/components/Profile/EditProfileModal";

import { DEFAULT_MENTOR } from "@/constants/mentors";
import AllBadgesModal from "@/components/Profile/AllBadgesModal";

export default function ProfilePage() {
  const { profile, isLoading, refetch } = useCurrentUser();

  const [showEditModal, setShowEditModal] = useState(false);
  const [showAllBadges, setShowAllBadges] = useState(false);

  const { badges: userBadges, isLoading: isBadgesLoading } = useBadges(
    profile?.idMahasiswa
  );

  const { progress, isLoading: isProgressLoading } = useProgressModul(
    profile?.idMahasiswa
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-[#ffc94a]" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center py-20 text-purple-400">
        Gagal memuat profil. Coba refresh halaman.
      </div>
    );
  }

  const avatarSrc =
    profile.avatarUrl || DEFAULT_MENTOR.avatar;

  const maxItems = Math.max(progress.length - 1, 1);

  const chartPoints = progress
    .map((p, i) => {
      const x = 5 + (i / maxItems) * 90;
      const y = 55 - (p.nilai ?? 0) / 2;

      return `${x},${y}`;
    })
    .join(" ");

  const areaPoints =
    progress.length > 1
      ? `5,60 ${chartPoints} ${
          5 + ((progress.length - 1) / maxItems) * 90
        },60`
      : "";

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col gap-4 lg:overflow-hidden [@media(max-height:520px)]:overflow-visible">
      {/* PROFILE HEADER BANNER */}
      <div className="relative shrink-0 overflow-hidden rounded-[24px] border border-purple-500/30 bg-gradient-to-br from-[#2b1f4d] via-[#221641] to-[#181133] p-5 shadow-[0_15px_45px_rgba(8,4,18,0.6)] lg:p-6">

        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#ffc94a]/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-purple-500/15 blur-3xl" />
        
        {/* Header Banner Background SVGs */}
        <div className="absolute right-[28%] top-6 h-5 w-5 text-white/40">✨</div>
        <div className="absolute right-[8%] top-10 h-4 w-4 text-[#f2c94c] animate-pulse">✨</div>
        
        {/* Banner Decorative Curved Lines */}
        <div className="pointer-events-none absolute -right-10 top-0 opacity-20">
          <svg width="300" height="200" viewBox="0 0 300 200" fill="none">
            <path d="M50 0 C 150 100, 200 50, 300 200" stroke="white" strokeWidth="3" strokeDasharray="6 6" />
            <circle cx="200" cy="80" r="40" stroke="#f2c94c" strokeWidth="2" />
          </svg>
        </div>

        <div className="relative z-10 flex flex-col items-center gap-5 md:flex-row md:items-center lg:gap-7">
          {/* AVATAR */}
          <div className="relative shrink-0">
            <div className="flex h-28 w-28 flex-shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-[#ffc94a] bg-[#2b1f4d] shadow-[0_0_30px_rgba(255,201,74,0.35)] md:h-32 md:w-32">
              <img
                src={avatarSrc}
                alt="Avatar Profil"
                className="h-full w-full rounded-full object-cover object-top"
              />
            </div>
            {/* BUTTON EDIT */}
            <button
              onClick={() => {
                if (profile.idMahasiswa !== null) {
                  setShowEditModal(true);
                } else {
                  console.error(
                    "ID mahasiswa tidak ditemukan. Tidak dapat membuka edit profil."
                  );
                }
              }}
              aria-label="Edit Profil"
              className="absolute bottom-1 right-1 rounded-full bg-gradient-to-br from-[#ffc94a] to-[#e0a82f] p-2.5 text-[#2a1c0a] shadow-[0_4px_16px_rgba(255,201,74,0.45)] transition-all hover:brightness-110 active:scale-95"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
              </svg>
            </button>
          </div>

          {/* PROFILE INFO */}
          <div className="flex h-full w-full flex-1 flex-col justify-between text-center md:text-left">
            <div>
              <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#ffc94a]/40 bg-[#ffc94a]/12 px-3 py-1 text-[11px] font-bold text-[#ffc94a] shadow-inner backdrop-blur-md">
                <span>✨</span>
                Profil Mahasiswa
              </span>

              <h1 className="text-2xl font-black tracking-wide text-white md:text-3xl">
                {profile.namaMahasiswa}
              </h1>

              <p className="mt-1 text-xs font-medium text-purple-200/70 md:text-sm">
                {profile.deskripsi || "Belum ada deskripsi"}
              </p>
            </div>

            {/* STATISTIK */}
            <div className="mt-4 grid grid-cols-3 gap-2.5 md:gap-3">
              {/* MODUL SELESAI */}
              <div className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-purple-500/25 bg-[#1b1238]/80 p-3 text-white shadow-inner backdrop-blur-md md:flex-row md:justify-start md:gap-3">
                <div className="rounded-full border border-[#ffc94a]/30 bg-[#ffc94a]/12 p-1.5">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-[#ffc94a]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <div className="text-center md:text-left">
                  <div className="text-lg font-black md:text-xl">{profile.modulSelesai}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">Selesai</div>
                </div>
              </div>

              {/* TOTAL XP */}
              <div className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-purple-500/25 bg-[#1b1238]/80 p-3 text-white shadow-inner backdrop-blur-md md:flex-row md:justify-start md:gap-3">
                <div className="rounded-full border border-[#ffc94a]/30 bg-[#ffc94a]/12 p-1.5">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-[#ffc94a]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <div className="text-center md:text-left">
                  <div className="text-lg font-black text-[#ffc94a] md:text-xl">{profile.totalXp}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">Total XP</div>
                </div>
              </div>

              {/* PERINGKAT */}
              <div className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-purple-500/25 bg-[#1b1238]/80 p-3 text-white shadow-inner backdrop-blur-md md:flex-row md:justify-start md:gap-3">
                <div className="rounded-full border border-[#ffc94a]/30 bg-[#ffc94a]/12 p-1.5">
                  <Trophy className="h-5 w-5 text-[#ffc94a]" />
                </div>
                <div className="text-center md:text-left">
                  <div className="text-lg font-black md:text-xl">#{profile.peringkat}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">Peringkat</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Wave Decoration */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-4 opacity-10">
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="h-full w-full fill-[#ffc94a]">
            <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V120H0V95.8C59.71,118.94,130.83,121.3,201,115.8,241.6,112.5,282.6,98.2,321.39,56.44Z" />
          </svg>
        </div>
      </div>

      {/* BADGES DAN PROGRESS */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-2">
        {/* BADGES */}
        <div className="relative flex min-h-0 flex-col overflow-hidden rounded-3xl border border-purple-500/30 bg-[#181133]/90 p-5 text-white shadow-[0_10px_30px_rgba(8,4,18,0.5)]">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[#ffc94a]/10 blur-3xl" />

          <div className="relative mb-3 flex shrink-0 items-center gap-3">
            <h3 className="text-xl font-extrabold">
              Badges
            </h3>

            <span className="rounded-xl border border-purple-500/40 bg-purple-500/15 px-3 py-0.5 text-xs font-bold text-purple-200 shadow-inner">
              {isBadgesLoading ? "..." : userBadges.length}
            </span>
          </div>

          <div className="flex min-h-0 flex-1 flex-wrap items-center justify-center gap-4 pb-3 lg:flex-nowrap lg:overflow-hidden">
            {isBadgesLoading ? (
              <Loader2 className="w-8 h-8 animate-spin opacity-50" />
            ) : userBadges.length === 0 ? (
              <p className="text-sm opacity-60">
                Belum ada badge yang diperoleh.
              </p>
            ) : (
              userBadges.slice(0, 3).map((badge, idx) => (
                <div
                  key={badge.id_badge}
                  title={`${badge.nama_badge} - ${badge.syarat}`}
                  className={`w-20 h-20 ${
                    idx === 1
                      ? "w-24 h-24 transform scale-110 z-10 shadow-2xl shadow-purple-900/50"
                      : "transform -translate-y-1 shadow-lg opacity-90 hover:opacity-100"
                  } bg-purple-500 rounded-full border-4 border-[#ffc94a]/40 flex items-center justify-center overflow-hidden transition-all hover:scale-110 cursor-help`}
                >
                  <img
                    src={badge.icon_url}
                    alt={badge.nama_badge}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))
            )}
          </div>

          <div className="relative mt-auto flex shrink-0 justify-center border-t border-purple-500/25 pt-3">
            <button
              onClick={() => setShowAllBadges(true)}
              className="group flex items-center gap-1 rounded-full border border-purple-500/40 bg-[#241748] px-5 py-1.5 text-xs font-bold transition-colors hover:border-[#ffc94a]/50 hover:bg-[#2d1f52] hover:text-[#ffc94a]"
            >
              Lihat Semua Koleksi

              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>

        {/* PROGRES MODUL */}
        <div className="relative flex min-h-0 flex-col overflow-hidden rounded-3xl border border-purple-500/30 bg-[#181133]/90 p-5 text-white shadow-[0_10px_30px_rgba(8,4,18,0.5)]">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-purple-500/15 blur-3xl" />

          <div className="relative mb-2 flex shrink-0 items-center justify-between">
            <h3 className="flex items-center gap-2 text-xl font-extrabold">
              <TrendingUp className="h-5 w-5 text-emerald-400" />
              Progres Modul
            </h3>
          </div>

          <p className="relative mb-3 shrink-0 text-xs font-medium text-purple-300/70">
            Statistik nilai{" "}
            {progress.length > 0 ? progress.length : ""} modul terakhir
            yang diselesaikan.
          </p>

          <div className="relative mt-auto flex min-h-0 flex-1 flex-col justify-end pb-4">
            {isProgressLoading ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin opacity-50" />
              </div>
            ) : progress.length === 0 ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center opacity-60">
                <TrendingUp className="w-10 h-10 mb-2 opacity-50" />

                <p className="text-sm">
                  Belum ada progress modul.
                  <br />
                  Ayo selesaikan modul pertamamu!
                </p>
              </div>
            ) : (
              <div className="relative h-32 w-full border-b-2 border-purple-500/20">
                <svg
                  viewBox="0 0 100 60"
                  className="w-full h-full overflow-visible absolute inset-0"
                  preserveAspectRatio="none"
                >
                  <defs>
                    <linearGradient
                      id="lineGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#20DC7E"
                        stopOpacity="0.4"
                      />

                      <stop
                        offset="100%"
                        stopColor="#20DC7E"
                        stopOpacity="0"
                      />
                    </linearGradient>
                  </defs>

                  <line
                    x1="0"
                    y1="5"
                    x2="100"
                    y2="5"
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth="0.5"
                    strokeDasharray="2 2"
                  />

                  <line
                    x1="0"
                    y1="30"
                    x2="100"
                    y2="30"
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth="0.5"
                    strokeDasharray="2 2"
                  />

                  {progress.length > 1 && (
                    <polygon
                      points={areaPoints}
                      fill="url(#lineGrad)"
                    />
                  )}

                  <polyline
                    points={chartPoints}
                    fill="none"
                    stroke="#20DC7E"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="drop-shadow-[0_0_8px_rgba(32,220,126,0.8)]"
                  />
                </svg>

                {progress.map((p, i) => {
                  const leftPos =
                    5 + (i / maxItems) * 90;

                  const topPos =
                    ((55 - p.nilai / 2) / 60) * 100;

                  return (
                    <div
                      key={i}
                      className="absolute w-4 h-4 -ml-2 -mt-2 rounded-full cursor-pointer group flex items-center justify-center"
                      style={{
                        left: `${leftPos}%`,
                        top: `${topPos}%`,
                      }}
                    >
                      <div className="h-2.5 w-2.5 cursor-pointer rounded-full border-2 border-emerald-400 bg-[#2b1f4d] transition-all group-hover:scale-150" />

                      <div className="pointer-events-none absolute bottom-6 z-20 rounded border border-[#ffc94a]/40 bg-[#1b1238] px-2 py-1 text-[10px] font-black text-[#ffc94a] opacity-0 shadow-lg transition-all group-hover:opacity-100">
                        Nilai: {p.nilai}
                      </div>

                      <div className="absolute top-[100px] text-[10px] font-bold text-white/60 whitespace-nowrap">
                        M{p.id_modul}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* EDIT PROFILE MODAL */}
      {showEditModal && profile.idMahasiswa !== null && (
        <EditProfileModal
          mahasiswaId={profile.idMahasiswa}
          initialName={profile.namaMahasiswa}
          initialDesc={profile.deskripsi}
          initialAvatar={profile.avatarUrl}
          onClose={() => setShowEditModal(false)}
          onSuccess={refetch}
        />
      )}

      {/* ALL BADGES MODAL */}
      <AllBadgesModal
        isOpen={showAllBadges}
        onClose={() => setShowAllBadges(false)}
        badges={userBadges}
      />
    </div>
  );
}