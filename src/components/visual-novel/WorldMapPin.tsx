"use client";

import React from "react";
import Link from "next/link";
import { Lock, MapPin, CheckCircle2, Sparkles, Zap, ArrowRight } from "lucide-react";

export type PinStatus = "available" | "active" | "locked" | "completed";

type Props = {
  label: string;
  sublabel?: string;
  x: number; // percentage 0 - 100
  y: number; // percentage 0 - 100
  href?: string;
  status?: PinStatus;
  rewardXp?: number;
  isSelected?: boolean;
  onClick?: () => void;
  onMouseEnter?: () => void;
  className?: string;
  /** Avatar karakter yang menunggu di lokasi tujuan (mis. Ahmad). */
  waitingAvatarSrc?: string;
  /** Label gelembung, mis. "Ahmad menunggumu di sini". */
  waitingLabel?: string;
};

export default function WorldMapPin({
  label,
  sublabel,
  x,
  y,
  href,
  status = "available",
  rewardXp,
  isSelected = false,
  onClick,
  onMouseEnter,
  className = "",
  waitingAvatarSrc,
  waitingLabel,
}: Props) {
  const isLocked = status === "locked";
  const isCompleted = status === "completed";
  // Pin aktif (modul berikutnya) diberi aksen emas supaya menonjol di peta,
  // terutama di ponsel yang labelnya disembunyikan.
  const isNextMission = status === "active" && !isSelected;

  const innerContent = (
    <>
      {/* Karakter yang menunggu di lokasi tujuan berikutnya — muncul di atas
          pin modul aktif (baik terpilih maupun tidak) agar pemain tahu ke mana
          harus pergi. */}
      {status === "active" && waitingAvatarSrc && (
        <div className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-0.5 flex -translate-x-1/2 flex-col items-center sm:mb-1">
          <div className="relative animate-bounce [animation-duration:2s]">
            <img
              src={waitingAvatarSrc}
              alt=""
              aria-hidden="true"
              className="h-8 w-8 rounded-full border-2 border-[#ffc94a] bg-[#eee8ff] object-contain shadow-[0_0_16px_rgba(255,201,74,0.65)] sm:h-10 sm:w-10 [@media(max-height:540px)]:!h-7 [@media(max-height:540px)]:!w-7"
            />
            <span className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-white bg-[#ffc94a] text-[8px] font-black text-[#251a3d] shadow sm:h-4 sm:w-4 sm:text-[9px] [@media(max-height:540px)]:!h-3 [@media(max-height:540px)]:!w-3 [@media(max-height:540px)]:!text-[7px]">
              !
            </span>
          </div>
          {waitingLabel && (
            <span className="mt-0.5 max-w-[6rem] truncate rounded-full border border-[#ffc94a]/70 bg-[#1b1238]/95 px-1.5 py-0.5 text-[7px] font-black leading-tight text-[#ffc94a] shadow-md sm:mt-1 sm:max-w-[8rem] sm:px-2 sm:text-[8px] [@media(max-height:540px)]:hidden">
              {waitingLabel}
            </span>
          )}
        </div>
      )}

      {/* Pin Badge Circle */}
      <div
        className={`relative flex h-7 w-7 items-center justify-center rounded-full border-2 shadow-xl backdrop-blur-md transition-all duration-300 sm:h-9 sm:w-9 lg:h-11 lg:w-11 [@media(max-height:540px)]:!h-7 [@media(max-height:540px)]:!w-7 ${
          isLocked
            ? "bg-[#1f173a]/90 border-purple-900/60 text-purple-400/40 shadow-purple-950/40"
            : isCompleted
            ? "bg-gradient-to-br from-emerald-500 to-teal-700 border-emerald-300 text-white shadow-[0_0_20px_rgba(16,185,129,0.7)] ring-2 ring-emerald-400/40"
            : isSelected
            ? "bg-gradient-to-br from-[#7858ca] via-[#6345b5] to-[#442c8d] border-[#ffc94a] text-white shadow-[0_0_25px_rgba(255,201,74,0.75)] ring-2 ring-[#ffc94a]/60 sm:ring-4 scale-105"
            : isNextMission
            ? "bg-gradient-to-br from-[#3a2a6b] to-[#241748] border-[#ffc94a] text-[#ffc94a] shadow-[0_0_18px_rgba(255,201,74,0.5)] ring-2 ring-[#ffc94a]/35 group-hover:scale-105"
            : "bg-gradient-to-br from-[#3a2a6b] to-[#241748] border-[#7858ca] text-[#ffc94a] shadow-[0_4px_16px_rgba(87,64,160,0.4)] group-hover:border-[#ffc94a] group-hover:text-[#ffc94a]"
        }`}
      >
        {/* Ripple radar hanya di lingkaran pin, bukan menutupi label. */}
        {!isLocked && (
          <span
            className={`absolute inset-0 rounded-full animate-ping opacity-30 pointer-events-none ${
              isSelected || isNextMission ? "bg-[#ffc94a]" : "bg-[#7858ca]"
            }`}
          />
        )}
        {isLocked ? (
          <Lock className="h-3 w-3 text-purple-300/50 sm:h-3.5 sm:w-3.5 lg:h-4 lg:w-4 [@media(max-height:540px)]:!h-3 [@media(max-height:540px)]:!w-3" />
        ) : isCompleted ? (
          <CheckCircle2 className="h-3.5 w-3.5 stroke-[2.5] text-white sm:h-4 sm:w-4 lg:h-5 lg:w-5 [@media(max-height:540px)]:!h-3.5 [@media(max-height:540px)]:!w-3.5" />
        ) : isSelected ? (
          <Sparkles className="h-3.5 w-3.5 animate-pulse text-[#ffc94a] sm:h-4 sm:w-4 lg:h-5 lg:w-5 [@media(max-height:540px)]:!h-3.5 [@media(max-height:540px)]:!w-3.5" />
        ) : (
          <MapPin className="h-3.5 w-3.5 fill-current sm:h-4 sm:w-4 lg:h-5 lg:w-5 [@media(max-height:540px)]:!h-3.5 [@media(max-height:540px)]:!w-3.5" />
        )}

        {/* Small XP badge pill on top right */}
        {rewardXp && !isLocked && (
          <div className="pointer-events-none absolute -right-1.5 -top-1.5 flex items-center gap-0.5 rounded-full border border-white bg-[#ffc94a] px-1 py-0 text-[7px] font-black text-[#251a3d] shadow-sm sm:px-1.5 sm:py-0.5 sm:text-[8px] [@media(max-height:540px)]:!px-1 [@media(max-height:540px)]:!py-0 [@media(max-height:540px)]:!text-[7px]">
            <Zap className="h-2 w-2 fill-[#251a3d] sm:h-2.5 sm:w-2.5 [@media(max-height:540px)]:!h-2 [@media(max-height:540px)]:!w-2" />
            <span>+{rewardXp}</span>
          </div>
        )}
      </div>

      {/* Label peta: di ponsel/tablet hanya pin yang sedang dipilih yang diberi
          nama agar tidak saling menimpa; semua nama muncul sejak xl. Daftar
          pintasan di bawah peta tetap menyebut semua lokasi. */}
      <div
        className={`mt-1 whitespace-nowrap rounded-lg border px-1.5 py-0.5 text-center shadow-xl backdrop-blur-md transition-all xl:mt-1.5 xl:rounded-xl xl:px-2.5 xl:py-1 [@media(max-height:540px)]:mt-0.5 [@media(max-height:540px)]:px-1.5 [@media(max-height:540px)]:py-0.5 ${
          isSelected ? "block" : "hidden xl:block"
        } ${
          isLocked
            ? "bg-[#140e28]/90 border-purple-900/50 text-purple-300/50"
            : isSelected
            ? "bg-gradient-to-r from-[#2a1d4f]/95 to-[#1c1339]/95 border-[#ffc94a] text-white shadow-[0_0_20px_rgba(255,201,74,0.35)] ring-1 ring-[#ffc94a]/30 xl:ring-2"
            : "bg-[#181133]/95 border-purple-500/35 text-purple-100 hover:bg-[#241748] group-hover:border-[#ffc94a]/60 group-hover:shadow-lg"
        }`}
      >
        <p className="flex items-center justify-center gap-1 text-[8px] font-black leading-tight tracking-tight sm:text-[9px] xl:text-[11px] [@media(max-height:540px)]:!text-[8px]">
          <span className="max-w-[5rem] truncate xl:max-w-[7.5rem]">{label}</span>
          {!isLocked && (
            <ArrowRight className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#ffc94a] opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
          )}
        </p>

        {sublabel && (
          <p
            className={`hidden md:block [@media(max-height:540px)]:!hidden text-[8px] xl:text-[9px] font-bold tracking-wide mt-0.5 ${
              isLocked
                ? "text-purple-400/50"
                : isSelected
                ? "text-[#ffc94a]"
                : "text-purple-300/80"
            }`}
          >
            {sublabel}
          </p>
        )}
      </div>

      {/* Penanda kecil di ponsel/tablet pengganti label: pin tujuan cerita
          diberi nama singkat (avatar karakter sudah menjadi penanda utama). */}
      {isNextMission && !waitingAvatarSrc && (
        <span className="mt-1 max-w-[5.5rem] truncate rounded-full border border-[#ffc94a]/70 bg-[#1b1238]/95 px-1.5 py-0.5 text-[7px] font-black uppercase tracking-wider text-[#ffc94a] shadow-md xl:hidden">
          Berikutnya
        </span>
      )}
    </>
  );

  const containerClasses = `absolute -translate-x-1/2 -translate-y-1/2 z-20 group cursor-pointer flex min-h-11 min-w-11 flex-col items-center justify-center transition-all duration-300 ${
    isLocked ? "cursor-not-allowed opacity-75" : "hover:scale-110 active:scale-95"
  } ${isSelected ? "scale-110 z-30" : ""} ${className}`;

  if (href && !isLocked) {
    return (
      <Link
        href={href}
        style={{ left: `${x}%`, top: `${y}%` }}
        onMouseEnter={onMouseEnter}
        onClick={onClick}
        aria-label={`Menuju ${label}`}
        className={containerClasses}
      >
        {innerContent}
      </Link>
    );
  }

  return (
    <button
      type="button"
      disabled={isLocked}
      style={{ left: `${x}%`, top: `${y}%` }}
      onMouseEnter={onMouseEnter}
      onClick={onClick}
      aria-label={`Lokasi ${label} - ${status}`}
      className={containerClasses}
    >
      {innerContent}
    </button>
  );
}

