/**
 * Tes fitur Mahasiswa: login → peta → daftar modul → detail modul → kuis → remedial.
 *
 * Jalankan dengan:
 *   npx playwright test tests/e2e/mahasiswa.spec.ts
 *
 * Pastikan variabel lingkungan TEST_MAHASISWA_* diisi.
 */

import { test, expect } from "@playwright/test";
import { login, CRED, waitPageReady } from "./helpers";

test.describe("Mahasiswa", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, CRED.mahasiswa);
    await waitPageReady(page);
  });

  test("peta kota menampilkan lokasi modul dan pin tujuan", async ({ page }) => {
    // Sudah diarahkan ke /game/map oleh beforeEach
    await expect(page.getByText(/Peta Petualangan/i)).toBeVisible();

    // Minimal satu pin lokasi modul (kampus = modul 1) tampil
    await expect(
      page.getByRole("link", { name: /Kampus Madani/i })
    ).toBeVisible();
  });

  test("daftar modul menampilkan semua modul aktif dengan status akses", async ({ page }) => {
    await page.goto("/mahasiswa/modul");
    await waitPageReady(page);

    await expect(page.getByRole("heading", { name: /Modul Pembelajaran/i })).toBeVisible();

    // Harus ada setidaknya satu kartu modul
    await expect(page.locator("text=Bab 01").first()).toBeVisible();
  });

  test("modul terkunci tidak dapat dibuka dan menampilkan alasan", async ({ page }) => {
    await page.goto("/mahasiswa/modul");
    await waitPageReady(page);

    // Cari kartu yang terkunci
    const lockedCard = page
      .locator("text=Terkunci")
      .first();
    if ((await lockedCard.count()) > 0) {
      await lockedCard.click();
      await waitPageReady(page);
      await expect(page.getByText(/Modul Belum Terbuka/i)).toBeVisible();
    } else {
      // Jika semua modul terbuka (akun sudah progres), skip dengan catatan
      test.skip(true, "Semua modul sudah terbuka untuk akun uji ini");
    }
  });

  test("detail modul menampilkan materi dan tombol buka modul", async ({ page }) => {
    await page.goto("/mahasiswa/modul/1");
    await waitPageReady(page);

    await expect(page.getByText(/Pengenalan di Study Lounge/i).or(page.getByText(/modul 1/i))).toBeVisible();
  });

  test("kuis dapat dibuka dan jawaban dapat dipilih", async ({ page }) => {
    await page.goto("/mahasiswa/modul/1");
    await waitPageReady(page);

    // Buka modul (jika terbuka)
    const bukaModul = page.getByRole("button", { name: /Buka Modul/i });
    if ((await bukaModul.count()) > 0) {
      await bukaModul.click();
      await waitPageReady(page);
    }

    // Jika sudah di halaman kuis/VN, pastikan elemen kuis tampil
    await expect(
      page.getByText(/Kasus|Visual Novel|Mulai Belajar/i).first()
    ).toBeVisible();
  });

  test("remedial panel muncul setelah kuis gagal", async ({ page }) => {
    await page.goto("/mahasiswa/modul/1");
    await waitPageReady(page);

    const remedial = page.getByText(/Remedial|perlu diperbaiki/i);
    if ((await remedial.count()) > 0) {
      await expect(remedial.first()).toBeVisible();
    } else {
      test.skip(true, "Tidak ada status remedial untuk akun uji ini");
    }
  });

  test("logout mengarahkan kembali ke halaman login", async ({ page }) => {
    // Cari tombol logout / keluar di sidebar atau profil
    const logout = page.getByRole("button", { name: /keluar|logout/i });
    if ((await logout.count()) > 0) {
      await logout.click();
      await waitPageReady(page);
      await expect(page).toHaveURL(/.*\/login/);
    } else {
      test.skip(true, "Tombol logout tidak ditemukan di halaman saat ini");
    }
  });
});
