"use client";

import CharacterSprite from "@/components/visual-novel/CharacterSprite";
import type { Expression } from "@/lib/game/characterRegistry";
import type { Customer } from "./aoSimulationData";

type Props = {
  customer: Customer;
  expression: Expression;
  spotlight: "active" | "dim";
};

export function getCustomerSpriteSrc(customer: Customer) {
  if (customer.spriteSrc) return customer.spriteSrc;
  const caseNumber = String(customer.caseNumber).padStart(2, "0");
  return `/game/ao-customers/ao-case-${caseNumber}.webp`;
}

export default function AoCustomerSprite({ customer, expression, spotlight }: Props) {
  const portrait = getCustomerSpriteSrc(customer);
  return (
    <CharacterSprite
      src={portrait}
      portraitSrc={portrait}
      name={customer.name}
      alt={`${customer.name}, ${customer.age} tahun, ${customer.job}`}
      expression={expression}
      position="left"
      spotlight={spotlight}
      framing="half"
    />
  );
}
