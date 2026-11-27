// lib/materiChunkUtil.ts
// Fungsi murni (tanpa database / AI) untuk memecah materi dosen menjadi potongan (chunk)
// dan untuk pencocokan kata sederhana (cadangan jika AI gagal / kuota habis).

export type ChunkDraft = { judul: string; isi: string };

export const MIN_CHUNK = 250; // potongan lebih pendek dari ini akan digabung
export const MAX_CHUNK = 1100; // potongan lebih panjang dari ini akan dipecah
export const MAX_CHUNK_PER_MODUL = 60;

function buatJudul(isi: string): string {
  const barisPertama = isi.split("\n")[0].trim();
  const bersih = barisPertama.replace(/^[#*\-\d.)\s]+/, "").trim();
  if (bersih && bersih.length <= 80 && !/[.!?:]$/.test(bersih)) return bersih;

  const kata = isi.replace(/\s+/g, " ").trim().split(" ").slice(0, 6).join(" ");
  return `${kata}…`;
}

/**
 * Pecah teks materi menjadi potongan 250-1100 karakter.
 * Batas potongan: baris kosong (paragraf), lalu batas kalimat untuk paragraf panjang.
 * Heading pendek otomatis menempel ke paragraf sesudahnya.
 */
export function bagiMateriMenjadiChunk(teks: string): ChunkDraft[] {
  const bersih = teks
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .trim();
  if (!bersih) return [];

  // 1. Pisah per paragraf; jika materi tidak memakai baris kosong, pisah per baris
  let blok = bersih
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);
  if (blok.length < 3) {
    blok = bersih
      .split("\n")
      .map((b) => b.trim())
      .filter(Boolean);
  }

  // 2. Pecah paragraf yang terlalu panjang pada batas kalimat
  const potongan: string[] = [];
  for (const b of blok) {
    if (b.length <= MAX_CHUNK) {
      potongan.push(b);
      continue;
    }
    const kalimat = b.match(/[^.!?\n]+[.!?]*\s*/g) ?? [b];
    let cur = "";
    for (const k of kalimat) {
      if (cur && (cur + k).length > MAX_CHUNK) {
        potongan.push(cur.trim());
        cur = "";
      }
      cur += k;
    }
    if (cur.trim()) potongan.push(cur.trim());
  }

  // 3a. Judul bagian (baris pendek tanpa tanda baca akhir) menempel ke paragraf SESUDAHNYA
  //     dan menjadi batas keras: potongan berjudul tidak digabung ke potongan sebelumnya.
  const denganJudul: { teks: string; berjudul: boolean }[] = [];
  let carry = "";
  for (const p of potongan) {
    const adalahJudul =
      p.length <= 80 && !p.includes("\n") && !/[.!?,;:]$/.test(p);
    if (adalahJudul) {
      carry = carry ? `${carry}\n${p}` : p;
      continue;
    }
    denganJudul.push({ teks: carry ? `${carry}\n\n${p}` : p, berjudul: carry !== "" });
    carry = "";
  }
  if (carry) {
    if (denganJudul.length) denganJudul[denganJudul.length - 1].teks += `\n\n${carry}`;
    else denganJudul.push({ teks: carry, berjudul: true });
  }

  // 3b. Gabungkan potongan yang terlalu pendek (hanya di dalam bagian yang sama)
  const gabung: string[] = [];
  let buf = "";
  for (const item of denganJudul) {
    if (!buf) {
      buf = item.teks;
      continue;
    }
    const gabungan = (buf + "\n\n" + item.teks).length;
    const muatBiasa = buf.length < MIN_CHUNK && gabungan <= MAX_CHUNK;
    const sisaKecil = item.teks.length < MIN_CHUNK / 2 && gabungan <= MAX_CHUNK * 1.25;
    if (!item.berjudul && (muatBiasa || sisaKecil)) {
      buf += "\n\n" + item.teks;
    } else {
      gabung.push(buf);
      buf = item.teks;
    }
  }
  if (buf) gabung.push(buf);

  // 4. Batasi jumlah potongan dengan menggabung pasangan berdekatan (tidak ada materi yang dibuang)
  while (gabung.length > MAX_CHUNK_PER_MODUL) {
    const ringkas: string[] = [];
    for (let i = 0; i < gabung.length; i += 2) {
      ringkas.push(gabung[i + 1] ? `${gabung[i]}\n\n${gabung[i + 1]}` : gabung[i]);
    }
    gabung.splice(0, gabung.length, ...ringkas);
  }

  return gabung.map((isi) => ({ judul: buatJudul(isi), isi }));
}

// ---------------------------------------------------------------------
// Pencocokan kata sederhana (cadangan tanpa AI)
// ---------------------------------------------------------------------

const STOP = new Set([
  "yang", "dan", "atau", "dengan", "untuk", "dari", "pada", "dalam", "adalah", "ini", "itu",
  "juga", "akan", "dapat", "oleh", "para", "kepada", "sebagai", "tidak", "bukan", "agar",
  "karena", "serta", "saat", "ketika", "maka", "lebih", "antara", "sebuah", "suatu", "bahwa",
  "mereka", "terhadap", "tersebut", "berikut", "manakah", "berikut", "benar", "salah",
]);

export function tokenisasi(teks: string): Set<string> {
  return new Set(
    teks
      .toLowerCase()
      .replace(/[^a-z0-9\u00c0-\u024f\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 3 && !STOP.has(t)),
  );
}

export function skorKemiripan(a: Set<string>, b: Set<string>): number {
  let n = 0;
  for (const t of a) if (b.has(t)) n++;
  return n;
}

export function buatPreview(isi: string, panjang = 300): string {
  const rapat = isi.replace(/\s+/g, " ").trim();
  return rapat.length <= panjang ? rapat : `${rapat.slice(0, panjang)}…`;
}

export function ambilJson<T>(teks: string): T {
  const awal = teks.indexOf("{");
  const akhir = teks.lastIndexOf("}");
  if (awal === -1 || akhir === -1 || akhir < awal) {
    throw new Error("Respons AI bukan JSON");
  }
  return JSON.parse(teks.slice(awal, akhir + 1)) as T;
}