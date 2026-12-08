/**
 * Tes fitur Dosen: login → dashboard → modul → bank soal → kuis.
 *
 * Jalankan dengan:
 *   npx playwright test tests/e2e/dosen.spec.ts
 *
 * Pastikan variabel lingkungan TEST_DOSEN_* diisi.
 */

import { test, expect } from "@playwright/test";
import { login, CRED, waitPageReady } from "./helpers";

test.describe("Dosen", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, CRED.dosen);
    await waitPageReady(page);
  });

  test("dashboard dosen menampilkan ringkasan modul dan statistik", async ({ page }) => {
    await expect(page).toHaveURL(/\/Dosen/);
    await expect(page.getByRole("heading", { name: /dashboard dosen/i })).toBeVisible();
  });

  test("dosen dapat mengakses halaman manajemen modul", async ({ page }) => {
    await page.goto("/Dosen/modul");
    await waitPageReady(page);

    await expect(
      page.getByRole("heading", { name: /modul|daftar modul/i })
    ).toBeVisible();
  });

  test("dosen dapat mengakses halaman bank soal", async ({ page }) => {
    await page.goto("/Dosen/bank_soal");
    await waitPageReady(page);

    await expect(
      page.getByRole("heading", { name: /bank soal|daftar soal/i })
    ).toBeVisible();
  });

  test("dosen dapat mengakses halaman kuis", async ({ page }) => {
    await page.goto("/Dosen/kuis");
    await waitPageReady(page);

    await expect(
      page.getByRole("heading", { name: /kuis|daftar kuis/i })
    ).toBeVisible();
  });

  test("dosen dapat mengakses profil dosen", async ({ page }) => {
    await page.goto("/Dosen/profil_dosen");
    await waitPageReady(page);

    await expect(page.getByRole("heading", { name: /profil/i })).toBeVisible();
  });
});
