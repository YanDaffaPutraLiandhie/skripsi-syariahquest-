"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react"; // Sisakan X saja untuk tombol close

export default function GuideModal({ onClose }: { onClose: () => void }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="animate-fade-in-up relative flex max-h-[90vh] w-full max-w-[450px] flex-col rounded-3xl border border-purple-500/40 bg-[#221641] p-6 shadow-[0_20px_60px_rgba(0,0,0,0.7)]">

        <button onClick={onClose} className="absolute right-4 top-4 rounded-lg border border-rose-500/40 bg-rose-500/15 p-1 text-rose-300 shadow-sm transition-colors hover:bg-rose-500/25">
          <X className="w-5 h-5 font-bold" />
        </button>

        <h2 className="mb-6 mt-2 text-center text-2xl font-bold text-white">
          Panduan Bermain
        </h2>

        {/* KONTEN PANDUAN MENGGUNAKAN IMAGE CUSTOM */}
        <div className="no-scrollbar flex flex-col gap-3 overflow-y-auto pb-4">
          {[
            { img: "/images/guide-lempar.png", title: "Lempar & Melangkah", desc: "Tekan tombol ROLL saat giliranmu tiba. Bidakmu akan maju sesuai angka dadu." },
            { img: "/images/guide-jebakan.png", title: "Jebakan Kuis", desc: "Jika bidakmu berhenti di petak Bom, kamu wajib menjawab kuis!" },
            { img: "/images/guide-pedang.png", title: "Toko Skill", desc: "Kumpulkan poin XP untuk membeli taktik rahasia. Skill hanya bisa dibeli 1x per giliran." },
            { img: "/images/skill-dadu.png", title: "Lemparan Ganda (30 Poin)", desc: "Melempar 2 dadu sekaligus untuk melangkah lebih jauh." },
            { img: "/images/skill-perisai.png", title: "Perisai Anti-Bom (40 Poin)", desc: "Menahan 1x ledakan jebakan bom. Kamu aman dan tidak perlu menjawab kuis." },
            { img: "/images/ramuan-pembeku.png", title: "Ramuan Waktu (50 Poin)", desc: "Ajaib! Memberikanmu 1 kali giliran ekstra secara instan." },
            { img: "/images/skill-tukar.png", title: "Jubah Teleportasi (70 Poin)", desc: "Menyalin posisi musuh yang berada paling depan. (Gagal jika kamu sudah di posisi terdepan)." },
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-4 rounded-xl border border-purple-500/25 bg-[#1b1238] p-4 shadow-sm">
              <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg border border-purple-500/30 bg-[#150f2a] p-1">
                <img src={item.img} alt={item.title} className="h-full w-full object-contain" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#ffc94a]">{item.title}</h4>
                <p className="mt-1 text-xs leading-snug text-purple-200/80">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>,
    document.body
  );
}