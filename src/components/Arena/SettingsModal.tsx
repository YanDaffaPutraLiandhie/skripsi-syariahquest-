"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation"; 
import { useCurrentUser } from "@/hooks/useCurrentUser"; 

interface SettingsModalProps {
  onClose: () => void;
  isBgmEnabled: boolean;
  setIsBgmEnabled: (val: boolean) => void;
  isSfxEnabled: boolean;
  setIsSfxEnabled: (val: boolean) => void;
}

export default function SettingsModal({ onClose, isBgmEnabled, setIsBgmEnabled, isSfxEnabled, setIsSfxEnabled }: SettingsModalProps) {
  const [mounted, setMounted] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  
  const router = useRouter(); 
  const { profile } = useCurrentUser(); 

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const displayAvatar = profile?.avatarUrl || "https://api.dicebear.com/7.x/micah/svg?seed=Renald&backgroundColor=transparent";
  const displayName = profile?.namaMahasiswa || "Pemain Misterius";

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="animate-fade-in-up relative w-full max-w-[400px] rounded-3xl border border-purple-500/40 bg-gradient-to-b from-[#221641] to-[#160f2d] p-8 shadow-[0_20px_60px_rgba(0,0,0,0.7)] transition-all">

        {!showExitConfirm ? (
          <>
            {/* User Info Dinamis */}
            <div className="mb-8 flex items-center gap-4">
              <div className="h-16 w-16 overflow-hidden rounded-full border-2 border-[#ffc94a]/50 bg-[#2b1f4d] shadow-sm">
                <img src={displayAvatar} className="h-full w-full object-cover p-1" alt="Avatar" />
              </div>
              <span className="text-xl font-bold text-white">{displayName}</span>
            </div>

            {/* Link Ruangan DIHAPUS dari sini karena permainan sudah dimulai */}

            {/* Sound Toggles */}
            <h3 className="mb-5 text-center font-bold text-white">Pengaturan Suara</h3>
            <div className="mb-10 space-y-5 px-2">

              <div className="flex items-center justify-between text-[15px] font-semibold text-purple-100">
                <span className="flex items-center gap-2">Musik Latar (BGM)</span>
                <div
                  onClick={() => setIsBgmEnabled(!isBgmEnabled)}
                  className={`relative h-7 w-14 cursor-pointer rounded-full shadow-inner transition-colors ${isBgmEnabled ? 'bg-emerald-500' : 'bg-[#3a2a6b]'}`}
                >
                  <div className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-sm transition-all ${isBgmEnabled ? 'right-0.5' : 'left-0.5'}`}></div>
                </div>
              </div>

              <div className="flex items-center justify-between text-[15px] font-semibold text-purple-100">
                <span className="flex items-center gap-2">Efek Suara (SFX)</span>
                <div
                  onClick={() => setIsSfxEnabled(!isSfxEnabled)}
                  className={`relative h-7 w-14 cursor-pointer rounded-full shadow-inner transition-colors ${isSfxEnabled ? 'bg-emerald-500' : 'bg-[#3a2a6b]'}`}
                >
                  <div className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-sm transition-all ${isSfxEnabled ? 'right-0.5' : 'left-0.5'}`}></div>
                </div>
              </div>

            </div>

            {/* Action Buttons */}
            <div className="flex gap-4">
              <button onClick={onClose} className="flex-1 rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] py-3.5 text-sm font-black text-[#251a3d] shadow-[0_6px_20px_rgba(255,201,74,0.3)] transition-all hover:brightness-110">
                Lanjutkan
              </button>
              <button onClick={() => setShowExitConfirm(true)} className="flex-1 rounded-xl border border-rose-500/40 bg-rose-500/15 py-3.5 text-sm font-black text-rose-300 shadow-sm transition-all hover:bg-rose-500/25">
                Keluar Arena
              </button>
            </div>
          </>
        ) : (
          /* TAMPILAN KONFIRMASI KELUAR */
          <div className="animate-fade-in-up py-4 text-center">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-amber-500/40 bg-amber-500/15">
              <span className="text-4xl">⚠️</span>
            </div>
            <h3 className="mb-2 text-xl font-bold text-white">Yakin Ingin Keluar?</h3>
            <p className="mb-8 px-4 text-sm text-purple-200/80">
              Progress permainanmu di ruangan ini mungkin tidak akan tersimpan jika kamu keluar sekarang.
            </p>
            <div className="flex gap-4">
              <button onClick={() => setShowExitConfirm(false)} className="flex-1 rounded-xl border border-purple-500/40 bg-[#1b1238] py-3.5 text-sm font-black text-purple-200 shadow-lg transition-all hover:bg-[#241748]">
                Batal
              </button>
              <button onClick={() => router.push('/mahasiswa/arena')} className="flex-1 rounded-xl bg-gradient-to-r from-rose-500 to-rose-700 py-3.5 text-sm font-black text-white shadow-lg transition-all hover:brightness-110">
                Ya, Keluar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}