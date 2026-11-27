"use client";

// components/Modul/MateriRemedialChunk.tsx
// Menampilkan materi remedial dari potongan materi dosen, dikelompokkan per LO,
// dan hanya untuk soal yang DIJAWAB SALAH. Teks tampil sebagai paragraf, bukan poin.
import { Brain, XCircle } from "lucide-react";
import type { MateriRemedialLO } from "@/lib/RemedialChunk";

type Props = {
  materi: MateriRemedialLO[];
};

export default function MateriRemedialChunk({ materi }: Props) {
  if (!materi || materi.length === 0) return null;

  return (
    <div className="flex flex-col gap-5">
      {materi.map((lo) => {
        const kataKunci = (lo.keywords ?? "")
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean);

        return (
          <section
            key={lo.id_sub_topik ?? "materi-pendukung"}
            className="overflow-hidden rounded-2xl border border-amber-200 bg-gradient-to-b from-white to-amber-50/50 shadow-sm"
          >
            {/* Header LO */}
            <div className="flex items-start gap-3 border-b border-amber-100 px-5 py-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white">
                <Brain className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full border border-amber-200 bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                    Learning Object
                  </span>
                  {lo.loCode && (
                    <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-700">
                      {lo.loCode}
                    </span>
                  )}
                </div>
                <h3 className="mt-1 text-base font-black text-amber-950">{lo.judul}</h3>
              </div>
            </div>

            <div className="space-y-5 px-5 py-4">
              {kataKunci.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[10px] font-black uppercase tracking-wider text-amber-900">
                    Konsep kunci
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {kataKunci.map((k) => (
                      <span
                        key={k}
                        className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-900"
                      >
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Potongan materi dosen yang berkaitan dengan soal yang salah */}
              {lo.chunks.map((chunk) => (
                <article
                  key={chunk.id_chunk}
                  className="rounded-xl border border-amber-100 bg-white p-4"
                >
                  {chunk.soalTerkait.length > 0 && (
                    <div className="mb-3 rounded-lg border border-rose-100 bg-rose-50/70 p-3">
                      <p className="mb-1 flex items-center gap-1.5 text-[11px] font-black uppercase text-rose-700">
                        <XCircle className="h-3.5 w-3.5" />
                        Kamu keliru pada soal
                      </p>
                      <ul className="space-y-1">
                        {chunk.soalTerkait.map((s) => (
                          <li key={s.id_soal} className="text-xs leading-relaxed text-rose-900">
                            “{s.soal}”
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <h4 className="mb-2 text-sm font-bold text-amber-950">{chunk.judul}</h4>
                  <div className="space-y-2.5">
                    {chunk.isi
                      .split(/\n{2,}/)
                      .map((p) => p.trim())
                      .filter(Boolean)
                      .map((paragraf, i) => (
                        <p
                          key={i}
                          className="whitespace-pre-line text-sm leading-relaxed text-amber-950"
                        >
                          {paragraf}
                        </p>
                      ))}
                  </div>
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}