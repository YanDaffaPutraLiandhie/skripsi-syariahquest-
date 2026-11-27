"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  CheckCircle2,
  Lock,
  ArrowRight,
  BookOpen,
  Compass,
  Zap,
  Trophy,
} from "lucide-react";
import { getModulXpReward } from "@/lib/game/playerLevel";

export type MissionNode = {
  id_modul: number;
  nama_modul: string;
  deskripsi?: string;
  id_level?: number;
  status: "selesai" | "aktif" | "terkunci";
  nilai?: number | null;
  parameter_nilai?: number | null;
};

type Props = {
  missions: MissionNode[];
  onSelectMission?: (mission: MissionNode) => void;
};

/** Posisi tetap 3 slot pulau pada ilustrasi peta fantasi. */
const SLOT_POSITIONS = [
  "left-[15%] sm:left-[22%] top-[30%] sm:top-[28%]",
  "left-[50%] top-[42%] sm:top-[40%]",
  "left-[85%] sm:left-[80%] top-[34%] sm:top-[32%]",
];

export default function MissionMap({ missions, onSelectMission }: Props) {
  const router = useRouter();

  // Fallback jika belum ada data modul dari DB
  const defaultMissions: MissionNode[] = [
    {
      id_modul: 1,
      nama_modul: "Prinsip Dasar",
      deskripsi: "Pahami landasan fiqih muamalah dan pilar keadilan ekonomi Islam.",
      id_level: 1,
      status: "aktif",
      parameter_nilai: 80,
    },
    {
      id_modul: 2,
      nama_modul: "Akad dalam Transaksi",
      deskripsi: "Pelajari rukun, syarat, dan jenis akad yang sah menurut syariat.",
      id_level: 1,
      status: "terkunci",
      parameter_nilai: 80,
    },
    {
      id_modul: 3,
      nama_modul: "Larangan Transaksi",
      deskripsi: "Kenali riba, gharar, dan tadlis agar transaksi terbebas dari kerusakan.",
      id_level: 2,
      status: "terkunci",
      parameter_nilai: 80,
    },
  ];

  const sourceList = missions.length > 0 ? missions : defaultMissions;
  // Peta pulau hanya punya 3 slot; ambil misi paling relevan.
  const firstActiveIndex = sourceList.findIndex((m) => m.status === "aktif");
  const focusIndex = firstActiveIndex === -1 ? 0 : firstActiveIndex;
  const start = Math.max(0, Math.min(focusIndex, Math.max(0, sourceList.length - 3)));
  const displayList = sourceList.slice(start, start + 3);

  const activeMissionIndex = displayList.findIndex((m) => m.status === "aktif");
  const [selectedIdx, setSelectedIdx] = useState<number>(
    activeMissionIndex !== -1 ? activeMissionIndex : 0,
  );

  const currentMission = displayList[selectedIdx] || displayList[0];
  const doneCount = sourceList.filter((m) => m.status === "selesai").length;

  const handleNodeClick = (idx: number) => {
    setSelectedIdx(idx);
    if (onSelectMission && displayList[idx]) {
      onSelectMission(displayList[idx]);
    }
  };

  const handleEnterGame = () => {
    if (!currentMission || currentMission.status === "terkunci") return;
    router.push(`/mahasiswa/modul/${currentMission.id_modul}`);
  };

  const statusLabel: Record<MissionNode["status"], string> = {
    selesai: "Selesai",
    aktif: "Sedang Dikerjakan",
    terkunci: "Terkunci",
  };

  return (
    <div className="flex w-full flex-col gap-4">
      {/* 1. HEADER PETA MISI */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-purple-400/40 bg-gradient-to-br from-[#6351d4] to-[#39268d] shadow-[0_0_15px_rgba(99,81,212,0.4)]">
            <Sparkles className="h-5 w-5 text-amber-300" />
          </div>
          <div>
            <h2 className="flex items-center gap-2 text-xl font-black tracking-tight text-white sm:text-2xl">
              Peta Misi
            </h2>
            <p className="text-xs font-medium text-purple-200/70 sm:text-sm">
              Selesaikan misi untuk membuka wilayah baru!
            </p>
          </div>
        </div>
        <span className="rounded-full border border-purple-500/30 bg-[#181133]/80 px-3 py-1 text-[11px] font-black text-[#ffc94a] shadow-sm">
          {doneCount} / {sourceList.length} misi tuntas
        </span>
      </div>

      {/* 2. AREA CANVAS PETA FANTASY DENGAN FLOATING ISLANDS */}
      <div className="relative aspect-[16/9] max-h-[580px] min-h-[420px] w-full select-none overflow-hidden rounded-3xl border-2 border-purple-900/30 bg-[#0f0c24] shadow-2xl">
        {/* Background Image: Pulau Melayang Anime RPG */}
        <img
          src="/images/map/fantasy_map.jpg"
          alt="Peta Misi Syariah Quest"
          className="h-full w-full object-cover object-center brightness-[0.95] contrast-[1.05]"
        />

        {/* Ambient overlay vignette */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0e0b24]/80 via-transparent to-black/20" />

        {/* SVG Curve Connectors (Jalur titik mutiara bercahaya) */}
        <svg
          className="pointer-events-none absolute inset-0 z-10 h-full w-full"
          viewBox="0 0 1000 560"
          preserveAspectRatio="none"
        >
          <path
            d="M 330 250 C 420 300, 480 270, 560 250"
            fill="none"
            stroke="rgba(253, 230, 138, 0.4)"
            strokeWidth="5"
            strokeDasharray="4 8"
          />
          <path
            d="M 640 250 C 720 240, 780 260, 850 250"
            fill="none"
            stroke="rgba(253, 230, 138, 0.4)"
            strokeWidth="5"
            strokeDasharray="4 8"
          />
          <circle cx="380" cy="265" r="7" fill="#ffffff" filter="drop-shadow(0 0 6px #f59e0b)" />
          <circle cx="430" cy="275" r="7" fill="#ffffff" filter="drop-shadow(0 0 6px #f59e0b)" />
          <circle cx="490" cy="268" r="7" fill="#ffffff" filter="drop-shadow(0 0 6px #f59e0b)" />
          <circle cx="700" cy="245" r="7" fill="#ffffff" filter="drop-shadow(0 0 6px #f59e0b)" />
          <circle cx="750" cy="252" r="7" fill="#ffffff" filter="drop-shadow(0 0 6px #f59e0b)" />
          <circle cx="800" cy="250" r="7" fill="#ffffff" filter="drop-shadow(0 0 6px #f59e0b)" />
        </svg>

        {/* NODE MISI — status ditentukan oleh progres nyata */}
        {displayList.map((mission, idx) => {
          const isSelected = selectedIdx === idx;
          const isDone = mission.status === "selesai";
          const isLocked = mission.status === "terkunci";
          const isActive = mission.status === "aktif";
          const rewardXp = getModulXpReward(mission.id_level);

          return (
            <div
              key={mission.id_modul}
              onClick={() => handleNodeClick(idx)}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  handleNodeClick(idx);
                }
              }}
              aria-label={`Misi ${idx + 1}: ${mission.nama_modul} — ${statusLabel[mission.status]}`}
              className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-all duration-300 ${SLOT_POSITIONS[idx]} ${
                isSelected ? "z-30 scale-110" : "z-20 hover:scale-105"
              }`}
            >
              {/* Bendera misi aktif */}
              {isActive && (
                <div className="absolute -top-10 left-1/2 flex -translate-x-1/2 animate-bounce flex-col items-center">
                  <div className="flex items-center gap-1 rounded-lg border border-amber-300/80 bg-[#5d4db8] px-2.5 py-1 text-[10px] font-black text-amber-200 shadow-[0_0_12px_rgba(93,77,184,0.8)]">
                    <Sparkles className="h-3 w-3 text-amber-300" />
                    <span>MISI AKTIF</span>
                  </div>
                  <div className="h-0 w-0 border-l-[5px] border-r-[5px] border-t-[6px] border-l-transparent border-r-transparent border-t-[#5d4db8]" />
                </div>
              )}

              {/* Medali status */}
              {isDone && (
                <div className="relative mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-white bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.7)] transition-transform group-hover:scale-110 sm:h-14 sm:w-14">
                  <CheckCircle2 className="h-7 w-7 stroke-[3] text-white sm:h-8 sm:w-8" />
                </div>
              )}

              {isActive && (
                <div className="relative flex h-20 w-20 animate-pulse items-center justify-center rounded-full border-4 border-amber-300 bg-amber-400/20 shadow-[0_0_40px_rgba(251,191,36,0.9)] ring-8 ring-amber-300/30 sm:h-24 sm:w-24">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-white/80 bg-gradient-to-br from-indigo-600 via-purple-700 to-amber-500 shadow-inner sm:h-16 sm:w-16">
                    <Compass className="h-8 w-8 animate-spin-slow text-amber-200 sm:h-9 sm:w-9" />
                  </div>
                </div>
              )}

              {isLocked && (
                <div className="relative mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-slate-500 bg-[#181a38] shadow-xl transition-transform sm:h-14 sm:w-14">
                  <Lock className="h-6 w-6 text-slate-300" />
                </div>
              )}

              {/* Label Card */}
              <div
                className={`mt-2.5 min-w-[140px] rounded-xl border px-3 py-1.5 text-center shadow-lg backdrop-blur-sm sm:min-w-[160px] ${
                  isActive
                    ? "border-2 border-amber-400/80 bg-[#14112e]/95 shadow-[0_0_20px_rgba(251,191,36,0.3)]"
                    : isDone
                      ? "border-purple-500/40 bg-[#14112e]/90"
                      : "border-slate-700 bg-[#14112e]/90"
                }`}
              >
                <p
                  className={`truncate text-xs font-bold sm:text-sm ${
                    isLocked ? "text-slate-300" : "text-white"
                  }`}
                >
                  {idx + 1}. {mission.nama_modul}
                </p>
                <p
                  className={`text-[10px] font-black ${
                    isDone
                      ? "text-emerald-400"
                      : isActive
                        ? "text-amber-300"
                        : "text-slate-400"
                  }`}
                >
                  {isDone && mission.nilai != null
                    ? `( Selesai · ${Math.round(Number(mission.nilai))}% )`
                    : `( ${statusLabel[mission.status]} )`}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. BOTTOM CARD: MISI SAAT INI */}
      <div className="relative flex w-full flex-col items-center justify-between gap-4 rounded-2xl border border-purple-500/40 bg-gradient-to-r from-[#1b173e] via-[#211c4c] to-[#1b173e] p-4 shadow-2xl sm:rounded-3xl sm:p-5 md:flex-row">
        <div className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-purple-600/30 blur-2xl" />

        <div className="relative flex w-full items-center gap-4 md:w-auto">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-purple-400/50 bg-gradient-to-br from-[#5341b5] to-[#2f2275] shadow-[0_0_15px_rgba(99,81,212,0.4)]">
            <BookOpen className="h-7 w-7 text-amber-300" />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-purple-300">
                Misi Saat Ini
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                  currentMission.status === "selesai"
                    ? "border-emerald-500/30 bg-emerald-500/20 text-emerald-300"
                    : currentMission.status === "aktif"
                      ? "border-amber-500/30 bg-amber-500/20 text-amber-300"
                      : "border-slate-600 bg-slate-700/40 text-slate-400"
                }`}
              >
                {currentMission.status === "selesai"
                  ? "Selesai"
                  : currentMission.status === "aktif"
                    ? "Bisa Dikerjakan"
                    : "Terkunci"}
              </span>
              <span className="flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-black text-amber-300">
                <Zap className="h-3 w-3 fill-amber-300" />+{getModulXpReward(currentMission.id_level)} XP
              </span>
              {currentMission.nilai != null && (
                <span className="flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-black text-emerald-300">
                  <Trophy className="h-3 w-3" />
                  {Math.round(Number(currentMission.nilai))}%
                </span>
              )}
            </div>

            <h3 className="mt-0.5 truncate text-lg font-black tracking-tight text-white sm:text-xl">
              {currentMission.nama_modul}
            </h3>
            <p className="mt-0.5 line-clamp-1 text-xs text-purple-200/70 sm:text-sm">
              {currentMission.deskripsi ||
                "Bantu pelanggan memilih akad yang sesuai dengan prinsip syariah."}
            </p>
          </div>
        </div>

        {/* Tombol masuk ke game */}
        <div className="flex w-full items-center justify-end md:w-auto">
          {currentMission.status === "terkunci" ? (
            <div className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-600 bg-[#14112e] px-6 py-3.5 text-sm font-black text-slate-400 md:w-auto">
              <Lock className="h-4 w-4" />
              <span>Selesaikan misi sebelumnya</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleEnterGame}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-purple-400/40 bg-gradient-to-r from-[#6351d4] via-[#5b4cb8] to-[#4c3fa3] px-6 py-3.5 text-sm font-black tracking-wide text-white shadow-[0_4px_20px_rgba(99,81,212,0.5)] transition-all hover:scale-[1.03] hover:from-[#725fe8] hover:to-[#5d4ec7] active:scale-95 md:w-auto"
            >
              <span>{currentMission.status === "selesai" ? "Tinjau Misi" : "Masuk ke Game"}</span>
              <ArrowRight className="h-4 w-4 stroke-[2.5]" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
