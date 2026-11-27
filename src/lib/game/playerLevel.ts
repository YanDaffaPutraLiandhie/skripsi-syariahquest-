/**
 * playerLevel.ts
 * Kurva level & gelar konsultan yang dipakai bersama oleh HUD game,
 * sidebar, peta kota, dan layar hasil misi supaya angka level selalu
 * konsisten di seluruh aplikasi.
 */

/** XP yang dibutuhkan untuk naik dari level 1 ke level 2. */
export const XP_BASE = 150;
/** Tambahan kebutuhan XP setiap level berikutnya. */
export const XP_GROWTH = 75;

const LEVEL_TITLES = [
  "Konsultan Pemula",
  "Konsultan Madya",
  "Konsultan Muda",
  "Konsultan Senior",
  "Master Muamalah",
  "Legenda Muamalah",
  "Maha Konsultan",
];

export type PlayerLevelInfo = {
  level: number;
  title: string;
  nextTitle: string;
  totalXp: number;
  xpIntoLevel: number;
  xpForLevel: number;
  xpToNext: number;
  percent: number;
};

export function getLevelTitle(level: number) {
  const index = Math.max(0, Math.floor(level) - 1);
  return LEVEL_TITLES[Math.min(index, LEVEL_TITLES.length - 1)];
}

export function getPlayerLevel(totalXp: number): PlayerLevelInfo {
  const safeXp = Math.max(0, Math.floor(Number(totalXp) || 0));
  let level = 1;
  let remaining = safeXp;
  let need = XP_BASE;

  // Batas 99 hanya pengaman agar tidak ada loop tak berujung pada data aneh.
  while (remaining >= need && level < 99) {
    remaining -= need;
    level += 1;
    need = XP_BASE + (level - 1) * XP_GROWTH;
  }

  const percent = need > 0 ? Math.min(100, Math.round((remaining / need) * 100)) : 100;

  return {
    level,
    title: getLevelTitle(level),
    nextTitle: getLevelTitle(level + 1),
    totalXp: safeXp,
    xpIntoLevel: remaining,
    xpForLevel: need,
    xpToNext: Math.max(0, need - remaining),
    percent,
  };
}

/**
 * Reward XP standar per modul, mengikuti tingkat kesulitan level modul.
 * Nilai ini sama dengan perhitungan di lib/remedial.ts.
 */
export function getModulXpReward(idLevel: number | null | undefined) {
  if (idLevel === 1) return 20;
  if (idLevel === 2) return 50;
  if (idLevel === 3) return 100;
  return 30;
}

/** Jumlah nyawa maksimal dalam satu misi. */
export const MAX_HEARTS = 3;

/**
 * Nyawa diturunkan dari meter kepuasan klien supaya satu meter menggerakkan
 * HUD, animasi kena pukulan, dan menu jeda sekaligus.
 */
export function getHeartsFromSatisfaction(satisfaction: number) {
  if (satisfaction >= 67) return MAX_HEARTS;
  if (satisfaction >= 34) return 2;
  if (satisfaction > 0) return 1;
  return 0;
}
