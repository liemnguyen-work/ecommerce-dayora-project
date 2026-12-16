/**
 * Dữ liệu minh họa ở trang chủ, không thay cho báo giá và kiểm tra tồn kho của máy chủ.
 */

export type DemoScenario = 'PICNIC' | 'DATE' | 'BEACH';
export interface DemoItem {
  skuCode: string;
  type: 'seating' | 'drink_personal' | 'food_container' | 'tissue' | 'trash_bag';
  label: string;
  name: string;
  quantity: number;
  unitPrice: number;
  reason: string;
}
export interface KitDemoData {
  text: string;
  scenario: DemoScenario;
  label: string;
  people: number;
  budget: number | null;
  owned: string | null;
  items: DemoItem[];
}
// Dữ liệu minh họa được biên soạn sẵn. Kit Builder tính lại theo giá và tồn hiện hành khi khách mở bộ.
const tissue: DemoItem = { skuCode: 'DAY-VS-002', type: 'tissue', label: 'Khăn giấy', name: 'Khăn giấy khô gói 100 tờ', quantity: 1, unitPrice: 19000, reason: 'Một gói 100 tờ dùng chung cho cả nhóm.' };
const trash: DemoItem = { skuCode: 'DAY-VS-001', type: 'trash_bag', label: 'Túi thu gom rác', name: 'Túi thu gom rác 20 lít cuộn 20 túi', quantity: 1, unitPrice: 29000, reason: 'Mang túi đựng rác để giữ nơi vui chơi sạch sẽ.' };
export const DEMO_SHIPPING = 30000;
/**
 * Tính tổng minh họa từ số lượng và giá của tình huống đang trình bày.
 */
export function demoTotals(items: readonly DemoItem[]) {
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  return { subtotal, shipping: DEMO_SHIPPING, total: subtotal + DEMO_SHIPPING };
}
export const kitDemos: KitDemoData[] = [
  {
    text: '5 người đi biển Chủ nhật, tầm 900k, đã có 1 thảm 4 người', scenario: 'BEACH', label: 'Đi biển trong ngày', people: 5, budget: 900000, owned: '1 thảm 4 người',
    items: [
      { skuCode: 'DAY-TM-004', type: 'seating', label: 'Thảm / chỗ ngồi', name: 'Thảm picnic cá nhân', quantity: 1, unitPrice: 89000, reason: 'Cần chỗ cho 5 người, đã có 4. Bổ sung 1 thảm cá nhân.' },
      { skuCode: 'DAY-BL-003', type: 'drink_personal', label: 'Bình mang nước', name: 'Bình nước cá nhân 500 ml', quantity: 5, unitPrice: 129000, reason: 'Mỗi người một bình, chuẩn bị 5 bình cho cả nhóm.' },
      { ...tissue, reason: 'Cần 50 tờ cho nhóm, một gói 100 tờ là đủ.' },
      { ...trash, reason: 'Cần 5 túi rời, chọn một cuộn 20 túi.' },
    ],
  },
  {
    text: 'Hẹn hò 2 người buổi chiều, khoảng 500 nghìn', scenario: 'DATE', label: 'Hẹn hò buổi chiều', people: 2, budget: 500000, owned: null,
    items: [
      { skuCode: 'DAY-TM-001', type: 'seating', label: 'Thảm / chỗ ngồi', name: 'Thảm picnic gấp gọn 2 người', quantity: 1, unitPrice: 149000, reason: 'Một thảm có đủ chỗ cho hai người ngồi bên nhau.' },
      { skuCode: 'DAY-BL-003', type: 'drink_personal', label: 'Bình mang nước', name: 'Bình nước cá nhân 500 ml', quantity: 2, unitPrice: 129000, reason: 'Hai người, hai bình nước riêng để tiện mang theo.' },
      tissue, trash,
    ],
  },
  {
    text: 'Picnic cả nhà 4 người cuối tuần', scenario: 'PICNIC', label: 'Picnic ăn nhẹ', people: 4, budget: null, owned: null,
    items: [
      { skuCode: 'DAY-TM-002', type: 'seating', label: 'Thảm / chỗ ngồi', name: 'Thảm picnic gấp gọn 4 người', quantity: 1, unitPrice: 229000, reason: 'Một thảm đủ chỗ cho cả nhà bốn người.' },
      { skuCode: 'DAY-BL-001', type: 'drink_personal', label: 'Bình mang nước', name: 'Bình nước cá nhân 750 ml', quantity: 4, unitPrice: 159000, reason: 'Mỗi người một bình, chuẩn bị bốn bình nước.' },
      { skuCode: 'DAY-HD-002', type: 'food_container', label: 'Hộp đựng thức ăn', name: 'Hộp đựng thực phẩm 600 ml', quantity: 4, unitPrice: 59000, reason: 'Bốn hộp riêng để chia phần ăn nhẹ cho cả nhóm.' },
      tissue, trash,
    ],
  },
];
