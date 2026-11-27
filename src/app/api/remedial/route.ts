import { NextRequest, NextResponse } from "next/server";
import { panggilGemini } from "@/lib/gemini";

/**
 * API Route: /api/remedial
 * Menerima daftar soal salah dan mengembalikan modul remedial hybrid.
 * 
 * Alur:
 * 1. Coba hubungi Python RAG Engine (http://127.0.0.1:8000/api/remedial) jika sedang aktif.
 * 2. Jika Python RAG aktif, gunakan hasil pencarian Cosine Similarity vecs + Gemini fallback dari Python.
 * 3. Jika Python RAG tidak aktif (offline), fallback secara otomatis ke Gemini AI bawaan Next.js.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { soal, threshold = 70 } = body as { soal: string[]; threshold?: number };

    if (!soal || !Array.isArray(soal) || soal.length === 0) {
      return NextResponse.json(
        { error: "Parameter 'soal' (array teks soal yang salah) diperlukan." },
        { status: 400 }
      );
    }

    // 1. Coba hubungi Python RAG Server (Remedial.py --serve)
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500); // 3.5 detik timeout

      const pythonRes = await fetch("http://127.0.0.1:8000/api/remedial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ soal, threshold }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (pythonRes.ok) {
        const pythonData = await pythonRes.json();
        return NextResponse.json({
          ...pythonData,
          engine: "python_vecs_rag",
        });
      }
    } catch {
      // Python engine offline / timeout, lanjut ke fallback Next.js internal
      console.log("[/api/remedial] Python RAG engine offline, beralih ke Next.js Gemini fallback.");
    }

    // 2. Fallback Langsung Menggunakan Gemini AI
    //    Semua soal digabung menjadi SATU materi utuh (tanpa sub-bab), supaya
    //    mahasiswa membaca satu bahan remedial yang mengalir, bukan bertumpuk.
    const daftarSoal = soal.map((q, i) => `${i + 1}. ${q}`).join("\n");
    const detailRekomendasi = soal.map((pertanyaan) => ({
      soal: pertanyaan,
      sumber: "gemini_native_ai" as const,
      kemiripan: 0,
      judul: `Remedial: ${pertanyaan.slice(0, 45)}...`,
      topik: "Ekstensi AI",
    }));

    const prompt = `Anda adalah dosen dan ahli Fikih Muamalah / Ekonomi Syariah.
Seorang mahasiswa salah menjawab pertanyaan kuis berikut:
${daftarSoal}

Susun SATU materi remedial yang utuh dan mengalir untuk semua pertanyaan di atas.

Aturan penulisan (penting):
- Jangan membuat sub-bab, judul bertingkat, atau bagian per pertanyaan. Tulis sebagai satu bahan bacaan yang menyambung.
- Jangan memakai heading markdown (#, ##, ###) dan jangan memakai pemisah garis (---).
- Gunakan paragraf mengalir. Boleh memakai penomoran 1., 2., 3. atau tanda "-" untuk daftar singkat di dalam paragraf.
- Bahas berurutan: pengertian/konsep yang benar → dalil atau kaidah fikih yang relevan → penerapan pada kasus nyata.
- Bahasa Indonesia yang jelas, akademis, ramah, dan mudah dipahami mahasiswa.
- Panjang wajar: sekitar 350-600 kata.`;

    let isiPembelajaran: string;
    try {
      isiPembelajaran = await panggilGemini(prompt, {
        system:
          "Kamu adalah tutor akademik syariah yang ramah, mendidik, dan berbasis prinsip Islam moderat. Selalu menulis satu materi utuh tanpa sub-bab.",
        temperature: 0.4,
      });
    } catch (geminiError) {
      console.error("Gemini call error:", geminiError);
      isiPembelajaran = soal
        .map(
          (pertanyaan) =>
            `Pastikan Anda mengkaji kembali ketentuan rukun, syarat, dan kaidah fikih terkait pertanyaan berikut.\n\n"${pertanyaan}"\n\nTinjau kembali materi modul utama untuk memastikan pemahaman Anda sudah utuh sebelum mengerjakan kuis ulang.`,
        )
        .join("\n\n");
    }

    return NextResponse.json({
      judul_halaman: "Materi Remedial Terpadu",
      isi_pembelajaran: isiPembelajaran,
      topik_terkait: ["Fikih Syariah", "Ekstensi AI"],
      detail_rekomendasi: detailRekomendasi,
      engine: "nextjs_gemini_fallback",
    });

  } catch (error) {
    console.error("Error in /api/remedial:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat membuat materi remedial.", detail: String(error) },
      { status: 500 }
    );
  }
}
