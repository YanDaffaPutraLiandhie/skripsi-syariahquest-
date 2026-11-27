"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function JoinRoomModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [pin, setPin] = useState(["", "", "", ""]);
  const [mounted, setMounted] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    setMounted(true);
    // Auto-focus ke kotak pertama saat modal terbuka
    setTimeout(() => {
      if (inputRefs.current[0]) {
        inputRefs.current[0].focus();
      }
    }, 100);
  }, []);

  const handlePinChange = (index: number, value: string) => {
    if (value.length > 1) value = value.slice(-1);

    const newPin = [...pin];
    newPin[index] = value;
    setPin(newPin);

    // Otomatis pindah ke kotak berikutnya jika diisi
    if (value !== "" && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // UX Tambahan: Enter untuk submit & Backspace untuk mundur
  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleGabung();
    } else if (e.key === "Backspace" && pin[index] === "" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleGabung = async () => {
    const enteredPin = pin.join("");
    if (enteredPin.length !== 4) {
      setErrorMsg("Masukkan 4 digit PIN dengan benar!");
      return;
    }

    setIsJoining(true);
    setErrorMsg("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setErrorMsg("Kamu harus login dulu untuk bergabung.");
      setIsJoining(false);
      return;
    }

    const { data: room, error: roomError } = await supabase
      .from("room")
      .select("id_room, id_game, status")
      .eq("pin", enteredPin)
      .neq("status", "finished")
      .single();

    if (roomError || !room) {
      setErrorMsg("PIN tidak ditemukan atau ruang sudah tidak aktif.");
      setIsJoining(false);
      return;
    }

    // PERBAIKAN: ignoreDuplicates diubah ke false + is_inRoom: true, supaya
    // user yang pernah join lalu keluar (row sudah ada, is_inRoom=false)
    // tetap bisa gabung ulang -- upsert akan meng-UPDATE row itu, bukan
    // diabaikan seperti sebelumnya.
    const { error: joinError } = await supabase.from("room_player").upsert(
      {
        id_room: room.id_room,
        id_user: user.id,
        posisi: 0,
        is_host: false,
        is_inRoom: true,
      },
      { onConflict: "id_room,id_user", ignoreDuplicates: false }
    );

    if (joinError) {
      console.error("Gagal join room:", joinError);
      setErrorMsg("Gagal bergabung ke ruang. Coba lagi.");
      setIsJoining(false);
      return;
    }

    // Update status inRoom di tabel mahasiswa
    const { data: userData } = await supabase
      .from("user")
      .select("id_mahasiswa")
      .eq("auth_user_id", user.id)
      .single();

    if (userData?.id_mahasiswa) {
      await supabase
        .from("mahasiswa")
        .update({ inRoom: true })
        .eq("id_mahasiswa", userData.id_mahasiswa);
    }

    router.push(`/arena/play/${room.id_room}`);
  };

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="animate-fade-in-up relative w-full max-w-[420px] rounded-3xl border border-purple-500/40 bg-gradient-to-b from-[#221641] to-[#160f2d] p-8 shadow-[0_20px_60px_rgba(0,0,0,0.7)]">
        <h2 className="mb-2 px-4 text-center text-xl font-bold leading-snug text-white">
          Gabung ke Arena Teman
        </h2>

        <p className="mb-6 text-center text-sm font-semibold text-purple-200/80">
          Masukkan PIN Arena
        </p>

        <div className="mb-4 flex justify-center gap-3">
          {pin.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                inputRefs.current[index] = el;
              }}
              type="text"
              inputMode="numeric"
              value={digit}
              onChange={(e) => handlePinChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              className="h-14 w-14 rounded-xl border-2 border-purple-500/40 bg-[#150f2a] text-center text-2xl font-black text-[#ffc94a] shadow-inner transition-all placeholder:text-purple-500/50 focus:border-[#ffc94a]/70 focus:outline-none focus:ring-4 focus:ring-[#ffc94a]/20"
              placeholder="X"
            />
          ))}
        </div>

        {errorMsg && (
          <p className="mb-4 text-center text-sm text-rose-300">{errorMsg}</p>
        )}

        <div className="mt-4 flex gap-4">
          <button
            onClick={handleGabung}
            disabled={isJoining}
            className="flex-1 rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] py-3.5 text-[15px] font-black text-[#251a3d] shadow-[0_6px_24px_rgba(255,201,74,0.35)] transition-all hover:brightness-110 disabled:opacity-50"
          >
            {isJoining ? "Menghubungkan..." : "Gabung"}
          </button>
          <button
            onClick={onClose}
            className="flex-1 rounded-xl border border-purple-500/40 bg-[#1b1238] py-3.5 text-[15px] font-black text-purple-200 shadow-lg transition-all hover:bg-[#241748]"
          >
            Batal
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}