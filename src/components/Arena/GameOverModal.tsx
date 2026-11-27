"use client";

import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Loader2 } from "lucide-react";

const Player = dynamic(
  () =>
    import("@lottiefiles/react-lottie-player").then((mod) => mod.Player),
  { ssr: false }
);

type GameOverModalProps = {
  isWinner: boolean;
  earnedBadge?: {
    nama_badge: string;
    icon_url: string;
  } | null;
};

export default function GameOverModal({
  isWinner,
  earnedBadge,
}: GameOverModalProps) {
  const router = useRouter();
  const path = isWinner ? "/animations/victory-trophy.json" : "/animations/game-over.json";

  // State untuk efek loading di tombol
  const [isLoading, setIsLoading] = useState(false);

  // ==========================================
  // JURUS BERSIH-BERSIH MANDIRI (Bypass RLS)
  // ==========================================
  const handleBackToArena = async () => {
    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        // 1. Cari id_mahasiswa milik user ini
        const { data: userData } = await supabase
          .from("user")
          .select("id_mahasiswa")
          .eq("auth_user_id", user.id)
          .single();

        if (userData?.id_mahasiswa) {
          // 2. Reset status inRoom jadi FALSE di tabel mahasiswa
          await supabase
            .from("mahasiswa")
            .update({ inRoom: false })
            .eq("id_mahasiswa", userData.id_mahasiswa);
        }

        // 3. Pastikan juga dia terhapus dari room_player
        await supabase
          .from("room_player")
          .delete()
          .eq("id_user", user.id);
      }
    } catch (error) {
      console.error("Gagal mereset status pemain:", error);
    } finally {
      // Apapun yang terjadi, tetap kembalikan ke Arena
      router.push("/mahasiswa/arena");
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex animate-in items-center justify-center bg-black/70 p-4 backdrop-blur-sm fade-in duration-300">
      <div className="relative flex w-full max-w-[420px] flex-col items-center gap-4 overflow-hidden rounded-3xl border border-purple-500/40 bg-gradient-to-b from-[#221641] to-[#160f2d] p-8 text-center shadow-[0_20px_60px_rgba(0,0,0,0.7)]">

        {isWinner && (
          <div className="absolute -left-20 -top-20 h-48 w-48 rounded-full bg-[#ffc94a]/25 blur-3xl" />
        )}

        {isWinner ? (
          <>
            <div className="relative z-10 -mb-2 h-40 w-40">
              <Player
                autoplay
                loop
                src={path}
                style={{ height: "100%", width: "100%" }}
              />
            </div>

            <h2 className="relative z-10 text-3xl font-extrabold text-[#ffc94a]">
              Kamu Menang! 🎉
            </h2>

            <p className="relative z-10 mb-2 text-sm text-purple-200/80">
              Kerja bagus! Kamu berhasil mencapai garis finish lebih dulu.
            </p>

            {earnedBadge && (
              <div className="relative z-10 mt-2 w-full animate-in rounded-2xl border border-[#ffc94a]/40 bg-[#ffc94a]/10 p-4 zoom-in-75 duration-500 delay-300">
                <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#ffc94a]">
                  Pencapaian Baru Dibuka!
                </p>

                <div className="flex flex-col items-center gap-2">
                  <div className="h-20 w-20 animate-bounce rounded-full border-2 border-[#ffc94a]/50 bg-[#1b1238] p-2 shadow-xl">
                    <img
                      src={earnedBadge.icon_url}
                      alt="Badge"
                      className="h-full w-full object-contain"
                    />
                  </div>

                  <h3 className="text-lg font-black text-white">
                    {earnedBadge.nama_badge}
                  </h3>
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="relative z-10 -mb-2 h-40 w-40">
              <Player
                autoplay
                loop={true}
                src={path}
                style={{ height: "100%", width: "100%" }}
              />
            </div>

            <h2 className="text-3xl font-extrabold text-white">
              Permainan Selesai
            </h2>

            <p className="mb-4 text-sm text-purple-200/80">
              Pemain lain sudah lebih dulu mencapai garis finish. Jangan
              menyerah, balas di ronde berikutnya!
            </p>
          </>
        )}

        <button
          onClick={handleBackToArena}
          disabled={isLoading}
          className="relative z-10 mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] py-3.5 font-black text-[#251a3d] shadow-[0_6px_24px_rgba(255,201,74,0.35)] transition-all hover:brightness-110 disabled:opacity-70"
        >
          {isLoading && <Loader2 className="h-5 w-5 animate-spin" />}
          {isLoading ? "Membersihkan Arena..." : "Kembali ke Arena Permainan"}
        </button>
      </div>
    </div>
  );
}