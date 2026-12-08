/**
 * Tes otentikasi: login Mahasiswa, Dosen, dan Admin.
 *
 * Jalankan dengan:
 *   npx playwright test tests/e2e/auth.spec.ts
 *
 * Pastikan variabel lingkungan TEST_*_EMAIL dan TEST_*_PASSWORD diisi
 * sesuai akun uji yang terdaftar di Supabase.
 */

import { test, expect } from "@playwright/test";
import { login, CRED, waitPageReady } from "./helpers";

test.describe("Autentikasi (Login)", () => {
  test("mahasiswa dapat login dan diarahkan ke peta", async ({ page }) => {
    await login(page, CRED.mahasiswa);
    await waitPageReady(page);

    // Mahasiswa diarahkan ke /game/map setelah login
    await expect(page).toHaveURL(/.*\/game\/map/);
    await expect(page.getByText(/Peta Petualangan/i)).toBeVisible();
  });

  test("dosen dapat login dan diarahkan ke dashboard dosen", async ({ page }) => {
    await login(page, CRED.dosen);
    await waitPageReady(page);

    await expect(page).toHaveURL(/\/Dosen/);
    await expect(
      page.getByRole("heading", { name: /dashboard dosen/i })
    ).toBeVisible();
  });

  test("admin dapat login dan diarahkan ke halaman admin", async ({ page }) => {
    await login(page, CRED.admin);
    await waitPageReady(page);

    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByRole("heading", { name: /admin/i })).toBeVisible();
  });

  test("login gagal dengan password salah", async ({ page }) => {
    await page.goto("/login");

    await page.getByLabel(/Login, email or phone number/i).fill(CRED.mahasiswa.email);
    await page.getByLabel(/Password/i).fill("salah123");
    await page.getByRole("button", { name: /Log in/i }).click();

    await expect(page.getByText(/Login ERROR|Invalid|salah/i)).toBeVisible();
  });
});
