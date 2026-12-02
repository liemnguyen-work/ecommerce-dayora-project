export interface KitInput {
  scenario: string;
  people: number;
  owned?: Array<{ useType: string; quantity?: number; capacityPeople?: number }>;
}

export interface KitRule {
  id: string;
  scenario: string;
  useType: string;
  mode: string;
  kind: string;
  perPerson: number;
}

export interface KitSku {
  id: string;
  code: string;
  useType: string;
  price: number;
  salePrice?: number | null;
  unitQty: number;
  capacityPeople?: number | null;
  status: string;
}

/** Intermediate step: SKU selection will be refined to account for stock. */
export function buildKitSnapshot(input: KitInput, rules: KitRule[], skus: KitSku[]) {
  const lines = rules
    .filter((rule) => rule.scenario === input.scenario)
    .map((rule) => {
      const required = rule.perPerson * input.people;
      const owned = (input.owned ?? [])
        .filter((item) => item.useType === rule.useType)
        .reduce((total, item) => total + (item.quantity ?? 0) * (rule.mode === 'shared' ? (item.capacityPeople ?? 0) : 1), 0);
      const toBuy = Math.max(0, required - owned);
      const unitCapacity = (sku: KitSku) => rule.mode === 'shared' ? sku.capacityPeople ?? 0 : sku.unitQty;
      const selected = toBuy > 0 ? skus.find((sku) => sku.useType === rule.useType && sku.status === 'ACTIVE' && unitCapacity(sku) > 0) ?? null : null;
      const quantity = selected ? Math.ceil(toBuy / unitCapacity(selected)) : 0;
      const lineTotal = selected ? quantity * (selected.salePrice ?? selected.price) : 0;

      return {
        ruleId: rule.id,
        useType: rule.useType,
        required,
        owned,
        toBuy,
        reason: `Công dụng ${rule.useType}: cần ${required}, đã có ${owned}; còn thiếu ${toBuy}.`,
        sku: selected,
        quantity,
        lineTotal,
      };
    });

  return { lines };
}
