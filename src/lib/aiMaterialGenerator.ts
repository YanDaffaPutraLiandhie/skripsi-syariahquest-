"use server";

import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { generateSubTopikModul } from "@/lib/generateSubTopik";
import { panggilGemini } from "@/lib/gemini";
import {
  getSubTopikModul,
  hitungPerSubTopik,
  subTopikLemah,
} from "@/lib/subTopik";

export type WeakArea = {
  idSubTopik: number;
  judul: string;
  loCode?: string | null;
  keywords?: string | null;
  remedialText?: string | null;
  benar: number;
  total: number;
  persentaseBenar: number;
  soalSalah: SoalSalah[];
};

export type SoalSalah = {
  idSoal: number;
  teksSoal: string;
  jawabanBenar: string;
  jawabanMahasiswa: string;
  idSubTopik: number | null;
};

export type GeneratedMaterial = {
  id: string;
  judul: string;
  tipe: "ringkasan" | "penjelasan" | "contoh_soal" | "tips";
  konten: string;
  idSubTopik: number;
  prioritas: number;
  source?: {
    soal_salah?: string;
    sumber?: string;
    kemiripan?: number;
    topik?: string;
  };
};

export type MaterialGenerationInput = {
  idMahasiswa: number;
  idModul: number;
  passScore: number;
};

export type MaterialGenerationResult = {
  weakAreas: WeakArea[];
  generatedMaterials: GeneratedMaterial[];
  existingMaterials: ExistingMaterial[];
};

export type ExistingMaterial = {
  idRemedial: number;
  judul: string;
  tipe: "teks" | "video" | "dokumen";
  konten: string;
  idSubTopik: number | null;
};

async function fetchWeakAreas(
  idMahasiswa: number,
  idModul: number,
  passScore: number,
): Promise<WeakArea[]> {
  const { data: riwayat, error: riwayatError } = await supabaseAdmin
    .from("riwayat_jawaban_kuis")
    .select("id_soal, id_jawaban, is_benar")
    .eq("id_mahasiswa", idMahasiswa)
    .eq("id_modul", idModul);

  if (riwayatError) throw riwayatError;

  console.log(
    "[fetchWeakAreas] Riwayat count:",
    riwayat?.length,
    "for idMahasiswa:",
    idMahasiswa,
    "idModul:",
    idModul,
  );

  // CATATAN: ini berisi semua percobaan. Kalau tabel punya kolom percobaan
  // (mis. id_attempt), filter hanya percobaan terakhir di query di atas.
  const semuaJawaban = riwayat ?? [];
  const idSoalList = [...new Set(semuaJawaban.map((r) => r.id_soal as number))];

  // Peta soal -> sub-topik dan soal -> teks (satu query, tanpa query di dalam loop)
  const soalKeSubTopik = new Map<number, number | null>();
  const soalTeks = new Map<number, string>();
  if (idSoalList.length > 0) {
    const { data: soalRows, error: soalError } = await supabaseAdmin
      .from("soal")
      .select("id_soal, id_sub_topik, soal")
      .in("id_soal", idSoalList);
    if (soalError) throw soalError;
    for (const s of soalRows ?? []) {
      soalKeSubTopik.set(s.id_soal as number, (s.id_sub_topik as number | null) ?? null);
      soalTeks.set(s.id_soal as number, s.soal as string);
    }
  }

  // Kunci jawaban diambil per soal (bukan dari jawaban yang dipilih mahasiswa)
  const jawabanBenarMap = new Map<number, string>();
  if (idSoalList.length > 0) {
    const { data: kunciRows, error: kunciError } = await supabaseAdmin
      .from("jawaban")
      .select("id_soal, jawaban")
      .in("id_soal", idSoalList)
      .eq("jawaban_benar", true);
    if (kunciError) throw kunciError;
    for (const k of kunciRows ?? []) {
      jawabanBenarMap.set(k.id_soal as number, k.jawaban as string);
    }
  }

  // Jawaban yang dipilih mahasiswa
  const jawabanMahasiswaMap = new Map<number, string>();
  const jawabanIds = [
    ...new Set(semuaJawaban.map((r) => r.id_jawaban as number).filter(Boolean)),
  ];
  if (jawabanIds.length > 0) {
    const { data: jawabanRows, error: jawabanError } = await supabaseAdmin
      .from("jawaban")
      .select("id_jawaban, jawaban")
      .in("id_jawaban", jawabanIds);
    if (jawabanError) throw jawabanError;
    for (const j of jawabanRows ?? []) {
      jawabanMahasiswaMap.set(j.id_jawaban as number, j.jawaban as string);
    }
  }

  const buatSoalSalah = (r: (typeof semuaJawaban)[number]): SoalSalah => ({
    idSoal: r.id_soal as number,
    teksSoal: soalTeks.get(r.id_soal as number) ?? "Soal tidak ditemukan",
    jawabanBenar: jawabanBenarMap.get(r.id_soal as number) ?? "Tidak diketahui",
    jawabanMahasiswa:
      jawabanMahasiswaMap.get(r.id_jawaban as number) ?? "Tidak diketahui",
    idSubTopik: soalKeSubTopik.get(r.id_soal as number) ?? null,
  });

  const daftarSubTopik = await getSubTopikModul(idModul);

  // Ambil mastery probability dari konsep_mahasiswa (sumber yang sama dengan remedial.ts)
  const { data: konsepRows, error: konsepErr } = await supabaseAdmin
    .from("konsep_mahasiswa")
    .select("id_sub_topik, tingkat_pemahaman, total_jawaban, total_benar")
    .eq("id_mahasiswa", idMahasiswa)
    .eq("id_modul", idModul);
  if (konsepErr) console.error("[fetchWeakAreas] Gagal ambil konsep_mahasiswa:", konsepErr);
  const masteryBySubTopik = new Map<number, number>();
  for (const k of konsepRows ?? []) {
    masteryBySubTopik.set(k.id_sub_topik as number, Number(k.tingkat_pemahaman ?? 0.1));
  }

  const hasilSubTopik = hitungPerSubTopik(
    semuaJawaban.map((r) => ({
      id_sub_topik: soalKeSubTopik.get(r.id_soal as number) ?? null,
      is_benar: Boolean(r.is_benar),
    })),
    daftarSubTopik,
  );
  // Gabungkan masteryProbability dari BKT (sama seperti remedial.ts)
  const hasilDenganMastery = daftarSubTopik.map((subTopik) => {
    const latest = hasilSubTopik.find((h) => h.id_sub_topik === subTopik.id_sub_topik);
    const mastery = masteryBySubTopik.get(subTopik.id_sub_topik);
    return {
      id_sub_topik: subTopik.id_sub_topik,
      judul: subTopik.judul,
      benar: latest?.benar ?? 0,
      total: latest?.total ?? 0,
      masteryProbability:
        mastery !== undefined ? mastery : undefined,
      remedialText: subTopik.remedial_text ?? null,
    };
  });
  const lemah = subTopikLemah(hasilDenganMastery, passScore);

  console.log(
    "[fetchWeakAreas] Sub-topik lemah:",
    lemah.map((l) => ({ id: l.id_sub_topik, judul: l.judul, benar: l.benar, total: l.total })),
  );

  const weakAreas: WeakArea[] = [];

  for (const l of lemah) {
    const soalSalah = semuaJawaban
      .filter(
        (r) =>
          !r.is_benar &&
          (soalKeSubTopik.get(r.id_soal as number) ?? null) === l.id_sub_topik,
      )
      .map(buatSoalSalah);

    const subTopik = daftarSubTopik.find(
      (item) => item.id_sub_topik === l.id_sub_topik,
    );
    weakAreas.push({
      idSubTopik: l.id_sub_topik,
      judul: l.judul,
      loCode: subTopik?.lo_code ?? null,
      keywords: subTopik?.keywords ?? null,
      remedialText: l.remedialText ?? null,
      benar: l.benar,
      total: l.total,
      persentaseBenar: l.total > 0 ? Math.round((l.benar / l.total) * 100) : 0,
      soalSalah,
    });
  }

  // Cadangan: kalau tidak ada sub-topik lemah terdeteksi tapi nilai keseluruhan
  // di bawah batas lulus, buat satu area lemah umum untuk seluruh modul.
  if (weakAreas.length === 0 && semuaJawaban.length > 0) {
    const total = semuaJawaban.length;
    const salah = semuaJawaban.filter((r) => !r.is_benar);
    const benar = total - salah.length;
    const persen = Math.round((benar / total) * 100);

    if (persen < passScore) {
      console.log("[fetchWeakAreas] Pakai cadangan 'Materi Umum Modul'");
      weakAreas.push({
        idSubTopik: 0,
        judul: "Materi Umum Modul",
        benar,
        total,
        persentaseBenar: persen,
        soalSalah: salah.map(buatSoalSalah),
      });
    }
  }

  return weakAreas;
}

async function fetchExistingMaterials(idModul: number): Promise<ExistingMaterial[]> {
  const { data, error } = await supabaseAdmin
    .from("modul_remedial")
    .select("id_remedial, judul, tipe, konten, id_sub_topik")
    .eq("id_modul", idModul)
    .is("id_mahasiswa", null) // hanya materi buatan dosen, bukan materi AI per mahasiswa
    .order("urutan", { ascending: true });

  if (error) throw error;
  return (data ?? []).map((m) => ({
    idRemedial: m.id_remedial,
    judul: m.judul,
    tipe: m.tipe,
    konten: m.konten,
    idSubTopik: m.id_sub_topik,
  })) as ExistingMaterial[];
}

async function fetchModuleContext(idModul: number): Promise<{
  namaModul: string;
  teksMateri: string;
  videoUrl: string | null;
  dokumenPendukung: string | null;
} | null> {
  const { data, error } = await supabaseAdmin
    .from("modul")
    .select("nama_modul, teks_materi, video_url, dokumen_pendukung")
    .eq("id_modul", idModul)
    .single();

  if (error || !data) return null;
  return {
    namaModul: data.nama_modul,
    teksMateri: data.teks_materi,
    videoUrl: data.video_url,
    dokumenPendukung: data.dokumen_pendukung,
  };
}

function generateRuleBasedMaterials(
  weakAreas: WeakArea[],
  _existingMaterials: ExistingMaterial[],
  moduleContext: Awaited<ReturnType<typeof fetchModuleContext>>,
): GeneratedMaterial[] {
  const materials: GeneratedMaterial[] = [];
  let materialId = 0;

  for (const area of weakAreas) {
    materialId++;
    const narasiSoalSalah = area.soalSalah
      .map(
        (s) =>
          `Soal "${s.teksSoal}" yang kamu jawab dengan "${s.jawabanMahasiswa}" masih kurang tepat. Prinsip yang benar untuk kasus ini adalah "${s.jawabanBenar}", yang mengajarkan bahwa berdasarkan kaidah fikih muamalah terkait sub-topik "${area.judul}" prinsip tersebut wajib dipenuhi agar transaksi syariah sah dan berkeberkahan. Kesalahan yang sering terjadi adalah memahami secara parsial tanpa memperhatikan seluruh rukun dan syarat keabsahan akad.`,
      )
      .join(" ");
    materials.push({
      id: `gen-${materialId}`,
      judul: `Materi Penguatan: ${area.judul}`,
      tipe: "penjelasan",
      konten: `### 1. Konsep Pokok & Pengertian\n\n${area.remedialText || `Sub-topik **"${area.judul}"** merupakan kompetensi inti yang perlu kamu telaah kembali dengan merujuk materi resmi modul.`}\n\n### 2. Analisis Soal yang Salah & Pemahaman yang Benar\n${narasiSoalSalah}\n\n### 3. Poin Penting\nGunakan materi resmi pada Learning Object dan modul sebagai acuan untuk meninjau kembali konsep ini sebelum mengulangi kuis.`,
      idSubTopik: area.idSubTopik,
      prioritas: 1,
    });
  }

  console.log("[generateRuleBasedMaterials] Generated materials count:", materials.length);
  return materials;
}

const TIPE_VALID = ["ringkasan", "penjelasan", "contoh_soal", "tips"] as const;

async function generateWithLLM(
  weakAreas: WeakArea[],
  moduleContext: Awaited<ReturnType<typeof fetchModuleContext>>,
  existingMaterials: ExistingMaterial[],
): Promise<GeneratedMaterial[]> {
  if (!process.env.GEMINI_API_KEY || weakAreas.length === 0) return [];

  try {
    const prompt = `Sebagai AI tutor akademik pembelajaran Syariah, buatkan satu materi remedial yang mendalam, terstruktur, dan interaktif untuk setiap sub-topik yang diberikan. Tujuannya adalah memperkuat pemahaman konsep berdasarkan soal yang salah dikerjakan mahasiswa.

Modul: ${moduleContext?.namaModul ?? "Tidak diketahui"}
Materi modul acuan: ${moduleContext?.teksMateri?.substring(0, 3000) ?? "Tidak tersedia"}

Learning Object dan materi remedial resmi dari database untuk setiap area lemah:
${weakAreas.map((area) => {
  const officialMaterials = existingMaterials.filter(
    (material) => material.idSubTopik === area.idSubTopik || material.idSubTopik === null,
  );
  return `- idSubTopik: ${area.idSubTopik}\n  LO: ${area.loCode ?? area.judul}\n  Kata kunci: ${area.keywords ?? "Tidak tersedia"}\n  Ringkasan LO resmi: ${area.remedialText ?? "Tidak tersedia"}\n  Materi remedial resmi database: ${officialMaterials.map((material) => `${material.judul}: ${material.konten}`).join("\n  ") || "Tidak tersedia"}\n  Penguasaan: ${area.benar}/${area.total} benar (${area.persentaseBenar}%)`;
}).join("\n")}

Data soal yang salah mahasiswa (termasuk jawaban yang dipilih dan alasan yang benar untuk membimbing pemahaman):
${weakAreas
  .map(
    (a) =>
      `Sub-topik: ${a.judul}\n` +
      a.soalSalah
        .map(
          (s) =>
            `  - Soal: ${s.teksSoal}\n    Jawaban mahasiswa: ${s.jawabanMahasiswa}\n    Prinsip yang benar untuk kasus ini: ${s.jawabanBenar}\n`,
        )
        .join(""),
  )
  .join("\n")}

INSTRUKSI PENTING FORMAT TAMPILAN:
- Gunakan Learning Object, materi resmi database, dan materi modul sebagai sumber utama. AI bertugas menjelaskan ulang dan memberi contoh; jangan mengarang dalil atau konsep yang tidak didukung sumber.
- Buat tepat satu materi untuk setiap idSubTopik yang diberikan dan cantumkan idSubTopik yang sesuai.
- Kemas materi dalam bentuk kalimat naratif yang mudah dibaca, hindari daftar terstruktur yang terlalu kaku.
- Untuk SETIAP soal yang salah, tuliskan dalam bentuk kalimat yang natural:
  1. Sebutkan soal yang salah dalam kalimat
  2. Sebutkan jawaban yang dipilih mahasiswa dan jelaskan mengapa kurang tepat dalam kalimat
  3. Sebutkan prinsip yang benar untuk kasus tersebut dalam bentuk kalimat penuh (jangan sebut secara terstruktur atau label "JAWABAN BENAR", sampaikan sebagai bagian dari penjelasan konsep)
  4. Jelaskan alasan mengapa prinsip tersebut adalah yang benar berdasarkan kaidah fikih muamalah dalam kalimat
  5. Jelaskan mengapa jawaban mahasiswa salah dan kesalahan umum yang perlu dihindari dalam kalimat
- JANGAN menampilkan kunci jawaban secara mentah atau terstruktur. Sertakan jawaban yang benar secara tersirat dalam kalimat penjelasan, sehingga mahasiswa memahami konsep bukan sekadar menghafal jawaban.
- Gunakan struktur Markdown sederhana dengan judul paragraf:
  1. "### 1. Definisi & Konsep Pokok" - jelaskan inti konsep dengan kalimat naratif dan istilah kunci ditebalkan
  2. "> 📜 **Rujukan Dalil / Kaidah Fiqih:** [ayat Al-Qur'an, Hadits, atau Kaidah Fikih terkait beserta artinya]"
  3. "### 2. Analisis Soal yang Salah & Pemahaman yang Benar" - tuliskan setiap soal salah dalam bentuk kalimat naratif (poin 1-5 di atas)
  4. "### 3. Ketentuan & Rukun Penting" - tuliskan dalam kalimat, boleh disertai bullet sederhana
  5. "💡 **Contoh Kasus Nyata:** [contoh penerapan muamalah sehari-hari yang konkret]"
  6. "⚠️ **Poin Kritis / Perhatian:** [kekeliruan umum yang sering terjadi]"
- Hindari format tabel, daftar angka terstruktur, atau label "JAWABAN BENAR" yang terlihat seperti kunci jawaban mentah. Sampaikan dalam bentuk pembicara tutor kepada siswa.
- Fokuskan pada penguasaan konsep yang benar melalui kalimat-kalimat penjelasan.

Balas HANYA JSON tanpa teks lain dengan format:
{"materials":[{"judul":"Remedial: [Judul Sub-topik]","tipe":"penjelasan","konten":"...","idSubTopik":1}]}`;

    const text = await panggilGemini(prompt, {
      system:
        "Kamu adalah AI tutor pembelajaran Islam yang membantu mahasiswa memahami materi Syariah. " +
        "Sampaikan jawaban dan penjelasan untuk setiap soal yang salah dalam bentuk kalimat naratif yang natural, hindari daftar terstruktur atau label 'JAWABAN BENAR'. " +
        "JANGAN tunjukkan kunci jawaban secara mentah. Sertakan jawaban yang benar secara tersirat dalam kalimat penjelasan, sehingga mahasiswa memahami konsep, bukan menghafal jawaban mentah. " +
        "Tujuanmu adalah mendorong mahasiswa memahami konsep melalui kalimat penjelasan.",
      temperature: 0.5,
    });

    const awal = text.indexOf("{");
    const akhir = text.lastIndexOf("}");
    if (awal === -1 || akhir === -1) throw new Error("Respons LLM bukan JSON");

    const parsed = JSON.parse(text.slice(awal, akhir + 1));
    const mentah: unknown[] = Array.isArray(parsed) ? parsed : parsed.materials ?? [];

    const idValid = new Set(weakAreas.map((a) => a.idSubTopik));
    const hasil: GeneratedMaterial[] = [];

    mentah.forEach((raw, i) => {
      const m = raw as Partial<GeneratedMaterial>;
      if (!m.judul || !m.konten) return;
      const tipe = TIPE_VALID.includes(m.tipe as (typeof TIPE_VALID)[number])
        ? (m.tipe as GeneratedMaterial["tipe"])
        : "penjelasan";
      const requestedId = Number(m.idSubTopik);
      const area =
        (idValid.has(requestedId)
          ? weakAreas.find((weakArea) => weakArea.idSubTopik === requestedId)
          : undefined) ?? weakAreas[i] ?? weakAreas[0];
      const idSubTopik = area.idSubTopik;

      hasil.push({
        id: `llm-${i + 1}`,
        judul: String(m.judul),
        tipe,
        konten: String(m.konten),
        idSubTopik,
        prioritas: 1,
        source: {
          sumber: "ai",
          topik: area.loCode ?? area.judul,
        },
      });
    });

    console.log("[generateWithLLM] Materi dari LLM:", hasil.length);
    return hasil;
  } catch (error) {
    console.error("LLM generation failed:", error);
    return [];
  }
}

async function generateWithPythonRAG(
  weakAreas: WeakArea[],
): Promise<GeneratedMaterial[]> {
  const soalSalahList = weakAreas.flatMap((w) => w.soalSalah.map((s) => s.teksSoal));
  if (soalSalahList.length === 0) return [];

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);

    const res = await fetch("http://127.0.0.1:8000/api/remedial", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ soal: soalSalahList.slice(0, 5), threshold: 70 }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) return [];
    const data = await res.json();
    type DetailItem = { soal: string; sumber: string; judul: string; topik: string; kemiripan: number; konten?: string };
    const detail: DetailItem[] = data.detail_rekomendasi ?? [];
    const hasil: GeneratedMaterial[] = [];

    detail.forEach((d, i) => {
      const weak = weakAreas.find((w) => w.soalSalah.some((s) => s.teksSoal === d.soal)) ?? weakAreas[0];
      hasil.push({
        id: `rag-${i + 1}`,
        judul: d.sumber === "database" ? `Materi Modul: ${d.judul}` : `Penjelasan Konsep: ${d.judul}`,
        tipe: "penjelasan",
        konten: d.konten || `### ${d.judul}\n\nTopik: ${d.topik}\n\n${data.isi_pembelajaran}`,
        idSubTopik: weak ? weak.idSubTopik : 0,
        prioritas: d.sumber === "database" ? 1 : 2,
        source: {
          soal_salah: d.soal,
          sumber: d.sumber,
          kemiripan: d.kemiripan,
          topik: d.topik,
        },
      });
    });

    if (hasil.length > 0) {
      console.log("[generateWithPythonRAG] Menggunakan hasil dari Python vecs RAG:", hasil.length);
      return hasil;
    }
  } catch {
    // Python service offline, lewati tanpa error
  }

  return [];
}

export async function generateLearningMaterials(
  input: MaterialGenerationInput,
): Promise<MaterialGenerationResult> {
  // 1. Pastikan soal punya sub-topik (aman dipanggil berulang)
  await generateSubTopikModul(input.idModul).catch((e) =>
    console.error("generateSubTopikModul gagal:", e),
  );

  // 2. Ambil data; satu kegagalan tidak boleh menjatuhkan semuanya
  const moduleContext = await fetchModuleContext(input.idModul);

  const [weakAreas, existingMaterials] = await Promise.all([
    fetchWeakAreas(input.idMahasiswa, input.idModul, input.passScore).catch((e) => {
      console.error("fetchWeakAreas gagal:", e);
      return [] as WeakArea[];
    }),
    fetchExistingMaterials(input.idModul).catch((e) => {
      console.error("fetchExistingMaterials gagal:", e);
      return [] as ExistingMaterial[];
    }),
  ]);

  // 3. Gabungkan referensi RAG database dengan penjelasan AI yang memakai
  //    Learning Object dan materi resmi modul sebagai konteks.
  const [ragMaterials, llmMaterials] = await Promise.all([
    generateWithPythonRAG(weakAreas),
    generateWithLLM(weakAreas, moduleContext, existingMaterials),
  ]);
  const databaseMaterials = ragMaterials.filter(
    (material) => material.source?.sumber === "database",
  );
  const ragAiMaterials = ragMaterials.filter(
    (material) => material.source?.sumber !== "database",
  );
  const generatedMaterials =
    databaseMaterials.length > 0 || llmMaterials.length > 0
      ? [...databaseMaterials, ...llmMaterials]
      : ragAiMaterials.length > 0
        ? ragAiMaterials
        : generateRuleBasedMaterials(weakAreas, existingMaterials, moduleContext);

  return {
    weakAreas,
    generatedMaterials,
    existingMaterials,
  };
}