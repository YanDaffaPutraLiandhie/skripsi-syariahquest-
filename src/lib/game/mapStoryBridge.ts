/**
 * mapStoryBridge.ts
 * Naskah percakapan jembatan cerita di Peta Kota.
 *
 * Setiap kali mahasiswa menyelesaikan sebuah bab dan kembali ke peta,
 * Aisyah (karakter utama) akan bercakap-cakap: merangkum apa yang baru
 * terjadi, lalu mengisyaratkan lokasi/modul berikutnya agar urutan cerita
 * tetap dipahami pemain.
 *
 * Naskah disimpan di sini (bukan di komponen) supaya mudah ditambah saat
 * modul baru dibuat.
 */

import type { Expression } from "./characterRegistry";
import { getModuleArc } from "./moduleStoryScript";

export type StoryBeatKind = "narration" | "mentor" | "client";

/** Satu baris percakapan dalam briefing peta. */
export type StoryBeat = {
  kind: StoryBeatKind;
  /** Teks dialog. */
  text: string;
  /** Ekspresi wajah karakter pada baris ini. */
  expression?: Expression;
  /** Override label pembicara (default: nama mentor / nama klien). */
  speaker?: string;
};

export type StoryBridge = {
  /** ID modul yang baru diselesaikan. 0 = pembuka sebelum bab pertama. */
  fromModul: number;
  /** ID modul yang diisyaratkan berikutnya. null = penutup cerita. */
  toModul: number | null;
  /** ID pin lokasi di peta (lihat LOCATION_BLUEPRINTS). */
  toLocationId: string | null;
  /** Nama lokasi tujuan beserta nama chapter-nya. */
  locationName: string;
  chapterTitle: string;
  /** Judul besar briefing. */
  title: string;
  /** Satu kalimat ringkas untuk strip panduan di peta. */
  summary: string;
  /** Rangkaian dialog yang dimainkan berurutan. */
  beats: StoryBeat[];
  /** Field lama (tetap ada agar pemakai lama tidak rusak). */
  narration?: string;
  dialogue: string;
};

/** Briefing pembuka saat mahasiswa belum menyelesaikan bab apa pun. */
export const OPENING_BRIDGE: StoryBridge = {
  fromModul: 0,
  toModul: 1,
  toLocationId: "kampus",
  locationName: "Kampus Madani",
  chapterTitle: "Bab 1 · Awal Sebuah Perjalanan",
  title: "Pembuka · Awal Perjalanan Konsultan",
  summary:
    "Ahmad menunggumu di Study Lounge Kampus Madani. Mulailah dari Bab 1 agar fondasi muamalahmu kuat.",
  dialogue:
    "Ahmad menungguku di Study Lounge Kampus Madani. Ayo mulai dari Bab 1 — fondasi muamalah yang kuat akan memudahkan bab-bab berikutnya.",
  beats: [
    {
      kind: "narration",
      text: "Hujan pagi baru saja reda di Gasbridge City. Di teras Lembaga Konsultasi Muamalah, {{mentorName}} merapikan berkas konsultasinya sambil menatap peta kota.",
      expression: "normal",
    },
    {
      kind: "mentor",
      text: "Assalamu'alaikum! Aku {{mentorName}}, konsultan keuangan syariah yang akan menemanimu hari ini. Mulai sekarang, kamu adalah rekan konsultanku.",
      expression: "smile",
    },
    {
      kind: "mentor",
      text: "Peta Gasbridge City ini penuh perkara muamalah yang menunggu diselesaikan. Tapi jangan langsung menyerbu semuanya — kita mulai dari dasar dulu, ya.",
      expression: "thinking",
    },
    {
      kind: "client",
      text: "Kak {{mentorName}}, saya Ahmad, mahasiswa baru di Kampus Madani. Saya masih bingung soal prinsip dasar keuangan syariah... boleh saya belajar dari awal?",
      expression: "confused",
    },
    {
      kind: "mentor",
      text: "Tentu, Ahmad! Kita mulai dari Study Lounge Kampus Madani. Tekan pin-nya di peta, lalu selesaikan Bab 1. Setiap bab yang lulus akan membuka lokasi berikutnya.",
      expression: "happy",
    },
  ],
};

export const MAP_STORY_BRIDGES: StoryBridge[] = [
  {
    fromModul: 1,
    toModul: 2,
    toLocationId: "kantor",
    locationName: "Kantor Konsultan",
    chapterTitle: "Bab 2 · Rahasia di Balik Akad",
    title: "Jembatan Cerita · Bab 1 Selesai",
    summary:
      "Ahmad ingin mendalami rukun dan syarat akad. Bab 2 terbuka di Kantor Konsultan.",
    dialogue:
      "Alhamdulillah, Ahmad paham dasar-dasarnya! Sekarang ia ingin mendalami akad — ayo kita ke Kantor Konsultan untuk Bab 2.",
    narration:
      "Pintu Study Lounge tertutup perlahan. Ahmad berjalan pulang dengan catatan penuh, sementara {{mentorName}} menatap peta kota yang mulai berdenyut satu per satu.",
    beats: [
      {
        kind: "narration",
        text: "Pintu Study Lounge tertutup perlahan. Ahmad berjalan pulang dengan catatan penuh, sementara {{mentorName}} menatap peta kota yang mulai berdenyut satu per satu.",
      },
      {
        kind: "mentor",
        text: "Alhamdulillah! Ahmad sudah paham bahwa setiap transaksi harus bebas dari riba dan gharar. Satu bab selesai — dan itu artinya satu lokasi baru terbuka.",
        expression: "happy",
      },
      {
        kind: "client",
        text: "Kak {{mentorName}}, terima kasih! Tapi saya masih penasaran... kalau saya beli sepeda secara kredit, akadnya harus bagaimana ya?",
        expression: "thinking",
      },
      {
        kind: "mentor",
        text: "Nah, itu pertanyaan hebat! Aku tunggu kamu di Kantor Konsultan. Tekan pin-nya di peta untuk membuka Bab 2 · Rahasia di Balik Akad.",
        expression: "serious",
      },
    ],
  },
  {
    fromModul: 2,
    toModul: 3,
    toLocationId: "bank",
    locationName: "Bank Syariah Amanah",
    chapterTitle: "Bab 3 · Janji di Bank Syariah Amanah",
    title: "Jembatan Cerita · Bab 2 Selesai",
    summary:
      "Mas Dimas butuh panduan pembiayaan rumah. Lanjutkan ke Bank Syariah Amanah.",
    dialogue:
      "Ahmad kini paham rukun akad. Baru saja Mas Dimas menelepon dari Bank Syariah Amanah — ia butuh panduan pembiayaan rumah pertamanya.",
    narration:
      "Berkas akad sudah rapi di atas meja. {{mentorName}} menutup buku fiqih muamalah dan menghela napas puas.",
    beats: [
      {
        kind: "narration",
        text: "Berkas akad sudah rapi di atas meja. {{mentorName}} menutup buku fiqih muamalah dan menghela napas puas.",
      },
      {
        kind: "mentor",
        text: "Kerja bagus! Ahmad sekarang tahu akad mana yang sah dan mana yang tidak. Ilmu ini akan langsung terpakai untuk klien berikutnya.",
        expression: "smile",
      },
      {
        kind: "narration",
        text: "Telepon di meja berdering. Dari ujung sana, suara resepsionis Bank Syariah Amanah terdengar sedikit panik.",
      },
      {
        kind: "mentor",
        text: "Mas Dimas menunggu di Bank Syariah Amanah. Ia ingin membeli rumah pertama tapi takut terjebak skema yang tidak syariah. Tekan pin Bank Syariah Amanah untuk Bab 3.",
        expression: "serious",
      },
    ],
  },
  {
    fromModul: 3,
    toModul: 4,
    toLocationId: "koperasi",
    locationName: "Toko & Koperasi Warga",
    chapterTitle: "Bab 4 · Modal, Usaha, dan Berkah",
    title: "Jembatan Cerita · Bab 3 Selesai",
    summary:
      "Bu Halimah bingung memilih akad kemitraan. Bab 4 menanti di Toko & Koperasi Warga.",
    dialogue:
      "Mas Dimas akhirnya memilih murabahah yang tepat. Ia merekomendasikan Bu Halimah, pemilik UMKM batik yang butuh akad kemitraan.",
    narration:
      "Mas Dimas keluar dari ruang meeting dengan wajah lega, berkas murabahah terlipat rapi di tasnya.",
    beats: [
      {
        kind: "narration",
        text: "Mas Dimas keluar dari ruang meeting dengan wajah lega, berkas murabahah terlipat rapi di tasnya.",
      },
      {
        kind: "mentor",
        text: "Alhamdulillah, Mas Dimas akhirnya memilih skema yang tepat dan tetap tidur nyenyak. Ia bahkan merekomendasikan kita kepada seorang pengusaha batik.",
        expression: "happy",
      },
      {
        kind: "client",
        text: "Mbak {{mentorName}}, saya Bu Halimah. Usaha batik saya mulai berkembang, ada investor yang mau masuk. Tapi saya takut salah pilih akad kemitraan...",
        expression: "confused",
      },
      {
        kind: "mentor",
        text: "Kita bantu Bu Halimah memilih antara mudharabah dan musyarakah. Tekan pin Toko & Koperasi Warga untuk membuka Bab 4 · Modal, Usaha, dan Berkah.",
        expression: "thinking",
      },
    ],
  },
  {
    fromModul: 4,
    toModul: 5,
    toLocationId: "pasar",
    locationName: "Pasar Syariah",
    chapterTitle: "Bab 5 · Kejujuran di Pasar Syariah",
    title: "Jembatan Cerita · Bab 4 Selesai",
    summary:
      "Pak Hasan ingin transaksinya divalidasi. Lanjutkan ke Pasar Syariah.",
    dialogue:
      "Akad mudharabah Bu Halimah sudah disepakati. Kini Pak Hasan meminta transaksi lapaknya divalidasi di Pasar Syariah.",
    narration:
      "Proposal kemitraan Bu Halimah akhirnya disepakati. Aroma kain batik masih melekat di jaket {{mentorName}}.",
    beats: [
      {
        kind: "narration",
        text: "Proposal kemitraan Bu Halimah akhirnya disepakati dengan akad mudharabah. Aroma kain batik masih melekat di jaket {{mentorName}}.",
      },
      {
        kind: "mentor",
        text: "Bu Halimah lega sekali — usahanya kini punya modal yang berkah tanpa jebakan riba. Dua klien bahagia dalam satu hari!",
        expression: "smile",
      },
      {
        kind: "narration",
        text: "Ponsel {{mentorName}} bergetar. Sebuah pesan masuk dari nomor yang tidak dikenal, dikirim dari sudut Pasar Syariah.",
      },
      {
        kind: "mentor",
        text: "Pak Hasan, pedagang senior di Pasar Syariah, ingin transaksinya divalidasi sebelum membuka lapak baru besok. Tekan pin Pasar Syariah untuk Bab 5.",
        expression: "serious",
      },
    ],
  },
  {
    fromModul: 5,
    toModul: 6,
    toLocationId: "masjid",
    locationName: "Masjid Jami' & Khazanah Ilmu",
    chapterTitle: "Bab 6 · Memurnikan Harta dengan Zakat",
    title: "Jembatan Cerita · Bab 5 Selesai",
    summary:
      "Kajian zakat malam ini di Masjid Jami'. Bab 6 menanti kehadiranmu.",
    dialogue:
      "Transaksi Pak Hasan kini bersih dari tadlis. Malam ini Rian menunggumu di kajian zakat di Masjid Jami'.",
    narration:
      "Sore di Pasar Syariah berlalu. Pak Hasan mengucap terima kasih, lalu kembali melayani pembeli dengan lebih tenang.",
    beats: [
      {
        kind: "narration",
        text: "Sore di Pasar Syariah berlalu. Pak Hasan mengucap terima kasih, lalu kembali melayani pembeli dengan lebih tenang.",
      },
      {
        kind: "mentor",
        text: "Alhamdulillah, semua jual beli Pak Hasan sudah bersih dari gharar dan tadlis. Analisismu pada transaksi nyata semakin tajam!",
        expression: "happy",
      },
      {
        kind: "client",
        text: "Kak {{mentorName}}, saya Rian. Saya baru dapat gaji pertama dan bingung soal nisab serta haul zakat. Boleh saya ikut kajian malam ini?",
        expression: "thinking",
      },
      {
        kind: "mentor",
        text: "Tentu, Rian! Tekan pin Masjid Jami' & Khazanah Ilmu untuk membuka Bab 6 · Memurnikan Harta dengan Zakat.",
        expression: "smile",
      },
    ],
  },
  {
    fromModul: 6,
    toModul: null,
    toLocationId: "pelabuhan",
    locationName: "Pelabuhan Niaga",
    chapterTitle: "Penutup · Hall of Fame & Arena",
    title: "Jembatan Cerita · Bab 6 Selesai",
    summary:
      "Enam bab tuntas! Uji kemampuanmu di Arena atau lihat Hall of Fame di Pelabuhan Niaga.",
    dialogue:
      "Enam bab sudah kita lewati bersama. Sekarang buktikan kemampuanmu di Arena, atau lihat namamu di Hall of Fame Pelabuhan Niaga.",
    narration:
      "Kajian di Masjid Jami' usai. Rian menutup catatannya dengan senyum, sementara lampu kota mulai menyala.",
    beats: [
      {
        kind: "narration",
        text: "Kajian di Masjid Jami' usai. Rian menutup catatannya dengan senyum, sementara lampu kota mulai menyala satu per satu.",
      },
      {
        kind: "mentor",
        text: "Masya Allah! Enam bab sudah kita lewati: dasar keuangan syariah, akad, pembiayaan, kemitraan, pasar, hingga zakat. Kamu bukan lagi pemula.",
        expression: "happy",
      },
      {
        kind: "mentor",
        text: "Tapi perjalanan konsultan belum berakhir. Di Pelabuhan Niaga, Hall of Fame mencatat para konsultan terbaik — dan Arena menantimu untuk duel analisis.",
        expression: "smile",
      },
      {
        kind: "mentor",
        text: "Kapan pun kamu siap, tekan pin Pelabuhan Niaga atau buka Arena. Aku akan menonton dari tribun!",
        expression: "smile",
      },
    ],
  },
];

/** Briefing penutup bila seluruh bab berurutan sudah selesai. */
export const EPILOGUE_BRIDGE: StoryBridge =
  MAP_STORY_BRIDGES[MAP_STORY_BRIDGES.length - 1];

/** Cari briefing berdasarkan modul yang baru diselesaikan (0 = pembuka). */
export function getStoryBridge(lastCompletedModul: number): StoryBridge | null {
  if (lastCompletedModul <= 0) return OPENING_BRIDGE;
  return MAP_STORY_BRIDGES.find((b) => b.fromModul === lastCompletedModul) ?? null;
}

/** Pin peta untuk tiap modul (dipakai saat briefing harus menyorot lokasi). */
const LOCATION_BY_MODUL: Record<number, string> = {
  1: "kampus",
  2: "kantor",
  3: "bank",
  4: "koperasi",
  5: "pasar",
  6: "masjid",
};

/**
 * Briefing cadangan untuk modul yang belum punya naskah khusus (mis. modul
 * tambahan dari dosen). Isinya tetap terasa bagian dari cerita: merangkum
 * bab yang baru selesai, lalu mengisyaratkan bab berikutnya.
 */
function buildDynamicBridge(fromModul: number, toModul: number | null): StoryBridge {
  const fromArc = getModuleArc(fromModul);
  const toArc = toModul ? getModuleArc(toModul) : null;
  const locationName = toArc
    ? toArc.chapterTitle.replace(/^Bab\s*\d+\s*·\s*/i, "")
    : "Hall of Fame";
  const summary = toArc
    ? `Bab ${fromModul} tuntas. ${toArc.clientName} menantimu di bab berikutnya — ${toArc.missionSubtitle}.`
    : `Bab ${fromModul} tuntas. Lanjutkan ke Arena atau lihat Hall of Fame.`;

  return {
    fromModul,
    toModul,
    toLocationId: toModul ? LOCATION_BY_MODUL[toModul] ?? null : "pelabuhan",
    locationName,
    chapterTitle: toArc?.chapterTitle ?? "Penutup · Arena & Hall of Fame",
    title: `Jembatan Cerita · Bab ${fromModul} Selesai`,
    summary,
    dialogue: summary,
    narration: `Berkas konsultasi bab ${fromModul} sudah rapi. ${fromArc.clientName} pulang dengan pemahaman baru.`,
    beats: [
      {
        kind: "narration",
        text: `Berkas konsultasi bab ${fromModul} sudah rapi di atas meja. ${fromArc.clientName} pulang dengan pemahaman baru, sementara peta kota kembali berdenyut.`,
      },
      {
        kind: "mentor",
        text: `Alhamdulillah, bab ${fromModul} selesai! ${fromArc.successMessage}`,
        expression: "happy",
      },
      toArc
        ? {
            kind: "mentor",
            text: `Klien berikutnya sudah menunggu: ${toArc.clientName}. Tekan pin lokasinya di peta untuk membuka ${toArc.chapterTitle}.`,
            expression: "serious",
          }
        : {
            kind: "mentor",
            text: "Seluruh bab utama sudah tuntas. Sekarang buktikan kemampuanmu di Arena, atau lihat namamu di Hall of Fame Pelabuhan Niaga.",
            expression: "smile",
          },
    ],
  };
}

/**
 * Pilih briefing yang paling relevan dari daftar modul yang sudah selesai.
 *
 * Urutan cerita dijaga di sini:
 * - Belum ada yang selesai → briefing pembuka (mengarah ke Bab 1).
 * - Ada bab yang belum selesai → briefing dari bab tepat sebelumnya, sehingga
 *   isyarat selalu menunjuk bab berikutnya sesuai urutan (bukan bab terakhir
 *   yang kebetulan selesai).
 * - Semua bab berurutan selesai → epilog (Arena & Hall of Fame).
 */
export function getGuidedBridge(
  completedModulIds: number[],
  allModulIds: number[] = [1, 2, 3, 4, 5, 6],
): StoryBridge {
  const done = new Set(completedModulIds.map(Number).filter((n) => n > 0));
  if (done.size === 0) return OPENING_BRIDGE;

  const ordered = [...new Set(allModulIds.map(Number).filter((n) => n > 0))].sort(
    (a, b) => a - b,
  );

  // Bab pertama yang belum selesai = target berikutnya.
  const target = ordered.find((id) => !done.has(id));
  if (target === undefined) {
    const last = ordered[ordered.length - 1] ?? 0;
    // Epilog khusus naskah hanya bila seluruh 6 bab asli yang tuntas.
    if (last === 6) return EPILOGUE_BRIDGE;
    return buildDynamicBridge(last, null);
  }

  // Ambil briefing dari bab selesai terdekat sebelum target.
  let from = 0;
  for (let index = ordered.indexOf(target) - 1; index >= 0; index -= 1) {
    if (done.has(ordered[index])) {
      from = ordered[index];
      break;
    }
  }

  if (from <= 0) return OPENING_BRIDGE;

  // Naskah khusus bila ada; jika tidak (atau bila naskah menunjuk bab lain),
  // bangun briefing dari data modul asli supaya modul tambahan tetap punya
  // jembatan cerita yang mengarah ke bab berikutnya sesuai urutan.
  const scripted = getStoryBridge(from);
  if (scripted && scripted.toModul === target) return scripted;
  return buildDynamicBridge(from, target);
}
