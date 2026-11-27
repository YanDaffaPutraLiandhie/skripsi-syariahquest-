"use client";

import { Suspense, useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BookOpen,
  Star,
  Zap,
  Target,
  Clock,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Search,
  Lock,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useGameAudio } from "@/hooks/useGameAudio";
import { getModuleAccess, getAdaptiveFeedback, type AdaptiveProgress } from "@/lib/adaptiveLearning";
import { formatDeadline, isPastDeadline } from "@/lib/deadline";
import { getStatusBatch, type ModulBadgeInfo } from "@/lib/remedial";
import { GameHUD } from "@/components/visual-novel";
import { getModulXpReward } from "@/lib/game/playerLevel";
import { getModuleArc } from "@/lib/game/moduleStoryScript";

type ModulDB = {
  id_modul: number;
  nama_modul: string;
  id_level: number;
  thumbnail_url: string;
  parameter_nilai: number;
  status: boolean;
  deadline: string | null;
};

type ProgressDB = AdaptiveProgress;

function ModulPembelajaranContent() {
  const [filter, setFilter] = useState("all");
  const [daftarModul, setDaftarModul] = useState<ModulDB[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [progress, setProgress] = useState<ProgressDB[]>([]);
  const [statusBadges, setStatusBadges] = useState<Record<number, ModulBadgeInfo>>({});
  const { profile, isLoading: isProfileLoading } = useCurrentUser();
  const audio = useGameAudio({ bgmSrc: "/sounds/bgm-arena.mp3" });
  const [loadError, setLoadError] = useState<string | null>(null);

  const searchParams = useSearchParams();
  const searchQuery = searchParams.get("q")?.toLowerCase().trim() || "";

  // =========================================================
  // AMBIL DATA MODUL
  // =========================================================
  useEffect(() => {
    // Tunggu profil siap supaya modul & progres diambil sekali saja
    // (sebelumnya terjadi dua kali fetch dan kartu sempat berubah-ubah).
    if (isProfileLoading) return;

    let mounted = true;

    async function fetchModul() {
      try {
        const { data, error } = await supabase
          .from("modul")
          .select("id_modul, nama_modul, id_level, thumbnail_url, parameter_nilai, status, deadline")
          .eq("status", true)
          .order("id_modul", { ascending: true });

        if (error) {
          console.error("Gagal menarik data modul:", error);
          if (mounted) setLoadError("Modul belum bisa dimuat. Muat ulang halaman untuk mencoba lagi.");
          return;
        }
        if (mounted) setLoadError(null);

        if (!mounted) return;
        setDaftarModul(data ?? []);

        if (profile?.idMahasiswa) {
          const [progressRes, badgesRes] = await Promise.all([
            supabase
              .from("progress_modul")
              .select("id_modul, nilai, selesai")
              .eq("id_mahasiswa", profile.idMahasiswa),
            getStatusBatch(
              profile.idMahasiswa,
              (data ?? []).map((m) => ({ id_modul: m.id_modul, parameter_nilai: m.parameter_nilai })),
            ).catch(() => ({} as Record<number, ModulBadgeInfo>)),
          ]);
          if (mounted) {
            setProgress((progressRes.data ?? []) as ProgressDB[]);
            setStatusBadges(badgesRes);
          }
        }
      } catch (error) {
        console.error("Terjadi kesalahan saat mengambil modul:", error);
        if (mounted) setLoadError("Modul belum bisa dimuat. Muat ulang halaman untuk mencoba lagi.");
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    fetchModul();

    return () => {
      mounted = false;
    };
  }, [profile?.idMahasiswa, isProfileLoading]);

  // =========================================================
  // TINGKAT KESULITAN
  // =========================================================
  const getDifficulty = (level: number) => {
    switch (Number(level)) {
      case 1:
        return {
          key: "1",
          label: "Dasar",
          name: "Mudah",
          stars: 1,
          badgeColor: "bg-emerald-500",
          xp: getModulXpReward(1),
        };
      case 2:
        return {
          key: "2",
          label: "Menengah",
          name: "Sedang",
          stars: 2,
          badgeColor: "bg-amber-500",
          xp: getModulXpReward(2),
        };
      case 3:
        return {
          key: "3",
          label: "Lanjut",
          name: "Sulit",
          stars: 3,
          badgeColor: "bg-rose-500",
          xp: getModulXpReward(3),
        };
      default:
        return {
          key: "0",
          label: "Umum",
          name: "Umum",
          stars: 1,
          badgeColor: "bg-purple-500",
          xp: getModulXpReward(null),
        };
    }
  };

  // =========================================================
  // STATISTIK PEMBELAJARAN
  // =========================================================
  const stats = useMemo(() => {
    const totalModul = daftarModul.length;
    const completedCount = Object.values(statusBadges).filter((b) => b.status === "lulus").length;
    const remedialCount = Object.values(statusBadges).filter((b) => b.status === "gagal").length;
    const totalXp = daftarModul
      .filter((m) => statusBadges[m.id_modul]?.status === "lulus")
      .reduce((acc, m) => acc + getDifficulty(m.id_level).xp, 0);

    const completionRate = totalModul > 0 ? Math.round((completedCount / totalModul) * 100) : 0;

    return {
      totalModul,
      completedCount,
      remedialCount,
      totalXp,
      completionRate,
    };
  }, [daftarModul, statusBadges]);

  // =========================================================
  // FILTER MODUL
  // =========================================================
  const filteredModul = daftarModul.filter((modul) => {
    const diff = getDifficulty(modul.id_level);
    const matchCategory = filter === "all" || diff.key === filter;
    const matchSearch = modul.nama_modul.toLowerCase().includes(searchQuery);
    return matchCategory && matchSearch;
  });

  // =========================================================
  // LOADING
  // =========================================================
  if (isLoading) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 text-center">
        <div className="relative">
          <div className="h-14 w-14 animate-spin rounded-full border-4 border-purple-500/25 border-t-[#ffc94a]" />
          <Sparkles className="absolute inset-0 m-auto h-5 w-5 animate-pulse text-[#ffc94a]" />
        </div>
        <p className="text-sm font-bold text-purple-200">Memuat Modul Pembelajaran... ⏳</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* =====================================================
          HEADER BANNER MODUL PEMBELAJARAN
      ===================================================== */}
      <div className="relative overflow-hidden rounded-[28px] border border-purple-500/30 bg-gradient-to-br from-[#2a1d52] via-[#221641] to-[#1b1238] p-5 text-white shadow-[0_10px_30px_rgba(10,5,25,0.5)] sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#ffc94a]/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-16 bottom-0 h-64 w-64 rounded-full bg-purple-600/20 blur-3xl" />

        <div className="relative z-10">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffc94a]/40 bg-[#ffc94a]/15 px-3.5 py-1 text-xs font-black text-[#ffc94a] backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" />
              Papan Misi
            </span>

            {stats.completedCount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-black text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {stats.completedCount} dari {stats.totalModul} Tuntas
              </span>
            )}
            {stats.remedialCount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/15 px-3 py-1 text-xs font-black text-amber-300">
                <AlertCircle className="h-3.5 w-3.5" />
                {stats.remedialCount} Perlu Remedial
              </span>
            )}
          </div>

          <h1 className="text-2xl font-black leading-snug tracking-wide text-white sm:text-3xl">
            Modul Pembelajaran
          </h1>

          <p className="mt-1.5 max-w-2xl text-xs font-medium leading-relaxed text-purple-200/80 sm:text-sm">
            {searchQuery
              ? `Menampilkan hasil pencarian untuk "${searchQuery}"`
              : "Pilih bab, kuasai materinya, lalu taklukkan kuis untuk mengumpulkan XP dan membuka wilayah berikutnya."}
          </p>

          <div className="mt-5">
            <GameHUD
              totalXp={profile?.totalXp ?? 0}
              koin={profile?.totalPoin ?? 0}
              chapterLabel="Progres Kurikulum"
              missionLabel={`${stats.completedCount}/${stats.totalModul} misi tuntas`}
              progress={{ current: stats.completedCount, total: Math.max(1, stats.totalModul) }}
              audio={audio}
            />
          </div>
        </div>
      </div>

      {/* =====================================================
          FILTER & KATEGORI TINGKAT
      ===================================================== */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-black text-white">Daftar Materi Modul</h2>
          <p className="text-xs font-medium text-purple-200/70">
            Pilih modul sesuai urutan atau tingkat materi yang diinginkan
          </p>
        </div>

        {/* Filter Tingkat */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-purple-500/20 pb-2">
          {[
            { key: "all", label: "Semua Tingkat" },
            { key: "1", label: "Mudah", stars: 1 },
            { key: "2", label: "Sedang", stars: 2 },
            { key: "3", label: "Sulit", stars: 3 },
          ].map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              aria-pressed={filter === f.key}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition-all ${
                filter === f.key
                  ? "bg-gradient-to-r from-[#5740a0] to-[#7858ca] text-white shadow-[0_4px_16px_rgba(120,88,202,0.4)]"
                  : "text-purple-200/80 hover:bg-purple-500/10 hover:text-white"
              }`}
            >
              {f.stars && (
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: f.stars }).map((_, i) => (
                    <Star
                      key={i}
                      className="h-3 w-3 fill-[#ffc94a] text-[#ffc94a]"
                    />
                  ))}
                </div>
              )}
              <span>{f.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* =====================================================
          GRID MODUL PEMBELAJARAN
      ===================================================== */}
      {loadError ? (
        <div className="rounded-3xl border border-rose-500/40 bg-[#1f1030] p-10 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-300">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-black text-white">Gagal Memuat Modul</h3>
          <p className="mt-1 text-xs text-purple-200/70">{loadError}</p>
        </div>
      ) : filteredModul.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-purple-500/30 bg-[#181133]/60 p-12 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-500/15 text-[#ffc94a]">
            <Search className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-black text-white">Modul Tidak Ditemukan</h3>
          <p className="mt-1 text-xs text-purple-200/70">
            Coba cari dengan kata kunci lain atau pilih filter tingkat yang berbeda.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredModul.map((modul) => {
            const diffInfo = getDifficulty(modul.id_level);
            const access = getModuleAccess(modul, daftarModul, progress);
            const late = isPastDeadline(modul.deadline);
            const statusInfo = statusBadges[modul.id_modul];
            const isCompleted = statusInfo?.status === "lulus";
            const isFailed = statusInfo?.status === "gagal";
            const arc = getModuleArc(modul.id_modul);
            const isLocked = !access.isUnlocked;

            return (
              <div
                key={modul.id_modul}
                className={`group relative flex flex-col overflow-hidden rounded-2xl border transition-colors md:flex-row ${
                  isLocked
                    ? "border-purple-900/40 bg-[#181133]/40"
                    : isCompleted
                      ? "border-emerald-500/25 bg-[#181133]/55 hover:border-emerald-400/50"
                      : isFailed
                        ? "border-amber-500/25 bg-[#181133]/55 hover:border-amber-400/50"
                        : "border-purple-500/25 bg-[#181133]/55 hover:border-[#ffc94a]/50"
                }`}
              >
                {/* =================================================
                    THUMBNAIL MODUL
                ================================================= */}
                <div className="relative h-40 w-full shrink-0 overflow-hidden bg-[#150f2a] md:h-auto md:w-44">
                  {modul.thumbnail_url ? (
                    <img
                      src={modul.thumbnail_url}
                      alt={modul.nama_modul}
                      className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                        isLocked ? "opacity-40 saturate-50" : ""
                      }`}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#3a2769] to-[#1b1238]">
                      <BookOpen className="h-10 w-10 text-[#ffc94a]/40" />
                    </div>
                  )}

                  {/* Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#160f2d] via-[#160f2d]/30 to-transparent" />

                  {/* Badge Bab */}
                  <div className="absolute left-3 top-3 rounded-lg border border-[#ffc94a]/40 bg-black/60 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-[#ffc94a] backdrop-blur-md">
                    Bab {String(modul.id_modul).padStart(2, "0")}
                  </div>

                  {/* Badge Bintang Tingkat (Bottom-Left) */}
                  <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-xl border border-white/20 bg-black/60 px-3 py-1 text-xs font-black text-white shadow-sm backdrop-blur-md">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: diffInfo.stars }).map((_, i) => (
                        <Star key={i} className="h-3 w-3 fill-[#ffc94a] text-[#ffc94a]" />
                      ))}
                    </div>
                    <span>{diffInfo.name}</span>
                  </div>

                  {/* Status Badge (Top-Right) */}
                  <div className="absolute right-3 top-3">
                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-3 py-1 text-[11px] font-black text-white shadow-sm backdrop-blur-md">
                        <CheckCircle2 className="h-3 w-3" />
                        Tuntas ({statusInfo.best}%)
                      </span>
                    ) : isFailed ? (
                      <span className="inline-flex animate-pulse items-center gap-1 rounded-full bg-amber-500/95 px-3 py-1 text-[11px] font-black text-white shadow-sm backdrop-blur-md">
                        <AlertCircle className="h-3 w-3" />
                        Perlu Remedial
                      </span>
                    ) : isLocked ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-800/90 px-3 py-1 text-[11px] font-black text-purple-300 shadow-sm backdrop-blur-md">
                        <Lock className="h-3 w-3" />
                        Terkunci
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* =================================================
                    ISI KARTU MODUL
                ================================================= */}
                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  {/* Judul Modul */}
                  <h3 className="text-lg font-black leading-snug text-white transition-colors group-hover:text-[#ffc94a]">
                    {modul.nama_modul}
                  </h3>
                  <p className="mt-1 line-clamp-1 text-[11px] italic text-purple-300/70">
                    {arc.missionSubtitle}
                  </p>

                  {/* Indikator Poin & Batas Kelulusan */}
                  <div className="mb-4 mt-3 flex flex-wrap items-center gap-2 text-xs font-bold">
                    <span className="inline-flex items-center gap-1 rounded-lg border border-[#ffc94a]/40 bg-[#ffc94a]/15 px-2.5 py-1 text-[#ffc94a]">
                      <Zap className="h-3.5 w-3.5 fill-[#ffc94a]" />
                      +{diffInfo.xp} XP
                    </span>

                    <span className="inline-flex items-center gap-1 rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 py-1 text-purple-200">
                      <Target className="h-3.5 w-3.5" />
                      Lulus ≥ {modul.parameter_nilai ?? 80}%
                    </span>
                  </div>

                  {/* Info Batas Waktu */}
                  {modul.deadline && (
                    <div
                      className={`mb-4 flex items-center gap-1.5 text-xs font-semibold ${
                        late ? "text-rose-400" : "text-sky-300"
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Batas: {formatDeadline(modul.deadline)}
                        {late && " (lewat)"}
                      </span>
                    </div>
                  )}

                  {/* Tombol Aksi */}
                  <div className="mt-auto pt-2">
                    {access.isUnlocked ? (
                      <Link
                        href={`/mahasiswa/modul/${modul.id_modul}`}
                        className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-black transition-all active:scale-[0.98] ${
                          isFailed
                            ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-amber-900/40 hover:brightness-110"
                            : isCompleted
                              ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                              : "bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] text-[#251a3d] shadow-[0_4px_18px_rgba(255,201,74,0.35)] hover:brightness-110"
                        }`}
                      >
                        <span>
                          {isFailed
                            ? "Pelajari Remedial"
                            : isCompleted
                              ? "Lihat Materi (Tuntas)"
                              : "Buka Modul"}
                        </span>
                        <ArrowRight className="h-4 w-4 stroke-[3]" />
                      </Link>
                    ) : (
                      <div
                        className="rounded-xl border border-purple-900/60 bg-[#150f2a] px-4 py-3 text-center text-xs font-bold text-purple-400"
                        title={access.reason}
                      >
                        🔒 Terkunci · Selesaikan bab sebelumnya
                      </div>
                    )}

                    <p className="mt-2 text-center text-[11px] font-medium text-purple-300/60">
                      {access.isUnlocked
                        ? getAdaptiveFeedback(access.masteryScore)
                        : access.reason}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ModulPembelajaran() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[400px] items-center justify-center">
          <div className="rounded-2xl border border-purple-500/30 bg-[#181133]/80 px-8 py-6">
            <p className="font-bold text-purple-200">Memuat Modul... ⏳</p>
          </div>
        </div>
      }
    >
      <ModulPembelajaranContent />
    </Suspense>
  );
}