/**
 * moduleBackgrounds.ts
 * Background scene mapping per modul visual novel.
 * Terintegrasi dengan moduleStoryScript untuk konsistensi tema cerita.
 */
import { getModuleBackgroundFromArc } from "./moduleStoryScript";

/**
 * Mendapatkan background scene untuk modul tertentu.
 * Background dipilih berdasarkan arc cerita modul sehingga selalu
 * konsisten dengan tema dan lokasi cerita di setiap modul.
 *
 * Mapping tema:
 * - Modul 1 → scene-3.jpg (Study Lounge & Library Kampus)
 * - Modul 2 → scene-6.jpg (Kantor Konsultasi)
 * - Modul 3 → scene-5.jpg (Bank Syariah Amanah)
 * - Modul 4 → scene-2.jpg (Co-working / Ruang Investasi)
 * - Modul 5 → scene-4.jpg (Pasar Syariah)
 * - Modul 6 → scene-1.jpg (Masjid / Pusat Keilmuan)
 */
export function getModuleBackground(moduleId: number): string {
  return getModuleBackgroundFromArc(moduleId);
}
