import Image from "next/image";

interface ThemeCardProps {
  id_game: number;
  nama_game: string;
  deskripsi: string;
  thumbnail_url: string;
  onBuatRuang: (id: number) => void;
}

export default function ThemeCard({ id_game, nama_game, deskripsi, thumbnail_url, onBuatRuang }: ThemeCardProps) {
  return (
    <div className="flex min-w-[320px] max-w-[320px] snap-start flex-col rounded-3xl border border-purple-500/30 bg-gradient-to-b from-[#1f153a] via-[#1b1238] to-[#160f2d] p-4 shadow-[0_10px_25px_rgba(8,4,18,0.45)] transition-all duration-300 hover:-translate-y-1 hover:border-[#ffc94a]/60 hover:shadow-[0_0_28px_rgba(255,201,74,0.18)]">
      <div className="relative mb-4 h-48 w-full overflow-hidden rounded-2xl bg-[#150f2a]">
        {/* Catatan: Pastikan domain Supabase Storage sudah diizinkan di next.config.js jika menggunakan link eksternal */}
        <Image
          src={thumbnail_url || "/images/placeholder.png"}
          alt={nama_game}
          fill
          className="object-cover transition-transform duration-500 hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#160f2d]/80 via-transparent to-transparent" />
      </div>

      <h4 className="text-lg font-black text-white">{nama_game}</h4>
      <p className="mb-4 mt-1 line-clamp-2 flex-1 text-sm text-purple-200/70">{deskripsi}</p>

      <button
        onClick={() => onBuatRuang(id_game)}
        className="w-full rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] py-3 font-black text-[#251a3d] shadow-[0_4px_18px_rgba(255,201,74,0.3)] transition-all hover:brightness-110 active:scale-[0.98]"
      >
        Buat Ruang
      </button>
    </div>
  );
}
