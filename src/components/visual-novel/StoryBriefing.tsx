"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Sparkles, SkipForward, MapPin, Swords } from "lucide-react";

import CharacterSprite from "./CharacterSprite";
import VnDialogCard from "./VnDialogCard";
import type { StoryBridge } from "@/lib/game/mapStoryBridge";
import {
  getExpressionPortraitSrc,
  getExpressionSrc,
  type CharacterId,
} from "@/lib/game/characterRegistry";
import { getModuleArc } from "@/lib/game/moduleStoryScript";

type Props = {
  open: boolean;
  bridge: StoryBridge;
  /** Nama mentor yang dipilih pemain (menggantikan placeholder {{mentorName}}). */
  mentorName: string;
  mentorCharacterId?: CharacterId;
  playerName?: string;
  /** Lanjut ke modul tujuan. */
  onStartMission?: () => void;
  /** Tutup briefing tanpa pindah halaman. */
  onClose: () => void;
  /** Tombol alternatif saat cerita sudah tamat (Arena/Hall of Fame). */
  onOpenArena?: () => void;
  /** Efek suara saat berpindah baris dialog. */
  playSfx?: (name: "roll_dice" | "win" | "correct") => void;
};

const TYPE_SPEED = 22;

/** Briefing cerita di Peta Kota: percakapan berurutan antar bab. */
export default function StoryBriefing({
  open,
  bridge,
  mentorName,
  mentorCharacterId = "teacher_male",
  playerName = "Konsultan",
  onStartMission,
  onClose,
  onOpenArena,
  playSfx,
}: Props) {
  const [beatIndex, setBeatIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [isPortalReady, setIsPortalReady] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setIsPortalReady(true);
  }, []);

  useEffect(() => {
    if (!open || !isPortalReady) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open, isPortalReady]);

  const beats = bridge.beats?.length
    ? bridge.beats
    : [{ kind: "mentor" as const, text: bridge.dialogue }];

  const beat = beats[Math.min(beatIndex, beats.length - 1)];
  const isLast = beatIndex >= beats.length - 1;

  const fillTokens = useCallback(
    (text: string) =>
      text
        .replace(/\{\{mentorName\}\}/g, mentorName || "Ustadz Rayhan")
        .replace(/\{\{playerName\}\}/g, playerName || "Konsultan"),
    [mentorName, playerName],
  );

  const fullText = useMemo(() => fillTokens(beat.text), [beat.text, fillTokens]);

  // Reset saat briefing baru dibuka.
  useEffect(() => {
    if (!open) return;
    setBeatIndex(0);
  }, [open, bridge.fromModul, bridge.toModul]);

  // Efek mesin tik per baris dialog.
  useEffect(() => {
    if (!open) return;
    setTyped("");
    if (timerRef.current) clearInterval(timerRef.current);
    if (!fullText) return;

    let i = 0;
    timerRef.current = setInterval(() => {
      i += 1;
      setTyped(fullText.slice(0, i));
      if (i >= fullText.length && timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }, TYPE_SPEED);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [fullText, open, beatIndex]);

  const isTyping = typed.length < fullText.length;

  const advance = useCallback(() => {
    if (isTyping) {
      // Klik pertama: tampilkan seluruh baris sekaligus.
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = null;
      setTyped(fullText);
      return;
    }
    if (!isLast) {
      playSfx?.("roll_dice");
      setBeatIndex((prev) => Math.min(prev + 1, beats.length - 1));
      return;
    }
    playSfx?.("win");
    if (bridge.toModul && onStartMission) {
      onStartMission();
      return;
    }
    onClose();
  }, [isTyping, fullText, isLast, beats.length, bridge.toModul, onStartMission, onClose, playSfx]);

  // Keyboard: Enter/Space lanjut, Esc tutup.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        advance();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [advance, onClose, open]);

  if (!open || !isPortalReady) return null;

  const targetArc = bridge.toModul ? getModuleArc(bridge.toModul) : null;
  const sceneBackground = targetArc?.background ?? "/game/scene-3.jpg";
  const clientId = targetArc?.clientCharacterId ?? "student_male";
  const clientName = targetArc?.clientName ?? "Klien";

  const speaker =
    beat.kind === "mentor"
      ? mentorName || "Ustadz Rayhan"
      : beat.kind === "client"
        ? beat.speaker ?? clientName
        : "— Narasi —";

  const speakerPortrait =
    beat.kind === "mentor"
      ? getExpressionPortraitSrc(mentorCharacterId, beat.expression ?? "normal")
      : beat.kind === "client"
        ? getExpressionPortraitSrc(clientId, beat.expression ?? "normal")
        : undefined;

  const isNarration = beat.kind === "narration";
  const clientSpotlight =
    beat.kind === "client" ? "active" : beat.kind === "mentor" ? "dim" : "neutral";
  const mentorSpotlight =
    beat.kind === "mentor" ? "active" : beat.kind === "client" ? "dim" : "neutral";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={bridge.title}
      className="fixed inset-0 z-[10050] flex h-[100dvh] min-h-0 flex-col justify-end overflow-hidden bg-[#0b0618]/80 backdrop-blur-sm"
    >
      {/* Latar scene tujuan, bukan sekadar warna datar. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage: `url('${sceneBackground}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0618] via-[#0b0618]/85 to-[#0b0618]/40"
      />

      {/* Tombol lewati */}
      <div className="relative z-30 flex shrink-0 items-start justify-between gap-2 px-3 pt-[calc(0.625rem_+_env(safe-area-inset-top))] pb-2.5 lg:px-5 lg:pb-4 [@media(max-height:540px)]:px-3 [@media(max-height:540px)]:py-1.5">
        <span className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl border border-[#ffc94a]/40 bg-[#1b1238]/90 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-[#ffc94a] backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{bridge.title}</span>
        </span>
        <button
          type="button"
          onClick={onClose}
          className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-purple-400/40 bg-[#1b1238]/90 px-3 py-1.5 text-[11px] font-black text-purple-200 backdrop-blur-md transition hover:bg-purple-800/60 hover:text-white"
        >
          <SkipForward className="h-3.5 w-3.5" />
          Lewati
        </button>
      </div>

      {/* Panggung karakter independen — setengah badan, tidak terdorong kotak dialog */}
      <div className="vn-character-stage vn-module-character-stage pointer-events-none absolute inset-x-0 top-14 bottom-[22dvh] z-10 mx-auto w-full max-w-6xl overflow-hidden sm:top-16 sm:bottom-[24dvh] [@media(max-height:540px)]:top-10 [@media(max-height:540px)]:bottom-[20dvh]">
        <CharacterSprite
          src={getExpressionSrc(clientId, beat.kind === "client" ? beat.expression ?? "normal" : "normal")}
          alt={clientName}
          position="left"
          framing="half"
          spotlight={clientSpotlight}
          expression={beat.kind === "client" ? beat.expression ?? "normal" : "normal"}
          portraitSrc={getExpressionPortraitSrc(clientId, beat.kind === "client" ? beat.expression ?? "normal" : "normal")}
          name={clientName}
        />
        <CharacterSprite
          src={getExpressionSrc(mentorCharacterId, beat.kind === "mentor" ? beat.expression ?? "normal" : "normal")}
          alt={mentorName}
          position="right"
          framing="half"
          spotlight={mentorSpotlight}
          expression={beat.kind === "mentor" ? beat.expression ?? "normal" : "normal"}
          portraitSrc={getExpressionPortraitSrc(mentorCharacterId, beat.kind === "mentor" ? beat.expression ?? "normal" : "normal")}
          name={mentorName}
        />
      </div>

      {/* Kotak dialog */}
      <div className="relative z-20 mt-auto shrink-0 w-full">
      <VnDialogCard
        speaker={speaker}
        speakerPortrait={speakerPortrait}
        stepCount={beats.length}
        activeStep={beatIndex}
        hintText="Enter / Spasi untuk lanjut · Esc untuk menutup"
        footerLeft={
          <span className="flex min-w-0 items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
            <MapPin className="h-3 w-3 shrink-0 text-[#ffc94a]" />
            <span className="line-clamp-2 break-words">
              Tujuan: {bridge.locationName}
              {targetArc ? ` · ${bridge.chapterTitle}` : ""}
            </span>
          </span>
        }
        footerRight={
          <>
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-xl border border-purple-500/30 px-3 py-2 text-[11px] font-bold text-purple-300 transition hover:text-white"
            >
              Nanti saja
            </button>

            {isLast && !bridge.toModul && onOpenArena ? (
              <button
                type="button"
                onClick={onOpenArena}
                className="group flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-4 py-2 text-xs font-black text-[#251a3d] shadow-lg transition hover:brightness-110 active:scale-95"
              >
                <Swords className="h-4 w-4" />
                Buka Arena
                <ArrowRight className="h-4 w-4 stroke-[3] transition group-hover:translate-x-0.5" />
              </button>
            ) : isLast && bridge.toModul && onStartMission ? (
              <button
                type="button"
                onClick={onStartMission}
                className="group flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-4 py-2 text-xs font-black text-[#251a3d] shadow-[0_0_24px_rgba(255,201,74,0.4)] transition hover:brightness-110 active:scale-95"
              >
                Pergi ke {bridge.locationName}
                <ArrowRight className="h-4 w-4 stroke-[3] transition group-hover:translate-x-0.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={advance}
                className="group flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#5740a0] to-[#7858ca] px-4 py-2 text-xs font-black text-white shadow-lg transition hover:brightness-110 active:scale-95"
              >
                {isTyping ? "Tampilkan" : "Lanjut"}
                <ArrowRight className="h-4 w-4 text-[#ffc94a] stroke-[3] transition group-hover:translate-x-0.5" />
              </button>
            )}
          </>
        }
      >
        <p
          aria-live="polite"
          className={`min-h-[4.5rem] text-sm leading-relaxed sm:min-h-[4rem] sm:text-base [@media(max-height:540px)]:min-h-0 [@media(max-height:540px)]:text-sm [@media(max-height:540px)]:leading-snug ${
            isNarration ? "italic text-purple-200/90" : "font-semibold text-white"
          }`}
        >
          {typed}
          {isTyping && <span className="ml-0.5 inline-block h-4 w-[2px] animate-pulse bg-[#ffc94a] align-middle" />}
        </p>
      </VnDialogCard>
      </div>
    </div>,
    document.body,
  );
}
