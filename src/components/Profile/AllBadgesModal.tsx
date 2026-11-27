"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Trophy } from "lucide-react";
import type { UserBadge } from "@/hooks/useBadges";

type AllBadgesModalProps = {
  isOpen: boolean;
  onClose: () => void;
  badges: UserBadge[];
};

export default function AllBadgesModal({ isOpen, onClose, badges }: AllBadgesModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!isOpen || !mounted) return null;

  // Menggunakan createPortal agar modal benar-benar lepas dari kungkungan layout parent
  return createPortal(
    <div className="fixed inset-0 z-[99999] h-[100dvh] w-screen flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="animate-in zoom-in-95 flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-[30px] border border-purple-500/40 bg-gradient-to-b from-[#221641] to-[#160f2d] shadow-[0_20px_60px_rgba(0,0,0,0.7)] duration-200">

        {/* HEADER MODAL */}
        <div className="relative flex items-center justify-between overflow-hidden border-b border-purple-500/30 bg-gradient-to-r from-[#5740a0] to-[#3a2a6b] p-6 text-white">
          <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-[#ffc94a]/15 blur-2xl"></div>

          <div className="relative z-10 flex items-center gap-3">
            <div className="rounded-2xl border border-[#ffc94a]/40 bg-[#ffc94a]/15 p-3">
              <Trophy className="h-8 w-8 text-[#ffc94a]" />
            </div>
            <div>
              <h2 className="text-2xl font-black">Koleksi Badges</h2>
              <p className="text-sm font-medium text-purple-200/80">
                Kamu telah mengumpulkan {badges.length} pencapaian!
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="relative z-10 rounded-xl border border-purple-500/40 bg-[#1b1238] p-2 text-purple-200 transition-colors hover:bg-[#241748] hover:text-white"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* ISI MODAL (SCROLLABLE) */}
        <div className="no-scrollbar flex-1 overflow-y-auto bg-[#140e28] p-6">
          {badges.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 opacity-60">
              <Trophy className="mb-4 h-16 w-16 text-purple-500" />
              <p className="text-lg font-bold text-purple-200">Belum ada Badge</p>
              <p className="mt-2 max-w-xs text-center text-sm text-purple-400">
                Mainkan Arena dan selesaikan modul untuk mendapatkan badge pertamamu!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {badges.map((badge) => (
                <div
                  key={badge.id_badge}
                  className="group flex flex-col items-center rounded-2xl border border-purple-500/30 bg-[#181133] p-4 text-center shadow-sm transition-all hover:border-[#ffc94a]/60 hover:shadow-[0_0_24px_rgba(255,201,74,0.15)]"
                >
                  <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-full border border-[#ffc94a]/30 bg-[#ffc94a]/10 p-2 transition-transform group-hover:scale-110">
                    <img
                      src={badge.icon_url}
                      alt={badge.nama_badge}
                      className="h-full w-full object-contain drop-shadow-md"
                    />
                  </div>
                  <h4 className="text-base font-black text-white">{badge.nama_badge}</h4>
                  <p className="mt-1 rounded-md border border-purple-500/30 bg-purple-500/15 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-purple-200">
                    {badge.jenis_syarat.replace('_', ' ')}
                  </p>
                  <p className="mt-2 line-clamp-2 text-xs font-medium text-purple-300/70" title={badge.syarat}>
                    {badge.syarat}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* FOOTER MODAL */}
        <div className="flex justify-end border-t border-purple-500/25 bg-[#1b1238] p-4">
          <button
            onClick={onClose}
            className="rounded-xl border border-purple-500/40 bg-[#241748] px-6 py-2.5 font-bold text-purple-100 transition-colors hover:bg-[#2d1f52]"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>,
    document.body
  );
}