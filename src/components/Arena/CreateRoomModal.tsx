"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Copy, Check, CheckSquare, Square, X, Loader2 } from "lucide-react";
import { useCreateRoom } from "@/hooks/useCreateRoom";
import { supabase } from "@/lib/supabase";

function generatePin(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export default function CreateRoomModal({
  gameId,
  onClose,
}: {
  gameId: number;
  onClose: () => void;
}) {
  const router = useRouter();
  const { createRoom, isCreating, error } = useCreateRoom();

  const [isPrivate, setIsPrivate] = useState(true);
  const [isCopied, setIsCopied] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isUpdatingPrivacy, setIsUpdatingPrivacy] = useState(false);

  const [roomId, setRoomId] = useState<string | null>(null);
  const [pin, setPin] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    async function run() {
      const result = await createRoom(gameId, isPrivate);
      if (result) {
        setRoomId(result.idRoom);
        setPin(result.pin);
      }
    }
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTogglePrivate = async () => {
    if (!roomId || isCreating || isUpdatingPrivacy) return;

    const nextIsPrivate = !isPrivate;
    const nextPin = nextIsPrivate ? generatePin() : null;

    setIsUpdatingPrivacy(true);

    const { error: updateError } = await supabase
      .from("room")
      .update({ is_private: nextIsPrivate, pin: nextPin })
      .eq("id_room", roomId);

    if (!updateError) {
      setIsPrivate(nextIsPrivate);
      setPin(nextPin);
    } else {
      console.error("Gagal update status privat room:", updateError);
    }

    setIsUpdatingPrivacy(false);
  };

  const roomLink = roomId
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/arena/join/${roomId}`
    : "";

  const handleCopyLink = () => {
    if (!roomLink) return;
    navigator.clipboard.writeText(roomLink);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleMasukRuang = () => {
    if (!roomId) return;
    router.push(`/arena/play/${roomId}`);
  };

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="animate-fade-in-up relative w-full max-w-[420px] rounded-3xl border border-purple-500/40 bg-gradient-to-b from-[#221641] to-[#160f2d] p-8 shadow-[0_20px_60px_rgba(0,0,0,0.7)]">
        <button
          onClick={onClose}
          className="absolute right-5 top-5 text-purple-300 transition-colors hover:text-white"
        >
          <X className="w-6 h-6" />
        </button>

        <h2 className="mb-8 px-4 text-center text-2xl font-bold leading-snug text-white">
          {isCreating ? "Membuat Ruang..." : "Ruang Berhasil Dibuat!"}
        </h2>

        {error && (
          <p className="mb-4 text-center text-sm text-rose-300">{error}</p>
        )}

        {isCreating ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="h-8 w-8 animate-spin text-[#ffc94a]" />
          </div>
        ) : (
          <>
            <div className="mb-6 flex h-12 items-center justify-between">
              <div
                className={`group flex items-center gap-3 ${
                  isUpdatingPrivacy ? "cursor-wait opacity-50" : "cursor-pointer"
                }`}
                onClick={handleTogglePrivate}
              >
                <span className="text-sm font-semibold text-white transition-colors group-hover:text-[#ffc94a]">
                  Ruang Privat
                </span>
                {isPrivate ? (
                  <CheckSquare className="h-6 w-6 text-[#ffc94a]" />
                ) : (
                  <Square className="h-6 w-6 text-purple-400" />
                )}
              </div>

              {isPrivate && pin && (
                <div className="min-w-[120px] rounded-xl border-2 border-[#ffc94a]/50 bg-[#1b1238] px-6 py-2 text-center text-xl font-black tracking-widest text-[#ffc94a] shadow-inner">
                  {pin}
                </div>
              )}
            </div>

            <div className="mb-8 flex items-center justify-between rounded-xl border border-purple-500/30 bg-[#150f2a] p-1.5 pl-4 shadow-sm">
              <span className="flex-1 truncate text-sm font-medium text-purple-300/80">
                {roomLink}
              </span>
              <button
                onClick={handleCopyLink}
                className={`rounded-lg p-2 transition-all ${
                  isCopied
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "text-[#ffc94a] hover:bg-purple-500/20"
                }`}
              >
                {isCopied ? (
                  <Check className="h-5 w-5" />
                ) : (
                  <Copy className="h-5 w-5" />
                )}
              </button>
            </div>

            <button
              onClick={handleMasukRuang}
              disabled={!roomId}
              className="mt-4 w-full rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] py-3.5 text-[15px] font-black text-[#251a3d] shadow-[0_6px_24px_rgba(255,201,74,0.35)] transition-all hover:brightness-110 disabled:opacity-50"
            >
              Masuk ke Ruang Tunggu
            </button>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}