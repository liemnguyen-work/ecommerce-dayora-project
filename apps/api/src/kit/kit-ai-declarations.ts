/**
 * Hiệu chỉnh kết quả AI bằng số lượng đồ mang sẵn và thông tin số người được khai báo rõ.
 */

// Chỉ dùng số lượng vật dụng được khẳng định rõ ràng để hiệu chỉnh kết quả AI.
// Các cách diễn đạt còn mơ hồ hoặc khác đơn vị cần tiếp tục được AI diễn giải theo ngữ cảnh.
const smallNumbers: Record<string, number> = {
  không: 0, một: 1, hai: 2, ba: 3, bốn: 4, năm: 5, sáu: 6, bảy: 7, tám: 8, chín: 9, mười: 10,
};
const ownedList = /^(?:(?:cả nhóm|nhóm mình|mình|tôi|chúng tôi)\s+)?(?:đã\s+(?:có|mang(?: theo| sẵn)?|chuẩn bị)|có|mang sẵn|tự mang)\s+/u;
const changeOfIntent = /(?:^|\s)(?:nhưng|hoặc|chưa|muốn|cần|mua|thiếu|sẽ|định|để)(?:\s|$)/u;

/**
 * Trích số lượng đồ mang sẵn có đơn vị và ý nghĩa rõ ràng, bỏ qua cách diễn đạt có thể bị hiểu
 * nhầm.
 */
export function declaredOwnedQuantities(text: string) {
  const normalized = text.normalize('NFC').toLowerCase().replace(/[ \t]+/gu, ' ');
  const counts = new Map<string, number>();
  for (const clause of normalized.split(/[.,;!?\n]/u)) {
    const trimmed = clause.trim();
    const list = trimmed.match(ownedList);
    if (!list) continue;
    for (const item of trimmed.slice(list[0].length).split(/\s+và\s+/u)) {
      const [token, ...words] = item.trim().split(/\s+/u);
      const count = /^\d+$/u.test(token) ? Number(token) : smallNumbers[token];
      // Ngân sách có thể xuất hiện trước vật dụng mang sẵn, ví dụ "có 800k và 10 tờ khăn giấy".
      if (/^\d+(?:k|tr\d*)$/u.test(token) && words.length === 0) continue;
      if (!Number.isSafeInteger(count)) break;
      const noun = words.join(' ');
      if (changeOfIntent.test(noun)) break;
      // Một vật dụng được nhắc nhiều lần có thể là phần đóng góp, đính chính hoặc
      // yêu cầu mua thêm. Để AI diễn giải đầy đủ thay vì tự cộng các số lượng này.
      if (/^(?:(?:cái|chiếc) )?bình (?:mang )?nước$/u.test(noun)) {
        if (normalized.match(/bình (?:mang )?nước/gu)?.length === 1) counts.set('drink_personal', count);
      } else if (/^tờ (?:khăn giấy|giấy)$/u.test(noun)) {
        if (normalized.match(/khăn giấy|tờ giấy/gu)?.length === 1) counts.set('tissue', count);
      }
    }
  }
  return counts;
}

/**
 * Nhận diện câu khách chưa chốt số người để giao diện yêu cầu bổ sung thay vì tự suy đoán.
 */
export function explicitlyUndecidedPeople(text: string) {
  // Khai báo rõ ràng được ưu tiên hơn giá trị suy đoán mặc định. Câu đính chính
  // xuất hiện sau như "chốt lại 4 người" vẫn cần AI diễn giải theo ngữ cảnh.
  return /(?:^|[.,;!?\n])\s*(?:số người\s+chưa\s+(?:chốt|rõ|xác định)|chưa\s+(?:chốt|rõ|xác định)\s+số người)\s*[.!?]?\s*$/iu.test(text.normalize('NFC'));
}
