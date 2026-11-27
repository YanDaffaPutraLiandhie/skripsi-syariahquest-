// lib/materiChunk.ts  (SERVER ONLY)
//
// Alur:
//   1. siapkanChunkModul  : teks_materi dosen -> potongan (materi_chunk), tiap potongan
//                           diarahkan ke satu LO (sub_topik).
//   2. petakanSoalModul   : tiap soal -> 1-2 potongan materi yang menjelaskannya (soal_chunk).
//
// Hemat kuota Gemini: 1 panggilan untuk memetakan potongan ke LO + 1 panggilan per 25 soal.
// Jika Gemini gagal / kuota habis, otomatis memakai pencocokan kata (tanpa AI).
import "server-only";

import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { panggilGemini } from "@/lib/gemini";
import {
  ambilJson,
  bagiMateriMenjadiChunk,
  buatPreview,
  skorKemiripan,
  tokenisasi,
} from "@/lib/MateriChunkUtil";

const BATCH_SOAL = 25;

type LoRow = {
  id_sub_topik: number;
  lo_code: string | null;
  judul: string;
  keywords: string | null;
};

type ChunkRow = { id_chunk: number; judul: string; isi: string };

// ---------------------------------------------------------------------
// 1. MATERI -> CHUNK -> LO
// ---------------------------------------------------------------------

async function tentukanLoPerChunk(
  drafts: { judul: string; isi: string }[],
  los: LoRow[],
): Promise<(number | null)[]> {
  if (los.length === 0) return drafts.map(() => null);

  const validIds = new Set(los.map((l) => l.id_sub_topik));
  const hasil: (number | null)[] = drafts.map(() => null);

  // --- Coba AI (1 panggilan) ---
  try {
    const daftarLo = los
      .map(
        (l) =>
          `[${l.id_sub_topik}] ${l.lo_code ?? ""} - ${l.judul} (kata kunci: ${l.keywords ?? "-"})`,
      )
      .join("\n");
    const daftarChunk = drafts
      .map((d, i) => `[${i + 1}] ${d.judul} :: ${buatPreview(d.isi, 220)}`)
      .join("\n");

    const prompt = `Kamu membantu memetakan potongan materi kuliah ke Learning Object (LO).

Daftar LO:
${daftarLo}

Potongan materi:
${daftarChunk}

Tugas: tentukan satu LO yang paling relevan untuk SETIAP potongan materi.
Gunakan hanya id LO (angka di dalam kurung siku) dari daftar LO.

Balas HANYA JSON tanpa teks lain:
{"chunks":[{"nomor":1,"id_sub_topik":12}]}`;

    const teks = await panggilGemini(prompt, { temperature: 0.1 });
    const parsed = ambilJson<{ chunks?: { nomor: number; id_sub_topik: number }[] }>(teks);

    for (const c of parsed.chunks ?? []) {
      const idx = Number(c.nomor) - 1;
      if (idx >= 0 && idx < drafts.length && validIds.has(Number(c.id_sub_topik))) {
        hasil[idx] = Number(c.id_sub_topik);
      }
    }
  } catch (err) {
    console.warn(
      "[materiChunk] AI gagal memetakan chunk ke LO, memakai cadangan:",
      err instanceof Error ? err.message.slice(0, 200) : err,
    );
  }

  // --- Cadangan: pencocokan kata, lalu ikuti LO potongan sebelumnya ---
  const tokenLo = los.map((l) => ({
    id: l.id_sub_topik,
    token: tokenisasi(`${l.judul} ${l.keywords ?? ""}`),
  }));
  let sebelumnya: number | null = null;

  drafts.forEach((d, i) => {
    if (hasil[i] === null) {
      const tokenChunk = tokenisasi(`${d.judul} ${d.isi}`);
      let terbaik: number | null = null;
      let skorTerbaik = 0;
      for (const lo of tokenLo) {
        const skor = skorKemiripan(lo.token, tokenChunk);
        if (skor > skorTerbaik) {
          skorTerbaik = skor;
          terbaik = lo.id;
        }
      }
      hasil[i] = terbaik ?? sebelumnya ?? los[0].id_sub_topik;
    }
    sebelumnya = hasil[i];
  });

  return hasil;
}

export async function siapkanChunkModul(
  idModul: number,
  ulang = false,
): Promise<{ jumlahChunk: number; dibuatBaru: boolean }> {
  if (!ulang) {
    const { count, error } = await supabaseAdmin
      .from("materi_chunk")
      .select("id_chunk", { count: "exact", head: true })
      .eq("id_modul", idModul);
    if (error) throw error;
    if ((count ?? 0) > 0) return { jumlahChunk: count ?? 0, dibuatBaru: false };
  }

  const { data: modul, error: modulErr } = await supabaseAdmin
    .from("modul")
    .select("teks_materi")
    .eq("id_modul", idModul)
    .single();
  if (modulErr || !modul) throw new Error("Modul tidak ditemukan.");

  const drafts = bagiMateriMenjadiChunk(String(modul.teks_materi ?? ""));
  if (drafts.length === 0) {
    throw new Error("Teks materi modul kosong, tidak ada yang bisa dipecah.");
  }

  const { data: loRows, error: loErr } = await supabaseAdmin
    .from("sub_topik")
    .select("id_sub_topik, lo_code, judul, keywords")
    .eq("id_modul", idModul)
    .order("urutan", { ascending: true });
  if (loErr) throw loErr;

  const idLoPerChunk = await tentukanLoPerChunk(drafts, (loRows ?? []) as LoRow[]);

  if (ulang) {
    // soal_chunk ikut terhapus (ON DELETE CASCADE)
    const { error: delErr } = await supabaseAdmin
      .from("materi_chunk")
      .delete()
      .eq("id_modul", idModul);
    if (delErr) throw delErr;
  }

  const { error: insErr } = await supabaseAdmin.from("materi_chunk").insert(
    drafts.map((d, i) => ({
      id_modul: idModul,
      id_sub_topik: idLoPerChunk[i],
      urutan: i + 1,
      judul: d.judul,
      isi: d.isi,
    })),
  );
  if (insErr) throw insErr;

  return { jumlahChunk: drafts.length, dibuatBaru: true };
}

// ---------------------------------------------------------------------
// 2. SOAL -> CHUNK
// ---------------------------------------------------------------------

function petakanLeksikal(
  soal: { id_soal: number; teks: string },
  chunkToken: { id_chunk: number; token: Set<string> }[],
): number[] {
  const tokenSoal = tokenisasi(soal.teks);
  const urut = chunkToken
    .map((c) => ({ id: c.id_chunk, skor: skorKemiripan(tokenSoal, c.token) }))
    .filter((c) => c.skor > 0)
    .sort((a, b) => b.skor - a.skor);
  if (urut.length === 0) return [];

  // Potongan terbaik selalu dipakai; potongan kedua hanya jika skornya cukup dekat.
  const terbaik = urut[0].skor;
  return urut
    .filter((c, i) => i === 0 || (i === 1 && c.skor >= Math.max(2, terbaik * 0.6)))
    .map((c) => c.id);
}

export async function petakanSoalModul(
  idModul: number,
  ulang = false,
): Promise<{ dipetakan: number; tanpaPemetaan: number }> {
  const { data: chunkRows, error: chunkErr } = await supabaseAdmin
    .from("materi_chunk")
    .select("id_chunk, judul, isi")
    .eq("id_modul", idModul)
    .order("urutan", { ascending: true });
  if (chunkErr) throw chunkErr;

  const chunks = (chunkRows ?? []) as ChunkRow[];
  if (chunks.length === 0) return { dipetakan: 0, tanpaPemetaan: 0 };

  const { data: soalRows, error: soalErr } = await supabaseAdmin
    .from("soal")
    .select("id_soal, soal")
    .eq("id_modul", idModul);
  if (soalErr) throw soalErr;

  let soalList = (soalRows ?? []) as { id_soal: number; soal: string }[];
  if (soalList.length === 0) return { dipetakan: 0, tanpaPemetaan: 0 };

  if (!ulang) {
    const { data: sudah, error: sudahErr } = await supabaseAdmin
      .from("soal_chunk")
      .select("id_soal")
      .in("id_soal", soalList.map((s) => s.id_soal));
    if (sudahErr) throw sudahErr;
    const sudahSet = new Set((sudah ?? []).map((r) => r.id_soal as number));
    soalList = soalList.filter((s) => !sudahSet.has(s.id_soal));
  }
  if (soalList.length === 0) return { dipetakan: 0, tanpaPemetaan: 0 };

  const { data: kunci } = await supabaseAdmin
    .from("jawaban")
    .select("id_soal, jawaban")
    .in("id_soal", soalList.map((s) => s.id_soal))
    .eq("jawaban_benar", true);
  const kunciMap = new Map((kunci ?? []).map((k) => [k.id_soal as number, String(k.jawaban)]));

  const validChunk = new Set(chunks.map((c) => c.id_chunk));
  const chunkToken = chunks.map((c) => ({
    id_chunk: c.id_chunk,
    token: tokenisasi(`${c.judul} ${c.isi}`),
  }));
  const daftarChunk = chunks
    .map((c) => `[${c.id_chunk}] ${c.judul} :: ${buatPreview(c.isi, 300)}`)
    .join("\n");

  const baris: { id_soal: number; id_chunk: number }[] = [];
  let tanpaPemetaan = 0;

  for (let i = 0; i < soalList.length; i += BATCH_SOAL) {
    const batch = soalList.slice(i, i + BATCH_SOAL);
    const hasilBatch = new Map<number, number[]>();

    // --- Coba AI ---
    try {
      const daftarSoal = batch
        .map((s) => `[${s.id_soal}] ${s.soal}\n   Kunci: ${kunciMap.get(s.id_soal) ?? "-"}`)
        .join("\n");

      const prompt = `Kamu membantu menghubungkan soal kuis dengan potongan materi kuliah.

Potongan materi:
${daftarChunk}

Soal:
${daftarSoal}

Tugas: untuk SETIAP soal, pilih 1 sampai 2 potongan materi yang PALING menjelaskan
konsep yang diuji soal tersebut (agar mahasiswa yang salah bisa belajar ulang di sana).
Gunakan hanya id potongan (angka di dalam kurung siku) dari daftar potongan.

Balas HANYA JSON tanpa teks lain:
{"pemetaan":[{"id_soal":1,"id_chunk":[3,4]}]}`;

      const teks = await panggilGemini(prompt, { temperature: 0.1 });
      const parsed = ambilJson<{ pemetaan?: { id_soal: number; id_chunk: number[] }[] }>(teks);

      for (const p of parsed.pemetaan ?? []) {
        const ids = (Array.isArray(p.id_chunk) ? p.id_chunk : [])
          .map(Number)
          .filter((id) => validChunk.has(id))
          .slice(0, 2);
        if (ids.length > 0) hasilBatch.set(Number(p.id_soal), ids);
      }
    } catch (err) {
      console.warn(
        "[materiChunk] AI gagal memetakan soal, memakai cadangan:",
        err instanceof Error ? err.message.slice(0, 200) : err,
      );
    }

    // --- Cadangan untuk soal yang belum terpetakan ---
    for (const s of batch) {
      let ids = hasilBatch.get(s.id_soal) ?? [];
      if (ids.length === 0) {
        ids = petakanLeksikal(
          { id_soal: s.id_soal, teks: `${s.soal} ${kunciMap.get(s.id_soal) ?? ""}` },
          chunkToken,
        );
      }
      if (ids.length === 0) {
        tanpaPemetaan++;
        continue;
      }
      for (const id of ids) baris.push({ id_soal: s.id_soal, id_chunk: id });
    }
  }

  if (baris.length > 0) {
    const { error: upErr } = await supabaseAdmin
      .from("soal_chunk")
      .upsert(baris, { onConflict: "id_soal,id_chunk", ignoreDuplicates: true });
    if (upErr) throw upErr;
  }

  return { dipetakan: new Set(baris.map((b) => b.id_soal)).size, tanpaPemetaan };
}
