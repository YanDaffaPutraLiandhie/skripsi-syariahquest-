"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom"; // <-- Wajib import ini biar backgroundnya full layar
import { supabase } from "@/lib/supabase";
import { DEFAULT_MENTOR } from "@/constants/mentors";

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
  const characterAvatar = initialAvatar || DEFAULT_MENTOR.avatar;

  const [isSaving, setIsSaving] = useState(false);

  // State untuk memastikan window browser sudah siap me-render Portal
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSave = async () => {
    if (!nama.trim()) return alert("Nama tidak boleh kosong!");
    setIsSaving(true);

    const { error } = await supabase
      .from("mahasiswa")
      .update({
        nama_mahasiswa: nama,
        deskripsi: deskripsi,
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

          {/* SECTION: FOTO PROFIL KARAKTER (OTOMATIS DARI LOGIN) */}
          <div className="flex items-center gap-4 rounded-2xl border border-purple-500/30 bg-[#150f2a] p-4">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-[#ffc94a] bg-[#2b1f4d]">
              <img src={characterAvatar} alt="Foto Profil Karakter" className="h-full w-full object-cover object-top" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-black text-white">Foto Profil Karakter</p>
              <p className="mt-0.5 text-xs text-purple-300/80">
                Foto profil otomatis mengikuti karakter pengajar yang kamu pilih saat pendaftaran (bersifat permanen).
              </p>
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