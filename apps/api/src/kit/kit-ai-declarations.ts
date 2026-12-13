// Only use unambiguous, affirmative item counts to correct the model. Other
// wording, including quantities in packs instead of sheets, stays with the AI.
const smallNumbers: Record<string, number> = {
  không: 0, một: 1, hai: 2, ba: 3, bốn: 4, năm: 5, sáu: 6, bảy: 7, tám: 8, chín: 9, mười: 10,
};
const ownedList = /^(?:(?:cả nhóm|nhóm mình|mình|tôi|chúng tôi)\s+)?(?:đã\s+(?:có|mang(?: theo| sẵn)?|chuẩn bị)|có|mang sẵn|tự mang)\s+/u;
const changeOfIntent = /(?:^|\s)(?:nhưng|hoặc|chưa|muốn|cần|mua|thiếu|sẽ|định|để)(?:\s|$)/u;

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
      // A budget can precede an owned item ("có 800k và 10 tờ khăn giấy").
      if (/^\d+(?:k|tr\d*)$/u.test(token) && words.length === 0) continue;
      if (!Number.isSafeInteger(count)) break;
      const noun = words.join(' ');
      if (changeOfIntent.test(noun)) break;
      // Repeated mentions can be separate contributions, corrections or
      // shopping requests. Leave those to the model's full interpretation.
      if (/^(?:(?:cái|chiếc) )?bình (?:mang )?nước$/u.test(noun)) {
        if (normalized.match(/bình (?:mang )?nước/gu)?.length === 1) counts.set('drink_personal', count);
      } else if (/^tờ (?:khăn giấy|giấy)$/u.test(noun)) {
        if (normalized.match(/khăn giấy|tờ giấy/gu)?.length === 1) counts.set('tissue', count);
      }
    }
  }
  return counts;
}

export function explicitlyUndecidedPeople(text: string) {
  // A final declaration takes precedence over a guessed default. A later
  // statement such as "chốt lại 4 người" must still be interpreted by the AI.
  return /(?:^|[.,;!?\n])\s*(?:số người\s+chưa\s+(?:chốt|rõ|xác định)|chưa\s+(?:chốt|rõ|xác định)\s+số người)\s*[.!?]?\s*$/iu.test(text.normalize('NFC'));
}
