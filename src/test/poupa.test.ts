import { describe, expect, it } from "vitest";
import {
  CHALLENGE_52_TOTAL,
  computeGoalProgress,
  formatEUR,
  get52WeekSchedule,
  parsePositiveAmount,
} from "@/lib/poupa";

describe("Poupa+ regras de domínio", () => {
  it("valida apenas montantes positivos", () => {
    expect(parsePositiveAmount("25")).toBe(25);
    expect(parsePositiveAmount("12,50")).toBe(12.5);
    expect(parsePositiveAmount("0")).toBeNull();
    expect(parsePositiveAmount("-10")).toBeNull();
    expect(parsePositiveAmount("abc")).toBeNull();
    expect(parsePositiveAmount("")).toBeNull();
  });

  it("gera o desafio das 52 semanas crescente e decrescente com total de 1378 EUR", () => {
    const asc = get52WeekSchedule("ascending_52", "2026-01-01");
    expect(asc).toHaveLength(52);
    expect(asc[0]?.suggestedAmount).toBe(1);
    expect(asc[51]?.suggestedAmount).toBe(52);
    expect(asc[51]?.cumulativeSuggested).toBe(CHALLENGE_52_TOTAL);

    const desc = get52WeekSchedule("descending_52", "2026-01-01");
    expect(desc).toHaveLength(52);
    expect(desc[0]?.suggestedAmount).toBe(52);
    expect(desc[51]?.suggestedAmount).toBe(1);
    expect(desc[51]?.cumulativeSuggested).toBe(CHALLENGE_52_TOTAL);
  });

  it("distingue o valor sugerido do valor efetivamente poupado com depósitos flexíveis", () => {
    const progress = computeGoalProgress(
      { target_amount: CHALLENGE_52_TOTAL, challenge_type: "ascending_52", start_date: "2026-01-01" },
      [{ amount: 50 }, { amount: 25.5 }],
      new Date(2026, 0, 15), // semana 3 -> sugerido acumulado 1+2+3 = 6
    );
    expect(progress.totalDeposited).toBe(75.5);
    expect(progress.suggestedToDate).toBe(6);
    expect(progress.differenceFromSuggested).toBe(69.5);
    expect(progress.remainingAmount).toBe(1302.5);
  });

  it("formata valores em EUR pt-PT", () => {
    const formatted = formatEUR(1378);
    expect(formatted).toContain("1378");
    expect(formatted).toContain("€");
  });
});