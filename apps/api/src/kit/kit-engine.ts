export interface KitInput {
  scenario: string;
  people: number;
  owned?: Array<{ useType: string; quantity?: number }>;
}

export interface KitRule {
  id: string;
  scenario: string;
  useType: string;
  mode: string;
  kind: string;
  perPerson: number;
}

/** First step: compute personal needs. SKU selection is implemented later. */
export function buildKitSnapshot(input: KitInput, rules: KitRule[], _skus: unknown[]) {
  // SKU data is accepted for the planned contract but not used in this step.
  void _skus;
  const lines = rules
    .filter((rule) => rule.scenario === input.scenario && rule.mode === 'personal')
    .map((rule) => {
      const required = rule.perPerson * input.people;
      const owned = (input.owned ?? [])
        .filter((item) => item.useType === rule.useType)
        .reduce((total, item) => total + (item.quantity ?? 0), 0);
      const toBuy = Math.max(0, required - owned);

      return {
        ruleId: rule.id,
        useType: rule.useType,
        required,
        owned,
        toBuy,
        reason: `Công dụng ${rule.useType}: cần ${required}, đã có ${owned}; còn thiếu ${toBuy}.`,
        // No SKU or package has been selected in this step.
        quantity: 0,
      };
    });

  return { lines };
}
