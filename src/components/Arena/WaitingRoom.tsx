"use client";

import {
  Loader2,
  Crown,
  Copy,
  Check,
  Users,
  Search,
  UserPlus,
  X,
  LogOut,
  Swords,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

import type { RoomPlayer } from "@/hooks/useRoom";
import type { PlayerProfile } from "@/hooks/usePlayerProfiles";
import { useSearchMahasiswa } from "@/hooks/useSearchMahasiswa";
import { supabase } from "@/lib/supabase";

type WaitingRoomProps = {
  players: RoomPlayer[];
  isHost: boolean;
  currentUserId: string | null;
  onStart: () => void | Promise<void>;
  roomId: string;
  isPrivate: boolean;
  pin: string | null;
  profiles?: Record<string, PlayerProfile>;

  // WAJIB karena digunakan oleh handleLeaveRoom
  leaveRoom: () => Promise<void>;
};

export default function WaitingRoom({
  players,
  isHost,
  currentUserId,
  onStart,
  roomId,
  isPrivate,
  pin,
  profiles,
  leaveRoom,
}: WaitingRoomProps) {
  const router = useRouter();

  const [isStarting, setIsStarting] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  // ==============================
  // MODAL INVITE
  // ==============================
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const {
    results,
    isSearching,
    searchMahasiswa,
    setResults,
  } = useSearchMahasiswa();

  const [invitedIds, setInvitedIds] = useState<string[]>([]);

  // ==============================
  // ROOM LINK
  // ==============================
  const roomLink =
    typeof window !== "undefined"
      ? `${window.location.origin}/arena/join/${roomId}`
      : "";

  // ==============================
  // START GAME
  // ==============================
  const handleStart = async () => {
    if (isStarting || isLeaving) return;

    setIsStarting(true);

    try {
      await onStart();
    } catch (error) {
      console.error("Gagal memulai permainan:", error);
      setIsStarting(false);
    }
  };

  // ==============================
  // COPY ROOM LINK
  // ==============================
  const handleCopy = async () => {
    if (!roomLink) return;

    try {
      await navigator.clipboard.writeText(roomLink);

      setIsCopied(true);

      setTimeout(() => {
        setIsCopied(false);
      }, 2000);
    } catch (error) {
      console.error("Gagal menyalin link:", error);
    }
  };

  // ==============================
  // LEAVE ROOM
  // ==============================
  const handleLeaveRoom = async () => {
    if (!currentUserId || isLeaving) return;

    setIsLeaving(true);

    try {
      await leaveRoom();

      router.push("/mahasiswa/dashboard");
    } catch (error) {
      console.error("Gagal keluar dari ruangan:", error);

      setIsLeaving(false);
    }
  };

  // ==============================
  // SEARCH MAHASISWA
  // ==============================
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      searchMahasiswa(searchQuery);
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, searchMahasiswa]);

  // ==============================
  // KIRIM UNDANGAN (SUDAH DI-FIX ANTI ERROR)
  // ==============================
  const handleSendInvite = async (invitedUserId: string) => {
    if (!currentUserId || !roomId) return;

    // Cegah invite diri sendiri
    if (invitedUserId === currentUserId) {
      return;
    }

    // Cegah invite pemain yang sudah ada di room
    const alreadyInRoom = players.some(
      (player) => player.id_user === invitedUserId,
    );

    if (alreadyInRoom) {
      return;
    }

    // Cegah invite ulang jika masih ada di state UI
    if (invitedIds.includes(invitedUserId)) {
      return;
    }

    // JURUS FIX: Bersihkan dulu sisa undangan lama di database buat user ini!
    await supabase
      .from("room_invitation")
      .delete()
      .eq("id_room", roomId)
      .eq("invited_user_id", invitedUserId);

    // Kirim undangan baru
    const { error } = await supabase.from("room_invitation").insert({
      id_room: roomId,
      invited_user_id: invitedUserId,
      invited_by: currentUserId,
      status: "pending",
    });

    if (error) {
      console.error("Gagal mengirim undangan:", error);
      return;
    }

    setInvitedIds((prev) => [...prev, invitedUserId]);
  };

  // ==============================
  // HAPUS DARI INVITED JIKA SUDAH JOIN
  // ==============================
  useEffect(() => {
    const joinedIds = players.map((p) => p.id_user);
    setInvitedIds((prev) => prev.filter((id) => !joinedIds.includes(id)));
  }, [players]);

  const isEnoughPlayers = players.length >= 2;

  // ==============================
  // BEFORE UNLOAD (Diperbaiki jadi DELETE!)
  // ==============================
  useEffect(() => {
    if (!currentUserId || !roomId) return;

    const handleBeforeUnload = () => {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseKey =
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

      if (!supabaseUrl || !supabaseKey) {
        console.error(
          "URL atau Key Supabase tidak tersedia.",
        );
        return;
      }

      try {
        const projectRef = supabaseUrl
          .replace("https://", "")
          .split(".")[0];

        const storageKey = `sb-${projectRef}-auth-token`;
        const storedSession = localStorage.getItem(storageKey);

        if (!storedSession) return;
        const parsedSession = JSON.parse(storedSession);
        const accessToken = parsedSession?.access_token;

        if (!accessToken) return;

        const url =
          `${supabaseUrl}/rest/v1/room_player` +
          `?id_room=eq.${encodeURIComponent(roomId)}` +
          `&id_user=eq.${encodeURIComponent(currentUserId)}`;

        // SUDAH DI-FIX: Menggunakan method DELETE
        fetch(url, {
          method: "DELETE",
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
            Prefer: "return=minimal",
          },
          keepalive: true,
        }).catch((error) => {
          console.error(
            "Gagal menghapus status room saat browser ditutup:",
            error,
          );
        });

        // Update mahasiswa inRoom ke false
        const myProfile = profiles?.[currentUserId];
        if (myProfile?.idMahasiswa) {
          const mhsUrl =
            `${supabaseUrl}/rest/v1/mahasiswa` +
            `?id_mahasiswa=eq.${encodeURIComponent(myProfile.idMahasiswa)}`;

          fetch(mhsUrl, {
            method: "PATCH",
            headers: {
              apikey: supabaseKey,
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
              Prefer: "return=minimal",
            },
            body: JSON.stringify({
              inRoom: false,
            }),
            keepalive: true,
          }).catch((error) => {
            console.error("Gagal update inRoom mahasiswa:", error);
          });
        }
      } catch (error) {
        console.error(
          "Gagal membaca session saat beforeunload:",
          error,
        );
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener(
        "beforeunload",
        handleBeforeUnload,
      );
    };
  }, [roomId, currentUserId, profiles]);

  // ==============================
  // RESET MODAL INVITE
  // ==============================
  const handleCloseInviteModal = () => {
    setShowInviteModal(false);
    setSearchQuery("");
    setResults([]);
    setInvitedIds([]);
  };

  // ==============================
  // RENDER
  // ==============================
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-6 overflow-hidden bg-[#110b24] px-4 py-10">

      {/* BACKGROUND DECORATION */}
      <div className="pointer-events-none absolute left-[-10%] top-[-10%] h-96 w-96 rounded-full bg-purple-600/20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-[-10%] right-[-10%] h-96 w-96 rounded-full bg-[#ffc94a]/10 blur-3xl" />
      <div className="pointer-events-none absolute bottom-1/4 left-1/4 h-72 w-72 rounded-full bg-indigo-600/15 blur-3xl" />

      {/* TITLE */}
      <div className="z-10 flex flex-col items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffc94a]/40 bg-[#ffc94a]/15 px-3.5 py-1 text-[11px] font-black uppercase tracking-widest text-[#ffc94a]">
          <Swords className="h-3 w-3" />
          Arena Kelas
        </span>
        <h1 className="text-4xl font-black text-white drop-shadow-sm">
          Ruang Tunggu
        </h1>
        <p className="font-medium text-purple-200/70">
          Ajak temanmu untuk mulai bermain!
        </p>
      </div>

      {/* PIN RUANG */}
      {isPrivate && pin && (
        <div className="z-10 mt-2 flex flex-col items-center gap-1.5">
          <span className="text-xs font-bold uppercase tracking-widest text-purple-300/80">
            PIN RUANG
          </span>
          <div className="rounded-2xl border-2 border-[#ffc94a]/50 bg-[#1b1238] px-10 py-3 text-center text-3xl font-black tracking-[0.2em] text-[#ffc94a] shadow-[0_0_24px_rgba(255,201,74,0.25)]">
            {pin}
          </div>
        </div>
      )}

      {/* ROOM LINK */}
      <div className="z-10 mt-2 flex w-full max-w-md items-center justify-between rounded-xl border border-purple-500/30 bg-[#181133]/80 p-2 pl-5 shadow-sm">
        <span className="flex-1 truncate text-sm font-medium text-purple-300/80">
          {roomLink}
        </span>

        <button
          onClick={handleCopy}
          disabled={!roomLink}
          className={`flex items-center gap-2 rounded-lg p-2.5 transition-all ${isCopied
            ? "bg-emerald-500/20 font-bold text-emerald-300"
            : "bg-purple-500/15 font-semibold text-[#ffc94a] hover:bg-purple-500/25"
            }`}
        >
          {isCopied ? (
            <Check className="h-4 w-4" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
          <span className="text-xs">
            {isCopied ? "Tersalin!" : "Salin Link"}
          </span>
        </button>
      </div>

      {/* PLAYER LIST */}
      <div className="z-10 mt-2 w-full max-w-md rounded-3xl border border-purple-500/30 bg-[#181133]/80 p-6 shadow-[0_10px_25px_rgba(8,4,18,0.45)]">
        <div className="mb-5 flex items-center justify-between">
          <p className="flex items-center gap-2 text-sm font-bold text-purple-300/80">
            <Users className="h-4 w-4" />
            Daftar Pemain
          </p>
          <span className="rounded-full border border-purple-500/40 bg-purple-500/15 px-3 py-1 text-xs font-black text-purple-200">
            {players.length} / 4
          </span>
        </div>

        <div className="flex flex-col gap-3">
          {players.map((player) => {
            const profile = profiles?.[player.id_user];
            const avatarSrc =
              profile?.avatarUrl ||
              "/images/avatars/avatar1.svg";
            const playerName =
              profile?.namaMahasiswa || "Pemain";

            return (
              <div
                key={player.id_room_player}
                className="flex items-center gap-4 rounded-2xl border border-purple-500/25 bg-[#1b1238] p-2.5 transition-all hover:border-[#ffc94a]/50 hover:bg-[#241748]"
              >
                <div className="h-12 w-12 overflow-hidden rounded-full border-2 border-purple-500/40 bg-[#2b1f4d] shadow-sm">
                  <img
                    src={avatarSrc}
                    alt={playerName}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <span className="flex-1 text-base font-bold text-white">
                  {player.id_user === currentUserId
                    ? "Kamu"
                    : playerName}
                </span>
                {player.is_host && (
                  <div className="rounded-lg border border-amber-500/40 bg-amber-500/15 p-1.5">
                    <Crown className="h-4 w-4 text-[#ffc94a]" />
                  </div>
                )}
              </div>
            );
          })}

          {[...Array(Math.max(0, 4 - players.length))].map(
            (_, i) => (
              <div
                key={`empty-${i}`}
                onClick={() =>
                  isHost && setShowInviteModal(true)
                }
                className={`flex items-center gap-4 rounded-2xl border border-dashed border-purple-500/30 p-2.5 transition-all ${isHost
                  ? "cursor-pointer hover:border-[#ffc94a]/50 hover:bg-purple-500/10"
                  : "opacity-50"
                  }`}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-purple-500/25 bg-[#150f2a]">
                  {isHost && (
                    <UserPlus className="h-5 w-5 text-purple-400" />
                  )}
                </div>
                <span className="flex-1 text-sm font-semibold italic text-purple-400">
                  {isHost
                    ? "Klik untuk mengundang pemain..."
                    : "Menunggu pemain..."}
                </span>
              </div>
            ),
          )}
        </div>
      </div>

      {/* ACTION BUTTONS */}
      <div className="z-10 mt-4 flex w-full max-w-md flex-col items-center gap-3">
        {isHost ? (
          <div className="flex w-full gap-3">
            <button
              onClick={handleLeaveRoom}
              disabled={isStarting || isLeaving}
              className="flex items-center justify-center gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/15 px-5 py-4 text-base font-bold text-rose-300 shadow-sm transition-all hover:bg-rose-500/25 disabled:opacity-50"
              title="Keluar dari ruangan"
            >
              {isLeaving ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <LogOut className="h-5 w-5" />
              )}
            </button>
            <button
              onClick={handleStart}
              disabled={
                isStarting ||
                !isEnoughPlayers ||
                isLeaving
              }
              className="flex flex-1 items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] py-4 text-lg font-black text-[#251a3d] shadow-[0_6px_24px_rgba(255,201,74,0.35)] transition-all hover:scale-105 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
            >
              {isStarting && (
                <Loader2 className="h-5 w-5 animate-spin" />
              )}
              {isStarting
                ? "Menyiapkan Arena..."
                : "Mulai Permainan 🎮"}
            </button>
          </div>
        ) : (
          <div className="flex w-full gap-3">
            <button
              onClick={handleLeaveRoom}
              disabled={isLeaving}
              className="flex items-center justify-center gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/15 px-5 py-3 text-sm font-bold text-rose-300 shadow-sm transition-all hover:bg-rose-500/25"
              title="Keluar dari ruangan"
            >
              {isLeaving ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <LogOut className="h-5 w-5" />
              )}
            </button>
            <div className="flex flex-1 items-center justify-center gap-3 rounded-2xl border border-purple-500/30 bg-[#181133]/80 px-6 py-3 shadow-sm">
              <Loader2 className="h-5 w-5 animate-spin text-[#ffc94a]" />
              <p className="text-sm font-bold text-purple-200">
                Menunggu host memulai permainan...
              </p>
            </div>
          </div>
        )}

        {isHost && !isEnoughPlayers && (
          <p className="mt-2 animate-pulse rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-sm font-semibold text-amber-300">
            ⚠️ Butuh minimal 2 pemain untuk mulai.
          </p>
        )}
      </div>

      {/* INVITE MODAL */}
      {showInviteModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="animate-fade-in-up relative w-full max-w-[400px] rounded-3xl border border-purple-500/40 bg-gradient-to-b from-[#221641] to-[#160f2d] p-6 shadow-2xl">
            <button
              onClick={handleCloseInviteModal}
              className="absolute right-4 top-4 text-purple-300 transition-colors hover:text-white"
              title="Tutup"
            >
              <X className="h-6 w-6" />
            </button>

            <h2 className="mb-4 text-center text-xl font-black text-white">
              Undang Teman
            </h2>

            <div className="relative mb-6">
              <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-purple-400" />
              <input
                type="text"
                placeholder="Cari nama mahasiswa..."
                value={searchQuery}
                onChange={(e) =>
                  setSearchQuery(e.target.value)
                }
                className="w-full rounded-xl border border-purple-500/30 bg-[#150f2a] py-3 pl-10 pr-4 text-sm font-semibold text-white outline-none transition-all placeholder:text-purple-400/60 focus:border-[#ffc94a]/60 focus:ring-2 focus:ring-[#ffc94a]/20"
              />
            </div>

            <div className="flex max-h-[300px] flex-col gap-2 overflow-y-auto pr-1">
              {isSearching ? (
                <div className="flex justify-center py-4">
                  <Loader2 className="h-6 w-6 animate-spin text-[#ffc94a]" />
                </div>
              ) : results.length > 0 ? (
                results.map((mhs) => {
                  const isInvited =
                    invitedIds.includes(mhs.id_user);

                  const isAlreadyInThisRoom =
                    players.some(
                      (player) =>
                        player.id_user === mhs.id_user,
                    );

                  const isUnavailable =
                    mhs.inRoom || isAlreadyInThisRoom;

                  return (
                    <div
                      key={mhs.id_mahasiswa}
                      className="flex items-center justify-between rounded-xl border border-purple-500/25 bg-[#1b1238] p-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 overflow-hidden rounded-full border border-purple-500/30 bg-[#2b1f4d]">
                          <img
                            src={
                              mhs.avatar_url ||
                              "/game/npc-1.png"
                            }
                            alt={mhs.nama_mahasiswa}
                            className="h-full w-full object-cover object-top"
                          />
                        </div>
                        <span className="max-w-[120px] truncate text-sm font-bold text-white">
                          {mhs.nama_mahasiswa}
                        </span>
                      </div>

                      {isUnavailable ? (
                        <span className="rounded-lg border border-purple-500/30 bg-purple-500/15 px-3 py-1.5 text-xs font-bold text-purple-300">
                          Di Ruangan
                        </span>
                      ) : isInvited ? (
                        <span className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300">
                          Terkirim
                        </span>
                      ) : (
                        <button
                          onClick={() =>
                            handleSendInvite(mhs.id_user)
                          }
                          className="rounded-lg bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-4 py-1.5 text-xs font-black text-[#251a3d] transition-colors hover:brightness-110"
                        >
                          Undang
                        </button>
                      )}
                    </div>
                  );
                })
              ) : searchQuery.trim() !== "" ? (
                <p className="py-4 text-center text-sm font-semibold text-purple-400">
                  Mahasiswa tidak ditemukan.
                </p>
              ) : (
                <p className="py-4 text-center text-sm font-semibold text-purple-400">
                  Ketik nama untuk mencari teman.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}