"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom"; // <-- Wajib import ini biar backgroundnya full layar
import { supabase } from "@/lib/supabase";

interface EditProfileModalProps {
  mahasiswaId: number;
  initialName: string | null;
  initialDesc: string | null;
  initialAvatar: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EditProfileModal({ mahasiswaId, initialName, initialDesc, initialAvatar, onClose, onSuccess }: EditProfileModalProps) {
  const [nama, setNama] = useState(initialName || "");
  const [deskripsi, setDeskripsi] = useState(initialDesc || "");
  const [selectedAvatar, setSelectedAvatar] = useState(initialAvatar || "/images/avatars/avatar1.svg");
  
  const [isSaving, setIsSaving] = useState(false);
  
  // State untuk memastikan window browser sudah siap me-render Portal
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const avatars = Array.from({ length: 14 }, (_, i) => `/images/avatars/avatar${i + 1}.svg`);

  const handleSave = async () => {
    if (!nama.trim()) return alert("Nama tidak boleh kosong!");
    setIsSaving(true);

    const { error } = await supabase
      .from("mahasiswa")
      .update({ 
        nama_mahasiswa: nama,
        deskripsi: deskripsi,
        avatar_url: selectedAvatar 
      })
      .eq("id_mahasiswa", mahasiswaId);

    setIsSaving(false);

    if (!error) {
      onSuccess(); 
      onClose(); 
    } else {
      alert("Gagal menyimpan profil: " + error.message);
    }
  };

  // Kita bungkus semua UI Modal-nya ke dalam variabel
  const modalContent = (
    <div className="animate-fade-in-up fixed inset-0 z-[99999] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col rounded-[30px] border border-purple-500/40 bg-gradient-to-b from-[#221641] to-[#160f2d] p-6 shadow-[0_20px_60px_rgba(0,0,0,0.7)] lg:p-8">

        <button onClick={onClose} className="absolute right-5 top-5 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-purple-500/40 bg-[#1b1238] font-bold text-purple-300 transition-colors hover:border-rose-500/50 hover:bg-rose-500/20 hover:text-rose-300">
          ✕
        </button>

        <h3 className="mb-6 text-center text-2xl font-black text-white">Edit Profil</h3>

        <div className="no-scrollbar space-y-6 overflow-y-auto px-2">

          {/* SECTION: UBAH AVATAR */}
          <div>
            <label className="mb-3 block text-sm font-bold text-purple-300/80">Pilih Avatar</label>
            <div className="grid grid-cols-4 gap-3 md:grid-cols-5">
              {avatars.map((url, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedAvatar(url)}
                  className={`relative flex aspect-square items-center justify-center overflow-hidden rounded-full border-4 bg-[#2b1f4d] transition-all duration-300 ${selectedAvatar === url
                    ? "scale-105 border-[#39C936] shadow-[0_0_12px_rgba(57,201,54,0.55)]"
                    : "border-transparent hover:border-[#ffc94a]/40"
                    }`}
                >
                  <img src={url} alt={`Avatar ${index + 1}`} className="h-full w-full object-contain p-1" />
                </button>
              ))}
            </div>
          </div>

          {/* SECTION: INFORMASI DASAR */}
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-bold text-purple-300/80">Nama Tampilan</label>
              <input
                type="text"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                className="w-full rounded-xl border-2 border-purple-500/30 bg-[#150f2a] px-4 py-3 font-bold text-white transition-colors placeholder:text-purple-400/60 focus:border-[#ffc94a]/60 focus:outline-none"
                placeholder="Masukkan nama kamu..."
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-bold text-purple-300/80">Deskripsi / Jurusan</label>
              <input
                type="text"
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                className="w-full rounded-xl border-2 border-purple-500/30 bg-[#150f2a] px-4 py-3 font-bold text-white transition-colors placeholder:text-purple-400/60 focus:border-[#ffc94a]/60 focus:outline-none"
                placeholder="Contoh: Sistem Informasi Bisnis..."
              />
            </div>
          </div>

        </div>

        <button
          onClick={handleSave}
          disabled={isSaving}
          className={`mt-6 w-full rounded-xl py-4 text-lg font-black shadow-md transition-all ${isSaving
            ? "cursor-not-allowed bg-purple-950/60 text-purple-500"
            : "bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] text-[#251a3d] shadow-[0_6px_24px_rgba(255,201,74,0.35)] hover:brightness-110 active:scale-95"
            }`}
        >
          {isSaving ? "Menyimpan... ⏳" : "Simpan Perubahan"}
        </button>

      </div>
    </div>
  );

  // Jurus Portal: Lempar modal ini keluar dari sangkar Sidebar, langsung ke tag <body> HTML
  if (!mounted) return null;
  return createPortal(modalContent, document.body);
}