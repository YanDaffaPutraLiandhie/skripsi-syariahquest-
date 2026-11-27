"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Sparkles, SkipForward, MapPin, Swords } from "lucide-react";

import CharacterSprite from "./CharacterSprite";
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
  mentorCharacterId = "teacher_female",
  playerName = "Konsultan",
  onStartMission,
  onClose,
  onOpenArena,
  playSfx,
}: Props) {
  const [beatIndex, setBeatIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const beats = bridge.beats?.length
    ? bridge.beats
    : [{ kind: "mentor" as const, text: bridge.dialogue }];

  const beat = beats[Math.min(beatIndex, beats.length - 1)];
  const isLast = beatIndex >= beats.length - 1;

  const fillTokens = useCallback(
    (text: string) =>
      text
        .replace(/\{\{mentorName\}\}/g, mentorName || "Aisyah")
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

  if (!open) return null;

  const targetArc = bridge.toModul ? getModuleArc(bridge.toModul) : null;
  const sceneBackground = targetArc?.background ?? "/game/scene-3.jpg";
  const clientId = targetArc?.clientCharacterId ?? "student_male";
  const clientName = targetArc?.clientName ?? "Klien";

  const speaker =
    beat.kind === "mentor"
      ? mentorName || "Aisyah"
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
  const mentorDim = beat.kind === "client" ? "opacity-25 saturate-[0.5] brightness-[0.6]" : "opacity-100";
  const clientDim = beat.kind === "mentor" || isNarration ? "opacity-25 saturate-[0.5] brightness-[0.6]" : "opacity-100";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={bridge.title}
      className="fixed inset-0 z-[10050] flex flex-col justify-end bg-[#0b0618]/80 backdrop-blur-sm"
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
      <div className="absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-3 p-3 sm:p-5">
        <span className="flex items-center gap-2 rounded-2xl border border-[#ffc94a]/40 bg-[#1b1238]/90 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-[#ffc94a] backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5" />
          {bridge.title}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1.5 rounded-xl border border-purple-400/40 bg-[#1b1238]/90 px-3 py-1.5 text-[11px] font-black text-purple-200 backdrop-blur-md transition hover:bg-purple-800/60 hover:text-white"
        >
          <SkipForward className="h-3.5 w-3.5" />
          Lewati
        </button>
      </div>

      {/* Panggung karakter */}
      <div className="pointer-events-none relative z-10 mx-auto h-[50vh] min-h-[260px] w-full max-w-5xl sm:h-[58vh]">
        <CharacterSprite
          src={getExpressionSrc(clientId, beat.kind === "client" ? beat.expression ?? "normal" : "normal")}
          alt={clientName}
          position="left"
          expression={beat.kind === "client" ? beat.expression ?? "normal" : "normal"}
          portraitSrc={getExpressionPortraitSrc(clientId, beat.kind === "client" ? beat.expression ?? "normal" : "normal")}
          name={clientName}
          className={clientDim}
        />
        <CharacterSprite
          src={getExpressionSrc(mentorCharacterId, beat.kind === "mentor" ? beat.expression ?? "normal" : "normal")}
          alt={mentorName}
          position="right"
          expression={beat.kind === "mentor" ? beat.expression ?? "normal" : "normal"}
          portraitSrc={getExpressionPortraitSrc(mentorCharacterId, beat.kind === "mentor" ? beat.expression ?? "normal" : "normal")}
          name={mentorName}
          className={mentorDim}
        />
      </div>

      {/* Kotak dialog */}
      <div className="relative z-20 mx-auto w-full max-w-4xl px-3 pb-4 sm:px-5 sm:pb-6">
        <div className="overflow-hidden rounded-3xl border-2 border-purple-500/50 bg-[#0d0820]/95 shadow-[0_16px_48px_rgba(10,5,25,0.7)] backdrop-blur-xl">
          {/* Bar pembicara */}
          <div className="flex items-center gap-2 border-b border-[#ffc94a]/40 bg-gradient-to-r from-[#5740a0] via-[#6a49b8] to-[#7858ca] px-3 py-2 sm:px-4">
            <div className="flex min-w-0 items-center gap-2">
              {speakerPortrait ? (
                <img
                  src={speakerPortrait}
                  alt=""
                  aria-hidden="true"
                  className="h-7 w-7 shrink-0 rounded-lg border border-[#ffc94a]/60 bg-[#eee8ff] object-contain sm:h-8 sm:w-8"
                />
              ) : (
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#ffc94a]" />
              )}
              <span className="truncate text-xs font-black tracking-wide text-white sm:text-sm">
                {speaker}
              </span>
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-1.5">
              {beats.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === beatIndex
                      ? "w-5 bg-[#ffc94a]"
                      : idx < beatIndex
                        ? "w-1.5 bg-[#ffc94a]/60"
                        : "w-1.5 bg-white/25"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Teks dialog */}
          <div className="px-3 pt-3 sm:px-5 sm:pt-4">
            <p
              aria-live="polite"
              className={`min-h-[4.5rem] text-sm leading-relaxed sm:min-h-[4rem] sm:text-base ${
                isNarration ? "italic text-purple-200/90" : "font-semibold text-white"
              }`}
            >
              {typed}
              {isTyping && <span className="ml-0.5 inline-block h-4 w-[2px] animate-pulse bg-[#ffc94a] align-middle" />}
            </p>
          </div>

          {/* Aksi */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-3 pt-2 sm:px-5 sm:pb-4">
            <span className="flex min-w-0 items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
              <MapPin className="h-3 w-3 shrink-0 text-[#ffc94a]" />
              <span className="truncate">
                Tujuan: {bridge.locationName}
                {targetArc ? ` · ${bridge.chapterTitle}` : ""}
              </span>
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-purple-500/30 px-3 py-2 text-[11px] font-bold text-purple-300 transition hover:text-white"
              >
                Nanti saja
              </button>

              {isLast && !bridge.toModul && onOpenArena ? (
                <button
                  type="button"
                  onClick={onOpenArena}
                  className="group flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-4 py-2 text-xs font-black text-[#251a3d] shadow-lg transition hover:brightness-110 active:scale-95"
                >
                  <Swords className="h-4 w-4" />
                  Buka Arena
                  <ArrowRight className="h-4 w-4 stroke-[3] transition group-hover:translate-x-0.5" />
                </button>
              ) : isLast && bridge.toModul && onStartMission ? (
                <button
                  type="button"
                  onClick={onStartMission}
                  className="group flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-4 py-2 text-xs font-black text-[#251a3d] shadow-[0_0_24px_rgba(255,201,74,0.4)] transition hover:brightness-110 active:scale-95"
                >
                  Pergi ke {bridge.locationName}
                  <ArrowRight className="h-4 w-4 stroke-[3] transition group-hover:translate-x-0.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={advance}
                  className="group flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#5740a0] to-[#7858ca] px-4 py-2 text-xs font-black text-white shadow-lg transition hover:brightness-110 active:scale-95"
                >
                  {isTyping ? "Tampilkan" : "Lanjut"}
                  <ArrowRight className="h-4 w-4 text-[#ffc94a] stroke-[3] transition group-hover:translate-x-0.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        <p className="mt-2 text-center text-[10px] font-bold uppercase tracking-widest text-purple-400/60">
          Enter / Spasi untuk lanjut · Esc untuk menutup
        </p>
      </div>
    </div>
  );
}
