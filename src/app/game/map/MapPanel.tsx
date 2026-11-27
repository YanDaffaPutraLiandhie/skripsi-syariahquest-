"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  BookOpen,
  Clock,
  Lock,
  MapPin,
  MessageSquareQuote,
  ScrollText,
  Trophy,
  Zap,
} from "lucide-react";
import type { PinStatus } from "@/components/visual-novel";

/** Satu titik lokasi yang sudah diresolusi statusnya, siap ditampilkan. */
export type MapPanelLocation = {
  id: string;
  name: string;
  district: string;
  desc: string;
  href: string;
  buildingImg: string;
  status: PinStatus;
  accessLabel: string;
  isUnlocked: boolean;
  isDone: boolean;
  nilai: number | null;
  rewardXp: number;
  duration: string;
};

type Props = {
  /** Ringkasan panduan cerita: bab berikutnya yang harus dibuka. */
  story: {
    chapterTitle: string;
    summary: string;
    locationName: string;
    /** true bila cerita masih berjalan (belum tamat). */
    hasNextModule: boolean;
  };
  /** false saat daftar modul masih dimuat / belum ada modul aktif. */
  hasActiveModules: boolean;
  isLoading: boolean;
  mentor: { avatar?: string; name?: string } | null;
  locations: MapPanelLocation[];
  selectedId: string;
  onSelect: (id: string) => void;
  onOpenBriefing: () => void;
  onPrimaryAction: () => void;
  statusStyles: Record<PinStatus, { label: string; className: string; icon: LucideIcon }>;
};

/**
 * Panel yang menempel di dalam bingkai peta: panduan cerita, pintasan lokasi,
 * dan detail lokasi terpilih. Semua informasi inti halaman ada di sini supaya
 * peta tidak dikelilingi blok-blok besar — terutama di layar ponsel.
 */
export default function MapPanel({
  story,
  hasActiveModules,
  isLoading,
  mentor,
  locations,
  selectedId,
  onSelect,
  onOpenBriefing,
  onPrimaryAction,
  statusStyles,
}: Props) {
  const selectedLoc = locations.find((loc) => loc.id === selectedId) ?? locations[0];
  const selectedStatus = selectedLoc ? statusStyles[selectedLoc.status] : null;
  const SelectedStatusIcon = selectedStatus?.icon;

  return (
    <div className="divide-y divide-purple-500/20">
      {/* --- Panduan cerita: modul mana yang harus dibuka berikutnya --- */}
      {hasActiveModules && !isLoading ? (
        <div className="relative overflow-hidden px-2.5 py-2 sm:px-3.5 sm:py-2.5">
          <div className="pointer-events-none absolute -right-10 -top-14 h-32 w-32 rounded-full bg-[#ffc94a]/10 blur-2xl" />

          <div className="relative flex items-center gap-2 sm:gap-3">
            <span className="relative shrink-0">
              <img
                src={mentor?.avatar || "/game/npc-2.png"}
                alt={mentor?.name ?? "Mentor"}
                className="h-9 w-9 rounded-lg border-2 border-[#ffc94a]/70 bg-[#2b1f4d] object-cover object-top sm:h-11 sm:w-11"
              />
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full border border-[#ffc94a] bg-[#1b1238] px-1 text-[6px] font-black uppercase tracking-wider text-[#ffc94a] sm:text-[7px]">
                Kisah
              </span>
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="flex shrink-0 items-center gap-1 text-[8px] font-black uppercase tracking-widest text-[#ffc94a] sm:text-[9px]">
                  <MessageSquareQuote className="h-3 w-3" />
                  Panduan Cerita
                </span>
                <span className="truncate rounded-full border border-purple-400/30 bg-[#7858ca]/30 px-1.5 py-0.5 text-[8px] font-bold text-[#d8c7ff] sm:text-[9px]">
                  {story.chapterTitle}
                </span>
              </div>

              <p className="mt-0.5 line-clamp-2 text-[10px] font-medium leading-snug text-purple-100/90 sm:text-[11px]">
                {story.summary}
              </p>

              <span className="mt-0.5 flex items-center gap-1 text-[9px] font-bold text-purple-300/80 sm:text-[10px]">
                <MapPin className="h-2.5 w-2.5 shrink-0 text-[#ffc94a]" />
                <span className="truncate">Tujuan: {story.locationName}</span>
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenBriefing}
              aria-label="Mainkan cerita"
              title="Mainkan cerita"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-purple-400/40 bg-[#150f2c]/90 text-[#ffc94a] transition hover:border-[#ffc94a]/60 hover:bg-[#1c1438] sm:h-9 sm:w-9"
            >
              <ScrollText className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onPrimaryAction}
            className="group relative mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#ffc94a] via-[#fbd36e] to-[#ffc94a] px-3 py-2 text-[11px] font-black text-[#251a3d] shadow-[0_0_18px_rgba(255,201,74,0.3)] transition hover:brightness-110 active:scale-[0.99] sm:text-xs"
          >
            <Zap className="h-3.5 w-3.5 shrink-0 fill-current" />
            <span className="truncate">
              {story.hasNextModule ? `Lanjut ke ${story.locationName}` : "Buka Arena"}
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 stroke-[3] transition group-hover:translate-x-0.5" />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2 px-2.5 py-2 text-[10px] font-bold text-purple-300/80 sm:px-3.5 sm:text-[11px]">
          <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#ffc94a]" />
          {isLoading
            ? "Menyiapkan peta petualangan..."
            : "Belum ada modul aktif dari dosen. Panduan cerita muncul di sini begitu modul dibuka."}
        </div>
      )}

      {/* --- Pintasan lokasi: semua titik peta tetap terjangkau di ponsel --- */}
      <div className="flex gap-1.5 overflow-x-auto px-2.5 py-2 no-scrollbar sm:px-3.5">
        {locations.map((loc) => {
          const isActivePin = loc.id === selectedLoc?.id;
          const StatusIcon = statusStyles[loc.status].icon;
          return (
            <button
              key={loc.id}
              type="button"
              onClick={() => onSelect(loc.id)}
              aria-pressed={isActivePin}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2 py-1 text-[10px] font-black transition ${
                isActivePin
                  ? "border-[#ffc94a] bg-[#ffc94a]/15 text-white shadow-[0_0_12px_rgba(255,201,74,0.25)]"
                  : "border-purple-500/25 bg-[#181133]/85 text-purple-200/80 hover:border-purple-400/50 hover:text-white"
              }`}
            >
              <StatusIcon
                className={`h-3 w-3 ${
                  loc.status === "locked"
                    ? "text-purple-400/60"
                    : loc.status === "completed"
                      ? "text-emerald-300"
                      : "text-[#ffc94a]"
                }`}
              />
              <span className="max-w-[8.5rem] truncate">{loc.name}</span>
            </button>
          );
        })}
      </div>

      {/* --- Detail lokasi terpilih (ringkas) --- */}
      {selectedLoc && selectedStatus && SelectedStatusIcon && (
        <div className="relative flex items-center gap-2 px-2.5 py-2 sm:gap-2.5 sm:px-3.5">
          <img
            src={selectedLoc.buildingImg}
            alt={selectedLoc.name}
            className={`h-10 w-10 shrink-0 rounded-lg border-2 border-[#ffc94a]/40 bg-[#2b1f4d] object-contain p-0.5 sm:h-11 sm:w-11 ${
              selectedLoc.isUnlocked ? "" : "opacity-50 saturate-50"
            }`}
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <h2 className="truncate text-[11px] font-black text-white sm:text-sm">
                {selectedLoc.name}
              </h2>
              <span
                className={`flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-[8px] font-bold sm:text-[9px] ${selectedStatus.className}`}
              >
                <SelectedStatusIcon className="h-2.5 w-2.5" />
                <span className="max-w-[7.5rem] truncate">{selectedLoc.accessLabel}</span>
              </span>
            </div>

            <p className="mt-0.5 line-clamp-1 text-[10px] leading-snug text-purple-200/85 sm:line-clamp-2 sm:text-[11px]">
              {selectedLoc.desc}
            </p>

            <div className="mt-1 flex items-center gap-1 overflow-x-auto text-[9px] font-bold text-purple-200/80 no-scrollbar sm:flex-wrap sm:overflow-visible sm:text-[10px]">
              <span className="hidden max-w-[9rem] truncate rounded-full border border-purple-900/50 bg-[#160f2d] px-1.5 py-0.5 sm:flex">
                {selectedLoc.district}
              </span>
              <span className="flex shrink-0 items-center gap-1 rounded-full border border-purple-900/50 bg-[#160f2d] px-1.5 py-0.5">
                <Clock className="h-2.5 w-2.5 text-[#ffc94a]" />
                {selectedLoc.duration}
              </span>
              {selectedLoc.isUnlocked && selectedLoc.rewardXp > 0 && (
                <span className="flex shrink-0 items-center gap-1 rounded-full border border-purple-900/50 bg-[#160f2d] px-1.5 py-0.5 font-black text-[#ffc94a]">
                  <Zap className="h-2.5 w-2.5 fill-[#ffc94a]" />
                  +{selectedLoc.rewardXp} XP
                </span>
              )}
              {selectedLoc.nilai !== null && (
                <span className="flex shrink-0 items-center gap-1 rounded-full border border-purple-900/50 bg-[#160f2d] px-1.5 py-0.5">
                  <Trophy className="h-2.5 w-2.5 text-emerald-300" />
                  {Math.round(Number(selectedLoc.nilai))}%
                </span>
              )}
            </div>
          </div>

          {selectedLoc.isUnlocked ? (
            <Link
              href={selectedLoc.href}
              aria-label={`Masuk ke ${selectedLoc.name}`}
              title={selectedLoc.isDone ? "Tinjau misi" : `Masuk ke ${selectedLoc.name}`}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#5740a0] to-[#7858ca] text-[#ffc94a] shadow-[0_4px_14px_rgba(120,88,202,0.4)] transition hover:brightness-110"
            >
              <ArrowRight className="h-4 w-4 stroke-[3]" />
            </Link>
          ) : (
            <span
              aria-label="Lokasi terkunci"
              title="Tuntaskan modul sebelumnya untuk membuka area ini"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-purple-900/60 bg-[#160f2d] text-purple-400"
            >
              <Lock className="h-4 w-4" />
            </span>
          )}
        </div>
      )}
    </div>
  );
}
