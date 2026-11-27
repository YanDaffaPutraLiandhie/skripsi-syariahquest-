interface Jawaban {
  id_jawaban: number;
  jawaban: string;
}

interface Soal {
  id_soal: number;
  soal: string;
  jawaban: Jawaban[];
}

interface QuestionModalProps {
  currentSoal: Soal;
  onAnswer: (id_jawaban: number) => void;
}

export default function QuestionModal({ currentSoal, onAnswer }: QuestionModalProps) {
  return (
    <div className="animate-fade-in-up fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-md rounded-3xl border-4 border-rose-500/40 bg-gradient-to-b from-[#221641] to-[#160f2d] p-8 text-center shadow-[0_20px_60px_rgba(0,0,0,0.7)]">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full border-2 border-rose-500/40 bg-rose-500/15 shadow-inner">
          <span className="text-5xl">💣</span>
        </div>

        <h3 className="mb-2 text-2xl font-black uppercase tracking-wide text-white">
          Jawab &amp; Selamatkan Diri!
        </h3>
        <p className="mb-6 text-sm font-medium text-purple-200/80">
          Benar = Maju 1 Langkah | Salah = Mundur 2 Langkah
        </p>

        <div className="mb-8 rounded-2xl border border-purple-500/30 bg-[#150f2a] p-6 text-left shadow-sm">
          <p className="mb-5 text-[15px] font-bold leading-relaxed text-white">
            {currentSoal.soal}
          </p>

          <div className="space-y-3">
            {currentSoal.jawaban?.map((opsi, index) => {
              const label = ["A", "B", "C", "D"][index] || "-";
              return (
                <button
                  key={opsi.id_jawaban}
                  onClick={() => onAnswer(opsi.id_jawaban)}
                  className="flex w-full items-start gap-3 rounded-xl border-2 border-purple-500/30 bg-[#1b1238] px-4 py-3.5 text-left text-sm font-bold text-purple-100 transition-all hover:border-emerald-400/70 hover:bg-emerald-500/15 hover:text-emerald-200"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-purple-500/25 text-[11px] font-black text-[#ffc94a]">
                    {label}
                  </span>
                  <span className="leading-snug">{opsi.jawaban}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
