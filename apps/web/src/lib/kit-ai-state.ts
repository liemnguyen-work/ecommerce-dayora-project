/**
 * Trạng thái chuyến đi và câu hỏi bổ sung được dùng sau phản hồi AI.
 */

export type TripScenario = 'PICNIC' | 'DATE' | 'BEACH';
export type TripOwned = { useType: string; quantity?: number; capacityPeople?: number };
export type AiTrip = { scenario: TripScenario | null; people: number | null; budget: number | null; owned: TripOwned[] };
export type AiParse = AiTrip & { note: string; aiInteractionId?: string };
export const ownedNames: Record<string, string> = { seating: 'Thảm picnic', drink_personal: 'Bình nước', tissue: 'Khăn giấy', food_container: 'Hộp đựng thức ăn', drink_cup: 'Ly hoặc cốc', utensils: 'Dụng cụ ăn uống' };
export const scenarioNames = { PICNIC: 'Picnic ăn nhẹ', DATE: 'Hẹn hò buổi chiều', BEACH: 'Đi biển trong ngày' };
/**
 * Tạo thông tin chuyến đi rỗng để bắt đầu phiên mô tả mới.
 */
export const emptyTrip = (): AiTrip => ({ scenario: null, people: null, budget: null, owned: [] });
/**
 * Kiểm tra cấu trúc phản hồi trước khi sử dụng để điền biểu mẫu.
 */
export function validAiTrip(value: unknown): value is AiParse {
  if (!value || typeof value !== 'object') return false;
  const trip = value as AiParse;
  return (trip.scenario === null || Object.hasOwn(scenarioNames, trip.scenario)) &&
    (trip.people === null || (Number.isInteger(trip.people) && trip.people >= 1 && trip.people <= 8)) &&
    (trip.budget === null || (Number.isSafeInteger(trip.budget) && trip.budget > 0)) &&
    typeof trip.note === 'string' && Array.isArray(trip.owned) && trip.owned.length <= 6 &&
    new Set(trip.owned.map(item => item?.useType)).size === trip.owned.length &&
    trip.owned.every(item => item && Object.hasOwn(ownedNames, item.useType) &&
      (item.quantity === undefined || (Number.isInteger(item.quantity) && item.quantity >= 1 && item.quantity <= (item.useType === 'tissue' ? 10000 : 20))) &&
      (item.capacityPeople === undefined || (item.useType === 'seating' && Number.isInteger(item.capacityPeople) && item.capacityPeople >= 1 && item.capacityPeople <= 99)));
}
export type TripQuestion = { key: string; label: string; max: number; choices: number[] };
/**
 * Xác định các thông tin còn thiếu cần hỏi lại người dùng.
 */
export function tripQuestions(trip: AiTrip): TripQuestion[] {
  const questions: TripQuestion[] = [];
  if (trip.people === null) questions.push({ key: 'people', label: 'Chuyến đi có bao nhiêu người?', max: 8, choices: [2, 4, 6, 8] });
  for (const item of trip.owned) {
    if (item.quantity === undefined) questions.push({ key: 'quantity:' + item.useType, label: 'Bạn mang sẵn bao nhiêu ' + ownedNames[item.useType].toLocaleLowerCase('vi') + (item.useType === 'tissue' ? ' (tờ)?' : '?'), max: item.useType === 'tissue' ? 10000 : 20, choices: [1, 2, 4] });
    if (item.useType === 'seating' && item.capacityPeople === undefined) questions.push({ key: 'capacity:seating', label: 'Mỗi thảm bạn mang đủ chỗ cho bao nhiêu người?', max: 99, choices: [2, 4, 6] });
  }
  return questions;
}
/**
 * Ghép một câu trả lời đã kiểm tra vào trường tương ứng của chuyến đi.
 */
export function answerTripQuestion(trip: AiTrip, key: string, value: number): AiTrip {
  const question = tripQuestions(trip).find(item => item.key === key);
  if (!question || !Number.isInteger(value) || value < 1 || value > question.max) return trip;
  if (key === 'people') return { ...trip, people: value };
  const [field, type] = key.split(':');
  return { ...trip, owned: trip.owned.map(item => item.useType === type ? { ...item, [field === 'capacity' ? 'capacityPeople' : 'quantity']: value } : item) };
}

/**
 * Diễn giải một nhóm đồ đã có thành dòng thông tin để người dùng kiểm tra.
 */
export function suppliedLine(line: { sku: unknown; required?: number; owned?: number; toBuy?: number }) {
  return !line.sku && typeof line.required === 'number' && line.required > 0 && typeof line.owned === 'number' && line.owned >= line.required && line.toBuy === 0;
}
