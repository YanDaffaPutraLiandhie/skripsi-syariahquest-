"use client";

import { useState, useEffect, Suspense, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  Loader2,
  ScrollText,
  Clock,
  Zap,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Swords,
  Trophy,
} from "lucide-react";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useGameAudio } from "@/hooks/useGameAudio";
import { GameHUD } from "@/components/visual-novel";
import { getPlayerLevel } from "@/lib/game/playerLevel";
import { formatDeadline, isPastDeadline } from "@/lib/deadline";

type QuizDB = {
  id_quis: number;
  nama_kuis: string;
  deadline: string | null;
};

type RiwayatDB = {
  id_quis: number;
  nilai: number | null;
};

function DaftarKuisContent() {
  const { profile, isLoading: isProfileLoading } = useCurrentUser();
  const audio = useGameAudio({ bgmSrc: "/sounds/bgm-arena.mp3" });

  const [daftarKuis, setDaftarKuis] = useState<QuizDB[]>([]);
  const [riwayat, setRiwayat] = useState<RiwayatDB[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const searchParams = useSearchParams();
  const searchQuery = searchParams.get("q")?.toLowerCase() || "";

  useEffect(() => {
    if (isProfileLoading) return;

    let cancelled = false;

    async function fetchKuis() {
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from("quis")
          .select("id_quis, nama_kuis, deadline")
          .order("id_quis", { ascending: true });

        if (cancelled) return;

        if (data && !error) {
          setDaftarKuis(data as QuizDB[]);
        } else {
          console.error("Gagal menarik data kuis:", error);
        }

        // Riwayat ujian mahasiswa → status misi (selesai / belum).
        if (profile?.idMahasiswa) {
          const { data: history } = await supabase
            .from("riwayat_ujian")
            .select("id_quis, nilai")
            .eq("id_mahasiswa", profile.idMahasiswa);
          if (!cancelled) setRiwayat((history ?? []) as RiwayatDB[]);
        }
      } catch (err) {
        console.error("Error tidak terduga:", err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    fetchKuis();
    return () => {
      cancelled = true;
    };
  }, [profile?.idMahasiswa, isProfileLoading]);

  const filteredKuis = daftarKuis.filter((kuis) => {
    const namaKuis = kuis.nama_kuis ? kuis.nama_kuis.toLowerCase() : "";
    return namaKuis.includes(searchQuery);
  });

  const riwayatMap = useMemo(() => {
    const map = new Map<number, number | null>();
    for (const row of riwayat) map.set(row.id_quis, row.nilai);
    return map;
  }, [riwayat]);

  const completedCount = daftarKuis.filter((k) => riwayatMap.has(k.id_quis)).length;
  const levelInfo = getPlayerLevel(profile?.totalXp ?? 0);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* ============ HEADER: papan evaluasi ============ */}
      <div className="relative overflow-hidden rounded-3xl border border-purple-500/30 bg-gradient-to-br from-[#2a1d52] via-[#221641] to-[#1b1238] p-5 shadow-[0_10px_30px_rgba(10,5,25,0.5)] sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#ffc94a]/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-16 bottom-0 h-64 w-64 rounded-full bg-purple-600/20 blur-3xl" />

        <div className="relative z-10">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffc94a]/40 bg-[#ffc94a]/15 px-3.5 py-1 text-xs font-black text-[#ffc94a]">
            <ScrollText className="h-3.5 w-3.5" />
            Lembar Evaluasi
          </span>

          <h1 className="mt-2.5 text-2xl font-black tracking-tight text-white sm:text-3xl">
            Kuis Ujian
          </h1>

          <p className="mt-1.5 max-w-2xl text-xs font-medium leading-relaxed text-purple-200/80 sm:text-sm">
            {searchQuery
              ? `Menampilkan hasil untuk pencarian: "${searchQuery}"`
              : "Taklukkan setiap lembar evaluasi untuk menguji pemahamanmu. Setiap jawaban benar memberimu XP."}
          </p>

          <div className="mt-5">
            <GameHUD
              totalXp={profile?.totalXp ?? 0}
              koin={profile?.totalPoin ?? 0}
              chapterLabel={`Level ${levelInfo.level}`}
              missionLabel={
                daftarKuis.length > 0
                  ? `${completedCount}/${daftarKuis.length} evaluasi dituntaskan`
                  : "Belum ada evaluasi dari dosen"
              }
              progress={{ current: completedCount, total: Math.max(1, daftarKuis.length) }}
              audio={audio}
            />
          </div>
        </div>
      </div>

      {/* ============ AKSI CEPAT ============ */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-black text-white">
          <Swords className="h-5 w-5 text-[#ffc94a]" />
          Daftar Lembar Ujian
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/game/map"
            className="flex items-center gap-1.5 rounded-xl border border-purple-400/40 bg-[#2b1f4d] px-3 py-2 text-[11px] font-black text-purple-100 transition hover:bg-[#382a63]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#ffc94a]" />
            Peta Kota
          </Link>
          <Link
            href="/mahasiswa/leaderboard"
            className="flex items-center gap-1.5 rounded-xl border border-purple-400/40 bg-[#2b1f4d] px-3 py-2 text-[11px] font-black text-purple-100 transition hover:bg-[#382a63]"
          >
            <Trophy className="h-3.5 w-3.5 text-[#ffc94a]" />
            Peringkat
          </Link>
        </div>
      </div>

      {/* ============ GRID KARTU KUIS ============ */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center gap-3 py-20">
          <Loader2 className="h-10 w-10 animate-spin text-[#ffc94a]" />
          <p className="text-sm font-bold text-purple-200">Membuka lembar ujian...</p>
        </div>
      ) : filteredKuis.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-purple-500/30 bg-[#181133]/60 p-12 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-500/15 text-[#ffc94a]">
            <ScrollText className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-black text-white">Belum Ada Lembar Ujian</h3>
          <p className="mt-1 text-xs text-purple-200/70">
            {searchQuery
              ? "Coba kata kunci lain."
              : "Belum ada kuis yang ditambahkan oleh dosen."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredKuis.map((kuis, index) => {
            const late = isPastDeadline(kuis.deadline);
            const isDone = riwayatMap.has(kuis.id_quis);
            const bestScore = riwayatMap.get(kuis.id_quis) ?? null;

            return (
              <div
                key={kuis.id_quis}
                className={`group relative flex flex-col overflow-hidden rounded-3xl border bg-gradient-to-b from-[#1f153a] via-[#1b1238] to-[#160f2d] shadow-[0_10px_25px_rgba(8,4,18,0.45)] transition-all duration-300 hover:-translate-y-1 ${
                  isDone
                    ? "border-emerald-500/40 hover:border-emerald-400/70"
                    : "border-purple-500/30 hover:border-[#ffc94a]/60 hover:shadow-[0_0_28px_rgba(255,201,74,0.18)]"
                }`}
              >
                {/* Banner ilustrasi */}
                <div className="relative flex h-32 items-center justify-center overflow-hidden bg-gradient-to-br from-[#3a2769] via-[#2a1d52] to-[#1b1238]">
                  <div className="pointer-events-none absolute inset-0 opacity-30">
                    <div className="absolute -left-6 -top-6 h-24 w-24 rounded-full border-2 border-[#ffc94a]/40" />
                    <div className="absolute right-4 top-6 h-16 w-16 rounded-full border-2 border-dashed border-purple-400/50" />
                    <div className="absolute bottom-0 left-1/3 h-20 w-20 rotate-45 rounded-2xl border border-[#ffc94a]/30" />
                  </div>
                  <span className="relative text-4xl drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
                    {isDone ? "🏅" : "📜"}
                  </span>

                  <div className="absolute left-3 top-3 rounded-lg border border-[#ffc94a]/40 bg-black/60 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-[#ffc94a] backdrop-blur-md">
                    Evaluasi {String(index + 1).padStart(2, "0")}
                  </div>

                  {isDone && (
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-3 py-1 text-[11px] font-black text-white shadow-sm backdrop-blur-md">
                      <CheckCircle2 className="h-3 w-3" />
                      Selesai
                    </span>
                  )}
                </div>

                {/* Isi kartu */}
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="line-clamp-2 text-base font-black leading-snug text-white transition-colors group-hover:text-[#ffc94a]">
                    {kuis.nama_kuis || `Evaluasi Pemahaman #${kuis.id_quis}`}
                  </h3>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] font-bold">
                    <span className="inline-flex items-center gap-1 rounded-lg border border-[#ffc94a]/40 bg-[#ffc94a]/15 px-2.5 py-1 text-[#ffc94a]">
                      <Zap className="h-3 w-3 fill-[#ffc94a]" />
                      +10 XP / jawaban benar
                    </span>

                    {isDone ? (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-emerald-300">
                        <Trophy className="h-3 w-3" />
                        Nilai {bestScore ?? 0}%
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 py-1 text-purple-200">
                        <Sparkles className="h-3 w-3" />
                        Sekali kesempatan
                      </span>
                    )}
                  </div>

                  {/* Deadline */}
                  {kuis.deadline && (
                    <div
                      className={`mt-3 flex items-center gap-1.5 text-[11px] font-semibold ${
                        late ? "text-rose-400" : "text-sky-300"
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Tenggat: {formatDeadline(kuis.deadline)}
                        {late && " (lewat)"}
                      </span>
                    </div>
                  )}

                  {late && !isDone && (
                    <p className="mt-1.5 flex items-start gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[10px] font-semibold leading-snug text-amber-300">
                      <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                      Tenggat sudah lewat, tetapi kamu masih bisa mengerjakan sekali.
                    </p>
                  )}

                  {/* Tombol aksi */}
                  <div className="mt-auto pt-4">
                    {isDone ? (
                      <div className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 py-2.5 text-xs font-black text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Sudah Dikerjakan
                      </div>
                    ) : (
                      <Link
                        href={`/mahasiswa/kuis/${kuis.id_quis}`}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] py-2.5 text-xs font-black text-[#251a3d] shadow-[0_4px_18px_rgba(255,201,74,0.35)] transition hover:brightness-110 active:scale-[0.98]"
                      >
                        Mulai Ujian
                        <ArrowRight className="h-3.5 w-3.5 stroke-[3]" />
                      </Link>
                    )}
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

function KuisLoadingFallback() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20">
      <Loader2 className="h-10 w-10 animate-spin text-[#ffc94a]" />
      <p className="text-sm font-bold text-purple-200">Memuat Halaman Kuis...</p>
    </div>
  );
}

export default function DaftarKuisPage() {
  return (
    <Suspense fallback={<KuisLoadingFallback />}>
      <DaftarKuisContent />
    </Suspense>
  );
}
