import { resolve } from "node:path";
import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { getCustomerSpriteSrc } from "../../src/components/visual-novel/AoCustomerSprite";
import {
  CUSTOMER_BANK,
  evaluateDecision,
  getDsr,
  getDsrLimit,
  selectRandomCustomers,
} from "../../src/components/visual-novel/aoSimulationData";

test("keeps all 30 client cases available in the documented categories", () => {
  expect(CUSTOMER_BANK).toHaveLength(30);
  expect(CUSTOMER_BANK.filter((customer) => customer.category === "green")).toHaveLength(10);
  expect(CUSTOMER_BANK.filter((customer) => customer.category === "yellow")).toHaveLength(10);
  expect(CUSTOMER_BANK.filter((customer) => customer.category === "red")).toHaveLength(10);
});

test("selects six distinct cases and includes every risk category", () => {
  let seed = 12_345;
  const random = () => {
    seed = (seed * 16807) % 2_147_483_647;
    return (seed - 1) / 2_147_483_646;
  };

  for (let attempt = 0; attempt < 50; attempt += 1) {
    const round = selectRandomCustomers(random);
    expect(round).toHaveLength(6);
    expect(new Set(round.map((customer) => customer.id)).size).toBe(6);
    expect(new Set(round.map((customer) => customer.category))).toEqual(new Set(["green", "yellow", "red"]));
  }
});

test("scores a conditional approval only when the selected mitigation is valid", () => {
  const sari = CUSTOMER_BANK.find((customer) => customer.caseNumber === 12);
  if (!sari) throw new Error("Case 12 is missing.");

  const offer = { amount: sari.requestedAmount, tenor: sari.requestedTenor };
  const correct = evaluateDecision(sari, "counter", offer, sari.requestedAkad, true, "skl");
  const incorrect = evaluateDecision(sari, "counter", offer, sari.requestedAkad, true, "ignore-kol2");

  expect(correct.score).toBe(100);
  expect(incorrect.score).toBeLessThan(100);
});

test("scores rejection of a red case as correct and full approval as a violation", () => {
  const robert = CUSTOMER_BANK.find((customer) => customer.caseNumber === 21);
  if (!robert) throw new Error("Case 21 is missing.");

  const offer = { amount: robert.requestedAmount, tenor: robert.requestedTenor };
  expect(evaluateDecision(robert, "reject", offer, robert.requestedAkad, true, "").score).toBe(100);
  expect(evaluateDecision(robert, "approve", offer, robert.requestedAkad, true, "").score).toBe(0);
});

test("keeps all green cases approvable under the shared 40% DSR limit", () => {
  expect(getDsrLimit()).toBe(40);
  for (const customer of CUSTOMER_BANK.filter((item) => item.category === "green")) {
    const offer = { amount: customer.requestedAmount, tenor: customer.requestedTenor };
    expect(getDsr(customer, offer)).toBeLessThanOrEqual(40);
    expect(evaluateDecision(customer, "approve", offer, customer.requestedAkad, true, "").score).toBe(100);
  }
});

test("allows a yellow DSR case only after the offer is reduced to the policy limit", () => {
  const andi = CUSTOMER_BANK.find((customer) => customer.caseNumber === 11);
  if (!andi) throw new Error("Case 11 is missing.");

  const startingOffer = { amount: andi.requestedAmount, tenor: andi.requestedTenor };
  const adjustedOffer = { amount: 130_000_000, tenor: 60 };

  expect(getDsr(andi, startingOffer)).toBeCloseTo(67.5, 1);
  expect(getDsr(andi, adjustedOffer)).toBeLessThanOrEqual(40);
  expect(evaluateDecision(andi, "counter", adjustedOffer, andi.requestedAkad, true, "reduce-payment").score).toBe(100);
});

test("provides a distinct high-resolution raster portrait for every customer case", async () => {
  const portraits = CUSTOMER_BANK.map((customer) => {
    const src = getCustomerSpriteSrc(customer);
    return {
      src,
      file: resolve(process.cwd(), "public", src.replace(/^\/+/, "")),
    };
  });
  expect(new Set(portraits.map(({ src }) => src)).size).toBe(30);

  for (const { file } of portraits) {
    const metadata = await sharp(file).metadata();
    expect(metadata.format).toBe("webp");
    expect(metadata.width).toBeGreaterThanOrEqual(1024);
    expect(metadata.height).toBeGreaterThanOrEqual(3072);
  }
});
