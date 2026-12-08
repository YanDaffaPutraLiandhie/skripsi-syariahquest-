/**
 * Helpers reusable untuk tes E2E Syariah-Quest.
 *
 * Semua kredensial diambil dari variabel lingkungan agar tidak ada secret
 * yang dicoret ke dalam repo. Contoh file .env.test:
 *
 *   TEST_MAHASISWA_EMAIL=mhs@example.com
 *   TEST_MAHASISWA_PASSWORD=rahasia123
 *   TEST_DOSEN_EMAIL=dosen@example.com
 *   TEST_DOSEN_PASSWORD=rahasia123
 *   TEST_ADMIN_EMAIL=admin@example.com
 *   TEST_ADMIN_PASSWORD=rahasia123
 */

import { expect, type Page } from "@playwright/test";

export const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";

export const CRED = {
  mahasiswa: {
    email: process.env.TEST_MAHASISWA_EMAIL ?? "mahasiswa@example.com",
    password: process.env.TEST_MAHASISWA_PASSWORD ?? "password123",
  },
  dosen: {
    email: process.env.TEST_DOSEN_EMAIL ?? "dosen@example.com",
    password: process.env.TEST_DOSEN_PASSWORD ?? "password123",
  },
  admin: {
    email: process.env.TEST_ADMIN_EMAIL ?? "admin@example.com",
    password: process.env.TEST_ADMIN_PASSWORD ?? "password123",
  },
};

/** Masuk ke halaman login dan lakukan login dengan kredensial yang diberikan. */
export async function login(page: Page, { email, password }: { email: string; password: string }) {
  await page.goto("/login");

  await expect(page.getByLabel(/Login, email or phone number/i)).toBeVisible();
  await expect(page.getByLabel(/Password/i)).toBeVisible();

  await page.getByLabel(/Login, email or phone number/i).fill(email);
  await page.getByLabel(/Password/i).fill(password);
  await page.getByRole("button", { name: /Log in/i }).click();

  // Tunggu redirect keluar dari /login
  await expect(page).not.toHaveURL(/.*\/login/);
}

/** Kembali ke halaman login (untuk uji logout). */
export async function gotoLogin(page: Page) {
  await page.goto("/login");
  await expect(page.getByRole("button", { name: /Log in/i })).toBeVisible();
}

/** Tunggu hingga navigasi selesai dan halaman utama sudah tidak loading. */
export async function waitPageReady(page: Page) {
  await page.waitForLoadState("networkidle");
}
