export interface KitInput {
  scenario: string;
  people: number;
  budget?: number;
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
  stock: number;
  reserved: number;
}

/** Compute the kit from the provided rules and stock snapshot. */
export function buildKitSnapshot(input: KitInput, rules: KitRule[], skus: KitSku[]) {
  const used = new Map<string, number>();
  const warnings: string[] = [];
  const lines = rules
    .filter((rule) => rule.scenario === input.scenario)
    .map((rule) => {
      const required = rule.perPerson * input.people;
      const owned = (input.owned ?? [])
        .filter((item) => item.useType === rule.useType)
        .reduce((total, item) => total + (item.quantity ?? 0) * (rule.mode === 'shared' ? (item.capacityPeople ?? 0) : 1), 0);
      const toBuy = Math.max(0, required - owned);
      const unitCapacity = (sku: KitSku) => rule.mode === 'shared' ? sku.capacityPeople ?? 0 : sku.unitQty;
      const needed = (sku: KitSku) => Math.ceil(toBuy / unitCapacity(sku));
      const candidates = skus.filter((sku) =>
        sku.useType === rule.useType && sku.status === 'ACTIVE' && unitCapacity(sku) > 0 &&
        sku.stock - sku.reserved - (used.get(sku.id) ?? 0) >= needed(sku),
      );
      candidates.sort((a, b) => {
        const totalDifference = needed(a) * (a.salePrice ?? a.price) - needed(b) * (b.salePrice ?? b.price);
        return totalDifference || needed(a) - needed(b) || a.code.localeCompare(b.code);
      });
      const selected = toBuy > 0 ? candidates[0] ?? null : null;
      const quantity = selected ? Math.ceil(toBuy / unitCapacity(selected)) : 0;
      const lineTotal = selected ? quantity * (selected.salePrice ?? selected.price) : 0;
      if (selected) used.set(selected.id, (used.get(selected.id) ?? 0) + quantity);
      if (toBuy > 0 && !selected && rule.kind === 'ESSENTIAL') warnings.push(`Thiếu hạng mục thiết yếu: ${rule.useType}`);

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

  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  // The actual shipping charge depends on the delivery address at checkout.
  const shippingFee = 30000;
  const total = subtotal + shippingFee;
  const overBy = input.budget === undefined ? 0 : Math.max(0, total - input.budget);

  return { lines, complete: warnings.length === 0, warnings, subtotal, shippingFee, shippingFeeEstimated: true, total, overBy, overBudget: overBy > 0 };
}
