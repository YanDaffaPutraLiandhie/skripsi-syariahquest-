/**
 * Tes fitur Admin: login → dashboard admin → modul → users → bank soal → log activity.
 *
 * Jalankan dengan:
 *   npx playwright test tests/e2e/admin.spec.ts
 *
 * Pastikan variabel lingkungan TEST_ADMIN_* diisi.
 */

import { test, expect } from "@playwright/test";
import { login, CRED, waitPageReady } from "./helpers";

test.describe("Admin", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, CRED.admin);
    await waitPageReady(page);
  });

  test("dashboard admin menampilkan ringkasan sistem", async ({ page }) => {
    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByRole("heading", { name: /admin/i })).toBeVisible();
  });

  test("admin dapat mengakses manajemen modul", async ({ page }) => {
    await page.goto("/admin/modul");
    await waitPageReady(page);

    await expect(
      page.getByRole("heading", { name: /modul|daftar modul/i })
    ).toBeVisible();
  });

  test("admin dapat mengakses manajemen pengguna", async ({ page }) => {
    await page.goto("/admin/users");
    await waitPageReady(page);

    await expect(
      page.getByRole("heading", { name: /user|pengguna|daftar user/i })
    ).toBeVisible();
  });

  test("admin dapat mengakses bank soal", async ({ page }) => {
    await page.goto("/admin/bank-soal");
    await waitPageReady(page);

    await expect(
      page.getByRole("heading", { name: /bank soal|daftar soal/i })
    ).toBeVisible();
  });

  test("admin dapat mengakses log aktivitas", async ({ page }) => {
    await page.goto("/admin/log-activity");
    await waitPageReady(page);

    await expect(
      page.getByRole("heading", { name: /log aktivitas|aktivitas/i })
    ).toBeVisible();
  });

  test("admin dapat mengakses daftar level", async ({ page }) => {
    await page.goto("/admin/level");
    await waitPageReady(page);

    await expect(
      page.getByRole("heading", { name: /level|tingkat/i })
    ).toBeVisible();
  });
});
