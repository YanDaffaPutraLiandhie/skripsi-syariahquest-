// lib/remedialChunk.ts  (aman dipakai di client)
// Menyusun materi remedial dari SOAL YANG SALAH: soal salah -> potongan materi dosen
// yang menjelaskannya -> dikelompokkan per LO.
import { supabase } from "@/lib/supabase";
import type { SubTopik } from "@/lib/subTopik";

export type MateriRemedialChunk = {
  id_chunk: number;
  judul: string;
  isi: string;
  urutan: number;
  soalTerkait: { id_soal: number; soal: string }[];
};

export type MateriRemedialLO = {
  id_sub_topik: number | null;
  loCode: string | null;
  judul: string;
  keywords: string | null;
  chunks: MateriRemedialChunk[];
};

const POTONG_SOAL = 160;

function ringkas(teks: string, maks: number): string {
  const rapat = teks.replace(/\s+/g, " ").trim();
  return rapat.length <= maks ? rapat : `${rapat.slice(0, maks)}…`;
}

/**
 * Melempar error jika query gagal. Daftar kosong berarti belum ada pemetaan
 * (dosen belum menjalankan "Siapkan Materi Remedial") atau tidak ada soal salah.
 */
export async function getMateriRemedialDariSoalSalah(
  idSoalSalah: number[],
  daftarSubTopik: SubTopik[],
): Promise<MateriRemedialLO[]> {
  if (idSoalSalah.length === 0) return [];

  const { data: relasi, error: relasiErr } = await supabase
    .from("soal_chunk")
    .select("id_soal, id_chunk")
    .in("id_soal", idSoalSalah);
  if (relasiErr) throw relasiErr;
  if (!relasi || relasi.length === 0) return [];

  const idChunk = Array.from(new Set(relasi.map((r) => Number(r.id_chunk))));

  const [chunkRes, soalRes] = await Promise.all([
    supabase
      .from("materi_chunk")
      .select("id_chunk, id_sub_topik, urutan, judul, isi")
      .in("id_chunk", idChunk),
    supabase
      .from("soal")
      .select("id_soal, soal")
      .in("id_soal", Array.from(new Set(relasi.map((r) => Number(r.id_soal))))),
  ]);
  if (chunkRes.error) throw chunkRes.error;
  if (soalRes.error) throw soalRes.error;

  const soalMap = new Map<number, string>(
    (soalRes.data ?? []).map((s): [number, string] => [
      Number(s.id_soal),
      ringkas(String(s.soal), POTONG_SOAL),
    ]),
  );

  const soalPerChunk = new Map<number, { id_soal: number; soal: string }[]>();
  for (const r of relasi) {
    const arr = soalPerChunk.get(Number(r.id_chunk)) ?? [];
    const idSoal = Number(r.id_soal);
    arr.push({ id_soal: idSoal, soal: soalMap.get(idSoal) ?? `Soal #${idSoal}` });
    soalPerChunk.set(Number(r.id_chunk), arr);
  }

  const loMap = new Map(daftarSubTopik.map((s) => [s.id_sub_topik, s]));
  const grup = new Map<number | null, MateriRemedialLO>();

  for (const c of chunkRes.data ?? []) {
    const idLo = c.id_sub_topik === null ? null : Number(c.id_sub_topik);
    const lo = idLo === null ? undefined : loMap.get(idLo);
    const entri =
      grup.get(idLo) ??
      ({
        id_sub_topik: idLo,
        loCode: lo?.lo_code ?? null,
        judul: lo?.judul ?? "Materi Pendukung",
        keywords: lo?.keywords ?? null,
        chunks: [],
      } as MateriRemedialLO);

    entri.chunks.push({
      id_chunk: Number(c.id_chunk),
      judul: String(c.judul),
      isi: String(c.isi),
      urutan: Number(c.urutan),
      soalTerkait: soalPerChunk.get(Number(c.id_chunk)) ?? [],
    });
    grup.set(idLo, entri);
  }

  const urutanLo = (id: number | null) =>
    id === null ? Number.MAX_SAFE_INTEGER : (loMap.get(id)?.urutan ?? Number.MAX_SAFE_INTEGER - 1);

  return Array.from(grup.values())
    .map((g) => ({ ...g, chunks: g.chunks.sort((a, b) => a.urutan - b.urutan) }))
    .sort((a, b) => urutanLo(a.id_sub_topik) - urutanLo(b.id_sub_topik));
}
