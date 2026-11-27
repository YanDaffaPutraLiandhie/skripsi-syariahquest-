interface FinishModalProps {
  onClose: () => void;
}

export default function FinishModal({ onClose }: FinishModalProps) {
  return (
    <div className="animate-fade-in-up fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-md rounded-3xl border-4 border-[#ffc94a]/70 bg-gradient-to-b from-[#2a1f0f] via-[#221641] to-[#160f2d] p-8 text-center shadow-[0_20px_60px_rgba(0,0,0,0.7)]">
        <div className="pointer-events-none absolute -top-16 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-[#ffc94a]/20 blur-3xl" />

        <div className="relative mx-auto mb-6 flex h-24 w-24 animate-bounce items-center justify-center rounded-full border-2 border-[#ffc94a]/50 bg-[#ffc94a]/15 shadow-inner">
          <span className="text-6xl">🏆</span>
        </div>

        <h3 className="relative mb-2 text-3xl font-black uppercase tracking-wide text-[#ffc94a] drop-shadow-sm">
          SELAMAT!
        </h3>
        <p className="relative mb-6 text-lg font-medium text-purple-100">
          Kamu berhasil mencapai garis FINISH!
        </p>

        <div className="relative mb-8 rounded-2xl border border-[#ffc94a]/40 bg-[#ffc94a]/10 p-6 text-center shadow-sm">
          <p className="mb-2 text-[15px] font-bold text-purple-100">
            Sebagai hadiah, kamu mendapatkan:
          </p>
          <div className="my-4 text-5xl drop-shadow-md">🎖️</div>
          <p className="text-lg font-black text-[#ffc94a]">Badge Penakluk Arena</p>
          <p className="mt-2 text-xs italic text-purple-300/70">
            (Asset badge asli segera hadir wkwk)
          </p>
        </div>

        <button
          onClick={onClose}
          className="relative w-full rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] py-3.5 text-lg font-black text-[#251a3d] shadow-[0_6px_24px_rgba(255,201,74,0.35)] transition-all hover:brightness-110 active:scale-95"
        >
          Tutup &amp; Rayakan
        </button>
      </div>
    </div>
  );
}
