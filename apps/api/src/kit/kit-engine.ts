/**
 * Bộ tính toán Kit thuần: nhu cầu, đồ mang sẵn, sức chứa, tồn kho và ngân sách.
 */

import { shippingFee as calculateShippingFee, type ShippingRate } from '../pricing/shipping.js';
export interface KitInput {
  scenario: string;
  people: number;
  budget?: number;
  owned?: Array<{ useType: string; quantity?: number; capacityPeople?: number }>;
  lines?: Array<{ ruleId: string; skuId?: string | null; quantity?: number; selected: boolean }>;
  change?: { ruleId: string; skuId?: string; quantity?: number };
}

export interface KitRule {
  id: string;
  scenario: string;
  useType: string;
  mode: string;
  kind: string;
  perPerson: number;
  unit?: string;
}

export interface KitSku {
  id: string;
  code: string;
  useType: string;
  scenarios: string[];
  price: number;
  salePrice?: number | null;
  unitQty: number;
  unit?: string;
  capacityPeople?: number | null;
  status: string;
  stock: number;
  reserved: number;
}

const useTypeLabels: Record<string, string> = {
  seating: 'Thảm / chỗ ngồi',
  drink_personal: 'Bình mang nước',
  food_container: 'Hộp đựng đồ ăn',
  drink_cup: 'Ly uống tại chỗ',
  utensils: 'Dụng cụ ăn cá nhân',
  tissue: 'Khăn giấy',
  trash_bag: 'Túi thu gom rác',
};
/**
 * Chọn SKU đang hoạt động, đúng công dụng và tình huống của quy tắc trước khi tính khả năng đáp
 * ứng.
 */
export function eligible(rule: KitRule, skus: KitSku[]): KitSku[] {
  return skus.filter((sku) => sku.useType === rule.useType && sku.scenarios.includes(rule.scenario) && sku.status === 'ACTIVE' &&
    (rule.mode === 'shared' ? (sku.capacityPeople ?? 0) : sku.unitQty) > 0 && sku.stock - sku.reserved > 0);
}

export class KitAdjustmentError extends Error {
  /**
   * Khởi tạo lỗi có mã hoặc dữ liệu cần thiết để bên gọi phân biệt và xử lý đúng trường hợp.
   */
  constructor(public readonly ruleId: string, message: string, public readonly overBy?: number) {
    super(message);
    this.name = 'KitAdjustmentError';
  }
}

/** Tính bộ đồ dùng theo quy tắc và dữ liệu tồn kho, trừ vật dụng đã có trước khi xác định lượng cần mua. */
export function buildKitSnapshot(input: KitInput, rules: KitRule[], skus: KitSku[], shippingRate: ShippingRate) {
  // Đối chiếu yêu cầu đổi món với bộ trước khi thay đổi để phát hiện tác động tới ngân sách.
  const beforeChange: { total: number; lines: Array<{ ruleId: string; sku: KitSku | null; quantity: number }> } | undefined = input.change
    ? buildKitSnapshot({ ...input, change: undefined }, rules, skus, shippingRate)
    : undefined;
  const used = new Map<string, number>();
  const warnings: string[] = [];
  const scenarioRules = rules.filter((rule) => rule.scenario === input.scenario);
  const adjustments = new Map<string, NonNullable<KitInput['lines']>[number]>();
  for (const adjustment of input.lines ?? []) {
    if (!scenarioRules.some((rule) => rule.id === adjustment.ruleId) || adjustments.has(adjustment.ruleId)) {
      throw new KitAdjustmentError(adjustment.ruleId, 'Hạng mục điều chỉnh không hợp lệ hoặc bị trùng.');
    }
    adjustments.set(adjustment.ruleId, adjustment);
  }
  if (input.change) {
    const { ruleId, skuId, quantity } = input.change;
    if (!scenarioRules.some((rule) => rule.id === ruleId)) {
      throw new KitAdjustmentError(ruleId, 'H\u1ea1ng m\u1ee5c \u0111i\u1ec1u ch\u1ec9nh kh\u00f4ng h\u1ee3p l\u1ec7.');
    }
    const previous = beforeChange?.lines.find((line) => line.ruleId === ruleId);
    if ((skuId === undefined && quantity === undefined) || (skuId !== undefined && (typeof skuId !== 'string' || !skuId.trim()))) {
      throw new KitAdjustmentError(ruleId, 'Thay \u0111\u1ed5i b\u1ed9 kh\u00f4ng h\u1ee3p l\u1ec7.');
    }
    const targetSkuId = skuId ?? previous?.sku?.id;
    if (!targetSkuId) throw new KitAdjustmentError(ruleId, 'Ch\u01b0a ch\u1ecdn s\u1ea3n ph\u1ea9m \u0111\u1ec3 \u0111i\u1ec1u ch\u1ec9nh s\u1ed1 l\u01b0\u1ee3ng.');
    adjustments.set(ruleId, { ruleId, skuId: targetSkuId, quantity: quantity ?? (skuId !== undefined ? undefined : previous?.quantity), selected: true });
  }
  const lines = scenarioRules
    .map((rule) => {
      const label = useTypeLabels[rule.useType] ?? 'Hạng mục';
      const required = rule.perPerson * input.people;
      const owned = (input.owned ?? [])
        .filter((item) => item.useType === rule.useType)
        .reduce((total, item) => total + (item.quantity ?? 0) * (rule.mode === 'shared' ? (item.capacityPeople ?? 0) : 1), 0);
      const toBuy = Math.max(0, required - owned);
      /**
       * Quy đổi một SKU thành sức chứa theo người hoặc số đơn vị sử dụng theo kiểu quy tắc.
       */
      const unitCapacity = (sku: KitSku) => rule.mode === 'shared' ? sku.capacityPeople ?? 0 : sku.unitQty;
      /**
       * Làm tròn lên số lượng phải mua để đáp ứng phần nhu cầu còn thiếu của hạng mục.
       */
      const needed = (sku: KitSku) => Math.ceil(toBuy / unitCapacity(sku));
      const candidates = eligible(rule, skus).filter((sku) =>
        sku.stock - sku.reserved - (used.get(sku.id) ?? 0) >= needed(sku),
      );
      candidates.sort((a, b) => {
        const totalDifference = needed(a) * (a.salePrice ?? a.price) - needed(b) * (b.salePrice ?? b.price);
        return totalDifference || needed(a) - needed(b) || a.code.localeCompare(b.code);
      });
      const adjustment = adjustments.get(rule.id);
      let selected = toBuy > 0 && rule.kind === 'ESSENTIAL' ? candidates[0] ?? null : null;
      let quantity = selected ? needed(selected) : 0;
      if (adjustment?.selected) {
        const requested = adjustment.skuId ? skus.find((sku) => sku.id === adjustment.skuId) : (selected ?? candidates[0]);
        if (!requested || !eligible(rule, [requested]).length) {
          throw new KitAdjustmentError(rule.id, 'SKU không phù hợp công dụng, sức chứa hoặc không còn bán.');
        }
        const requestedQuantity = adjustment.quantity ?? needed(requested);
        if (!Number.isSafeInteger(requestedQuantity) || requestedQuantity < 0 || requestedQuantity * unitCapacity(requested) < toBuy) {
          throw new KitAdjustmentError(rule.id, 'Số lượng hoặc sức chứa không đủ đáp ứng nhu cầu.');
        }
        if (requestedQuantity > requested.stock - requested.reserved - (used.get(requested.id) ?? 0)) {
          throw new KitAdjustmentError(rule.id, 'Số lượng vượt tồn khả dụng.');
        }
        selected = requested;
        quantity = requestedQuantity;
      } else if (adjustment && !adjustment.selected) {
        selected = null;
        quantity = 0;
      }
      const lineTotal = selected ? quantity * (selected.salePrice ?? selected.price) : 0;
      if (selected) used.set(selected.id, (used.get(selected.id) ?? 0) + quantity);
      if (toBuy > 0 && !selected && rule.kind === 'ESSENTIAL') warnings.push(`Thiếu hạng mục thiết yếu: ${label}`);

      return {
        ruleId: rule.id,
        useType: rule.useType,
        label,
        required,
        owned,
        toBuy,
        reason: selected ? `Cần ${required} ${rule.unit || 'đơn vị'}, đã có ${owned}; mua ${quantity} ${selected.unit || 'đơn vị'}.` : 'Chưa chọn hạng mục này.',
        selected: selected !== null,
        sku: selected,
        quantity,
        lineTotal,
        minimumQuantity: selected ? Math.max(1, needed(selected)) : 0,
      };
    });

  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  // Phí giao hàng thực tế phụ thuộc địa chỉ được xác nhận tại bước checkout.
  const shippingFee = calculateShippingFee({ ...shippingRate, freeFromValue: null }, subtotal);
  const total = subtotal + shippingFee;
  if (input.change && input.budget !== undefined && beforeChange && total > input.budget && total > beforeChange.total) {
    throw new KitAdjustmentError(input.change.ruleId, 'Thay \u0111\u1ed5i l\u00e0m t\u0103ng t\u1ed5ng ti\u1ec1n v\u01b0\u1ee3t ng\u00e2n s\u00e1ch.', total - input.budget);
  }
  const overBy = input.budget === undefined ? 0 : Math.max(0, total - input.budget);

  return { lines, complete: warnings.length === 0, warnings, subtotal, shippingFee, shippingFeeEstimated: true, total, overBy, overBudget: overBy > 0 };
}
