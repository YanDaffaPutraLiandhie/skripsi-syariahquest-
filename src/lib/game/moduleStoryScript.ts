/**
 * moduleStoryScript.ts
 * Mendefinisikan storyline cerita yang terhubung antar modul Syariah Quest.
 *
 * Alur Cerita Utama:
 * - Modul 1: Aisyah memperkenalkan diri di Study Lounge & Library → pengenalan dasar keuangan syariah
 * - Modul 2: Ahmad datang ke Kantor Konsultasi untuk belajar tentang akad jual beli
 * - Modul 3: Mas Dimas mencari panduan investasi syariah di Bank Syariah Amanah
 * - Modul 4: Bu Halimah (pemilik UMKM) konsultasi tentang pembiayaan mudharabah
 * - Modul 5: Pak Hasan bertanya soal transaksi pasar yang halal
 * - Modul 6+: lanjutan cerita world building ekonomi syariah
 */

import type { CharacterId } from "./characterRegistry";

export type ModuleArc = {
  /** Nama chapter untuk ditampilkan di top bar */
  chapterTitle: string;
  /** Sub-judul misi */
  missionSubtitle: string;
  /** Path background scene yang sesuai tema */
  background: string;
  /** ID karakter klien yang hadir di sisi kiri layar */
  clientCharacterId: CharacterId;
  /** Label nama klien di name tag */
  clientName: string;
  /** Teks narasi / intro cerita (sebelum kuis dimulai) */
  introNarration: string;
  /** Teks yang diucapkan mentor saat intro */
  mentorIntroText: string;
  /** Teks yang diucapkan klien saat menyapa konsultan */
  clientGreeting: string;
  /** Template kasusKlien per soal — gunakan {pertanyaan} sebagai placeholder */
  caseContextTemplate: string;
  /** Tombol CTA untuk mulai konsultasi */
  ctaLabel: string;
  /** Pesan selamat saat lulus */
  successMessage: string;
  /** Pesan saat gagal */
  failMessage: string;
  /**
   * Narasi latar per kasus (opsional). Ditampilkan sebagai teks narator
   * sebelum klien mengajukan pertanyaannya. Gunakan indeks 0, 1, 2, …
   * sesuai urutan soal; jika tidak ada maka dialog langsung ke soal.
   */
  caseNarrations?: string[];
  /**
   * Karakter tambahan (bukan klien utama, bukan mentor) yang muncul di
   * panggung sebagai figuran/latar — cocok untuk adegan kelas, masjid,
   * atau tempat ramai. Karakter ini ditampilkan sedikit lebih kecil/redup
   * di belakang klien utama.
   */
  extraCharacters?: { characterId: CharacterId; name: string }[];
};

/**
 * Mapping id_modul → ModuleArc cerita.
 * Semua modul di luar mapping ini akan dapat default arc.
 */
export const MODULE_STORY_ARCS: Record<number, ModuleArc> = {
  // =====================================================================
  // MODUL 1: Pengenalan Keuangan Syariah
  // Scene: Study Lounge & Library Kampus Madani
  // Karakter: Aisyah memperkenalkan diri kepada Ahmad (mahasiswa baru)
  // =====================================================================
  1: {
    chapterTitle: "Bab 1 · Awal Sebuah Perjalanan",
    missionSubtitle: "Perkenalan di Study Lounge Kampus Madani",
    background: "/game/scene-3.jpg",
    clientCharacterId: "student_male",
    clientName: "Ahmad (Mahasiswa Baru)",
    introNarration:
      "Di Study Lounge Kampus Madani, seorang mahasiswa baru bernama Ahmad sedang kebingungan mempelajari konsep dasar keuangan syariah untuk ujian besok.",
    mentorIntroText:
      "Assalamu'alaikum! Saya Aisyah, konsultan keuangan syariah Kampus Madani. Hari ini kita akan belajar bersama tentang prinsip-prinsip dasar ekonomi Islam. Siap menerima tantangan pertamamu?",
    clientGreeting:
      "Wa'alaikumsalam, Kak Aisyah! Saya Ahmad, mahasiswa baru. Tolong bantu saya memahami dasar-dasar keuangan syariah ya, saya masih bingung sekali!",
    caseContextTemplate:
      "Ahmad membuka buku catatan dan bertanya kepada Aisyah:",
    ctaLabel: "Mulai Belajar Bersama Ahmad →",
    successMessage:
      "Masya Allah Ahmad! Pemahamanmu tentang dasar keuangan syariah sudah sangat bagus. Kita siap melanjutkan ke materi berikutnya!",
    failMessage:
      "Jangan khawatir Ahmad, belajar itu butuh proses. Mari kita ulangi materi yang belum dikuasai terlebih dahulu.",
    caseNarrations: [
      "Ahmad membuka buku catatan usangnya. Matanya berbinar penuh semangat ingin memahami prinsip pertama ekonomi Islam.",
      "Aisyah tersenyum, menjelaskan bahwa setiap transaksi dalam Islam harus bebas dari unsur yang merugikan salah satu pihak.",
      "Ahmad mengangguk pelan, lalu mengajukan pertanyaan berikutnya yang sudah lama mengganjal pikirannya.",
    ],
    extraCharacters: [
      { characterId: "student_female", name: "Siti (Mahasiswi)" },
    ],
  },

  // =====================================================================
  // MODUL 2: Akad & Transaksi Muamalah
  // Scene: Kantor Konsultasi (Nuansa Formal)
  // Karakter: Ahmad kembali dengan pertanyaan lebih mendalam tentang akad
  // =====================================================================
  2: {
    chapterTitle: "Bab 2 · Rahasia di Balik Akad",
    missionSubtitle: "Sesi Konsultasi Akad Muamalah",
    background: "/game/scene-6.jpg",
    clientCharacterId: "student_male",
    clientName: "Ahmad (Mahasiswa)",
    introNarration:
      "Dua minggu berlalu. Ahmad kembali menemui Aisyah di Kantor Konsultasi — kali ini dengan segudang pertanyaan tentang akad-akad muamalah setelah membaca kitab fiqih.",
    mentorIntroText:
      "Senang sekali Ahmad datang lagi! Sepertinya kamu sudah mulai mendalami fiqih muamalah ya? Baik, hari ini kita akan membahas berbagai jenis akad dan syarat keabsahannya. Ini fondasi penting untuk memahami transaksi keuangan syariah.",
    clientGreeting:
      "Kak Aisyah, saya sudah baca beberapa buku tentang akad muamalah. Tapi masih ada yang membingungkan. Boleh saya konsultasi lebih lanjut?",
    caseContextTemplate:
      "Ahmad menyerahkan catatan pertanyaannya kepada Aisyah:",
    ctaLabel: "Mulai Sesi Konsultasi Akad →",
    successMessage:
      "Alhamdulillah! Analisismu tentang akad-akad muamalah sudah sangat tepat. Kamu makin siap menjadi konsultan syariah handal!",
    failMessage:
      "Tidak apa-apa, akad memang kompleks. Mari kita review kembali syarat dan rukun-rukun pentingnya.",
    caseNarrations: [
      "Dua minggu berlalu. Ahmad datang kembali membawa tumpukan catatan penuh tanda tanya.",
      "Aisyah membuka kitab fiqih muamalah, menjelaskan bahwa setiap akad memerlukan rukun dan syarat yang terpenuhi.",
      "Ahmad menyimak serius, menyadari betapa detailnya ilmu yang harus dikuasai seorang konsultan syariah.",
    ],
    extraCharacters: [
      { characterId: "student_female", name: "Siti (Rekan Belajar)" },
    ],
  },

  // =====================================================================
  // MODUL 3: Pembiayaan Syariah (Murabahah, Ijarah)
  // Scene: Bank Syariah Amanah (Ruang Meeting)
  // Karakter: Mas Dimas mencari panduan pembiayaan rumah
  // =====================================================================
  3: {
    chapterTitle: "Bab 3 · Janji di Bank Syariah Amanah",
    missionSubtitle: "Konsultasi Pembiayaan Murabahah & Ijarah",
    background: "/game/scene-5.jpg",
    clientCharacterId: "npc_klien",
    clientName: "Mas Dimas (Klien Bank)",
    introNarration:
      "Di Bank Syariah Amanah, Aisyah menerima klien baru — Mas Dimas, seorang profesional muda yang ingin membeli rumah pertamanya melalui skema pembiayaan syariah namun bingung memilih produknya.",
    mentorIntroText:
      "Selamat datang di ruang konsultasi Bank Syariah Amanah! Saya Aisyah, siap membantu Mas Dimas menemukan skema pembiayaan yang sesuai syariah dan kebutuhan. Pembiayaan rumah pertama adalah keputusan besar, mari kita pastikan semuanya berkah.",
    clientGreeting:
      "Terima kasih Mbak Aisyah. Saya Dimas, ingin beli rumah pertama. Teman saya bilang ada murabahah dan ijarah, tapi saya bingung mana yang cocok untuk situasi saya.",
    caseContextTemplate:
      "Mas Dimas menyerahkan berkas pengajuan dan bertanya:",
    ctaLabel: "Mulai Konsultasi Pembiayaan →",
    successMessage:
      "Luar biasa! Mas Dimas kini memahami pilihan pembiayaan syariah yang tepat. Semoga rumah pertamanya segera terwujud dengan keberkahan!",
    failMessage:
      "Pembiayaan syariah memang memiliki banyak skema. Mari kita pelajari kembali perbedaan antara murabahah dan ijarah dengan teliti.",
    caseNarrations: [
      "Ruang konsultasi Bank Syariah Amanah terasa sunyi. Mas Dimas duduk gugup, berkas pengajuan pembiayaan di tangannya.",
      "Aisyah membentangkan brosur produk pembiayaan, menjelaskan perbedaan mendasar antara berbagai akad kepemilikan.",
      "Mas Dimas mengerutkan kening — pertanyaan berikutnya berkaitan langsung dengan keputusan terpenting hidupnya.",
    ],
  },

  // =====================================================================
  // MODUL 4: Investasi & Bagi Hasil (Mudharabah, Musyarakah)
  // Scene: Kantor Investasi / Co-working Space
  // Karakter: Bu Halimah ingin mengembangkan UMKM batiknya
  // =====================================================================
  4: {
    chapterTitle: "Bab 4 · Modal, Usaha, dan Berkah",
    missionSubtitle: "Konsultasi Investasi & Kemitraan UMKM",
    background: "/game/scene-2.jpg",
    clientCharacterId: "npc_umkm",
    clientName: "Bu Halimah (Pemilik UMKM)",
    introNarration:
      "Bu Halimah, pemilik usaha batik Kampung Madani, menghubungi Aisyah setelah mendapat rekomendasi dari Mas Dimas. Ia ingin mengembangkan usahanya dengan modal dari investor syariah.",
    mentorIntroText:
      "Bu Halimah, selamat datang! Usaha batik Anda sudah terkenal di kampung ya? Alhamdulillah. Hari ini kita akan membahas pilihan kemitraan investasi syariah — antara mudharabah dan musyarakah — yang paling sesuai untuk mengembangkan UMKM batik Ibu.",
    clientGreeting:
      "Mbak Aisyah, saya Bu Halimah. Usaha batik saya sudah maju, ada beberapa investor yang mau masuk. Tapi saya bingung soal akad kemitraan yang benar menurut syariah, takut salah.",
    caseContextTemplate:
      "Bu Halimah mengeluarkan proposal usaha batiknya dan bertanya:",
    ctaLabel: "Mulai Konsultasi Investasi UMKM →",
    successMessage:
      "Masya Allah Bu Halimah! Pemahaman Ibu tentang akad kemitraan sudah sangat baik. Semoga usaha batiknya makin berkembang dan berkah!",
    failMessage:
      "Tidak apa-apa Bu, mudharabah dan musyarakah memang perlu dipahami dengan teliti. Yuk kita review bersama.",
    caseNarrations: [
      "Aroma kain batik mengisi ruang konsultasi. Bu Halimah meletakkan proposal usahanya di atas meja dengan penuh harap.",
      "Aisyah memperhatikan laporan keuangan UMKM Bu Halimah, mencari akad kemitraan yang paling adil dan berkah.",
      "Bu Halimah mengambil nafas panjang — keputusan ini akan menentukan nasib puluhan karyawan batiknya.",
    ],
  },

  // =====================================================================
  // MODUL 5: Pasar & Transaksi Jual Beli
  // Scene: Pasar Syariah (Luar Ruangan / Market)
  // Karakter: Pak Hasan pedagang yang ingin memastikan jualannya halal
  // =====================================================================
  5: {
    chapterTitle: "Bab 5 · Kejujuran di Pasar Syariah",
    missionSubtitle: "Misi Validasi Transaksi Pasar Halal",
    background: "/game/scene-4.jpg",
    clientCharacterId: "npc_pedagang",
    clientName: "Pak Hasan (Pedagang)",
    introNarration:
      "Aisyah berkeliling ke Pasar Syariah Kampung Madani untuk memberikan edukasi pedagang. Di sana ia bertemu Pak Hasan, pedagang sembako senior yang ingin memastikan semua transaksinya bersih dari riba dan gharar.",
    mentorIntroText:
      "Assalamu'alaikum Pak Hasan! Senang bertemu bapak di Pasar Syariah. Saya Aisyah dari lembaga konsultasi muamalah. Hari ini kita akan memastikan transaksi pasar Bapak sesuai dengan prinsip syariah — bebas dari riba, gharar, dan tadlis.",
    clientGreeting:
      "Wa'alaikumsalam Neng Aisyah! Alhamdulillah ada konsultan syariah datang ke pasar. Saya Pak Hasan, sudah 20 tahun berdagang tapi masih ada yang bikin saya ragu tentang halal haramnya.",
    caseContextTemplate:
      "Pak Hasan menunjuk ke berbagai transaksinya dan bertanya:",
    ctaLabel: "Mulai Validasi Transaksi Pasar →",
    successMessage:
      "Alhamdulillah Pak Hasan! Bapak sudah paham betul cara berdagang yang bersih dan halal. Semoga pasar Bapak selalu diberkahi!",
    failMessage:
      "Tidak masalah Pak Hasan, prinsip pasar syariah banyak nuansanya. Mari kita bahas satu per satu yang masih membingungkan.",
    caseNarrations: [
      "Deru keramaian pasar terdengar di mana-mana. Pak Hasan menghentikan aktivitasnya dan mendekati Aisyah dengan ekspresi serius.",
      "Aisyah berkeliling melihat lapak-lapak pedagang, mencatat berbagai pola transaksi yang perlu dikaji ulang.",
      "Pak Hasan menceritakan sebuah kasus yang baru terjadi tadi pagi — dan membutuhkan pendapat segera.",
    ],
  },

  // =====================================================================
  // MODUL 6: Zakat, Infaq & Wakaf
  // Scene: Masjid / Pusat Keilmuan
  // Karakter: Mahasiswa umum ingin belajar tentang zakat maal
  // =====================================================================
  6: {
    chapterTitle: "Bab 6 · Memurnikan Harta dengan Zakat",
    missionSubtitle: "Edukasi Zakat, Infaq, dan Wakaf Produktif",
    background: "/game/scene-1.jpg",
    clientCharacterId: "npc_mahasiswa",
    clientName: "Rian (Mahasiswa Ekonomi)",
    introNarration:
      "Di Masjid Jami' Kampus Madani, Aisyah mengadakan kajian rutin tentang zakat dan wakaf. Rian, mahasiswa ekonomi semester 5, datang dengan banyak pertanyaan tentang cara menghitung dan mendistribusikan zakat maal.",
    mentorIntroText:
      "Assalamu'alaikum wa rahmatullahi wa barakatuh! Selamat datang di kajian Zakat & Wakaf Produktif. Saya Aisyah. Hari ini kita akan belajar bagaimana memurnikan harta kita melalui zakat, infaq, dan shodaqoh — sekaligus memahami potensi wakaf produktif untuk kemajuan umat.",
    clientGreeting:
      "Wa'alaikumsalam Kak Aisyah. Saya Rian, mahasiswa ekonomi. Saya mau tanya — bagaimana cara menghitung nisab dan haul zakat maal dengan benar? Saya baru dapat gaji pertama dan bingung apakah wajib zakat.",
    caseContextTemplate:
      "Rian menyerahkan catatan pendapatannya dan bertanya:",
    ctaLabel: "Mulai Kajian Zakat & Wakaf →",
    successMessage:
      "Masya Allah Rian! Pemahamanmu tentang zakat sudah sangat tepat. Semoga hartamu selalu bersih dan berkah!",
    failMessage:
      "Zakat memiliki ketentuan yang perlu dipahami dengan detail. Mari kita pelajari kembali nisab, haul, dan cara menghitungnya.",
    caseNarrations: [
      "Suasana masjid yang tenang membantu Rian fokus. Ia membuka catatan pendapatannya dan menyerahkannya ke Aisyah.",
      "Aisyah menjelaskan bahwa zakat bukan sekadar kewajiban, melainkan sistem purifikasi harta yang menyejahterakan umat.",
      "Rian manggut-manggut, lalu bertanya tentang kasus yang diceritakan temannya minggu lalu.",
    ],
    extraCharacters: [
      { characterId: "student_female", name: "Siti (Peserta Kajian)" },
      { characterId: "student_male",   name: "Faiz (Peserta Kajian)" },
    ],
  },
};

/**
 * Default arc untuk modul yang belum memiliki storyline spesifik.
 * Menggunakan karakter Ahmad dan latar Study Lounge.
 */
export const DEFAULT_MODULE_ARC: ModuleArc = {
  chapterTitle: "Misi Konsultasi Syariah",
  missionSubtitle: "Sesi Konsultasi Keuangan Islam",
  background: "/game/scene-3.jpg",
  clientCharacterId: "student_male",
  clientName: "Rian (Klien Mahasiswa)",
  introNarration:
    "Di Kampus Madani, seorang mahasiswa datang untuk berkonsultasi tentang keuangan syariah.",
  mentorIntroText:
    "Assalamu'alaikum! Saya Aisyah, siap menemanimu belajar muamalah dan menyelesaikan berbagai misi kasus syariah. Bersiaplah membantumu dengan teliti!",
  clientGreeting:
    "Halo Konsultan! Saya ingin berkonsultasi mengenai beberapa hal penting tentang ekonomi syariah.",
  caseContextTemplate:
    "Klien mengajukan pertanyaan konsultasi:",
  ctaLabel: "Mulai Sesi Konsultasi →",
  successMessage:
    "Masya Allah, pilihan dan analisismu sangat cermat! Mari lanjutkan ke tantangan berikutnya.",
  failMessage:
    "Jangan berkecil hati. Setiap konsultan berproses dari pemahaman yang mendalam. Yuk kita tinjau kembali kaidahnya bersama!",
};

/**
 * Mendapatkan arc cerita untuk modul tertentu.
 * Jika tidak ditemukan, kembalikan default arc.
 */
export function getModuleArc(idModul: number): ModuleArc {
  return MODULE_STORY_ARCS[idModul] ?? DEFAULT_MODULE_ARC;
}

/**
 * Mendapatkan background scene untuk modul tertentu.
 * Alias dari getModuleArc untuk kompatibilitas dengan moduleBackgrounds.
 */
export function getModuleBackgroundFromArc(idModul: number): string {
  return getModuleArc(idModul).background;
}

