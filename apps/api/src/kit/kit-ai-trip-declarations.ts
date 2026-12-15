import type { KitAiContextDto } from './kit.dto';

const words: Record<string, number> = { mot: 1, hai: 2, ba: 3, bon: 4, nam: 5, sau: 6, bay: 7, tam: 8, chin: 9, muoi: 10 };
const number = '-?\\d+|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi';
const money = /(?<![\w.])(-?\d+(?:[.,]\d+)*)\s*(trieu|tr|nghin|ngan|k|dong|vnd|d)(\d+)?(?!\w)/gu;
const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/giu, 'd').toLowerCase().replace(/\s+/gu, ' ').trim();
const asNumber = (text: string) => words[text] ?? Number(text);

function amount(raw: string, unit: string, tail?: string) {
  // Grouped VND (600.000 / 1,200,000) versus decimal units (1,5 triệu).
  const grouped = /^-?\d{1,3}(?:[.,]\d{3})+$/u.test(raw);
  const base = Number(grouped ? raw.replace(/[.,]/gu, '') : raw.replace(',', '.'));
  const multiplier = unit === 'tr' || unit === 'trieu' ? 1000000 : ['k', 'nghin', 'ngan'].includes(unit) ? 1000 : 1;
  return base * multiplier + (tail && multiplier === 1000000 ? Number('0.' + tail) * multiplier : 0);
}

// Only literal, unambiguous declarations override a valid model response.
// This never selects products or changes the Kit Engine's money/stock rules.
export function declaredTripFields(text: string, context?: Pick<KitAiContextDto, 'people' | 'budget'>) {
  const input = normalize(text);
  const result: { people?: number | null; budget?: number | null } = {};
  const peopleEvents: Array<{ index: number; value: number | null }> = [];
  for (const match of input.matchAll(new RegExp('(?<![\\w.])(' + number + ')\\s*nguoi\\b', 'gu'))) {
    const index = match.index;
    const prefix = input.slice(0, index).split(/[.,;!?\n]/u).at(-1) ?? '';
    // "có 1 thảm 4 người", "thảm đủ 4 người" describe owned capacity.
    if (/\b(?:tham|suc chua|cho ngoi|du cho|binh|hop)\b/u.test(prefix) || /\b(?:khong phai|chua chot|chua ro)\s*$/u.test(prefix)) continue;
    if (/\d\s*(?:k|tr|trieu|dong|vnd)\s*$/u.test(prefix)) continue;
    let value = asNumber(match[1]);
    const relative = prefix.match(/\b(them|tang|bot|giam)\s*$/u);
    if (relative) {
      if (context?.people == null) { peopleEvents.push({ index, value: null }); continue; }
      value = context.people + (['bot', 'giam'].includes(relative[1]) ? -value : value);
    }
    peopleEvents.push({ index, value });
  }
  for (const match of input.matchAll(/(?:so nguoi\s+(?:chua chot|chua ro|chua xac dinh)|(?:chua chot|chua ro|chua xac dinh)\s+so nguoi)/gu)) peopleEvents.push({ index: match.index, value: null });
  if (peopleEvents.length) result.people = peopleEvents.sort((a, b) => a.index - b.index).at(-1)!.value;

  const budgets: Array<{ index: number; value: number | null }> = [];
  for (const match of input.matchAll(money)) {
    const prefix = input.slice(0, match.index).split(/[;!?\n]/u).at(-1) ?? '';
    const clause = prefix.split(',').at(-1) ?? '';
    // Item prices, ranges and per-person amounts need semantic interpretation.
    if (/\b(?:gia|binh|hop|tham|tui|san pham|moi mon)\b/u.test(clause) && !/ngan sach/u.test(clause)) continue;
    if (/\b(?:tu|den|khong phai)\s*$|[-–]\s*$/u.test(clause) || /^\s*(?:-|den|\/\s*nguoi|moi nguoi|mot nguoi)/u.test(input.slice(match.index + match[0].length))) continue;
    let value = amount(match[1], match[2], match[3]);
    const relative = clause.match(/\b(tang|them|giam|bot)(?:\s+ngan sach)?\s*(?:them|di|bot)?\s*$/u);
    if (relative) {
      if (context?.budget == null) { budgets.push({ index: match.index, value: null }); continue; }
      value = context.budget + (['giam', 'bot'].includes(relative[1]) ? -value : value);
    }
    if (Number.isSafeInteger(value)) budgets.push({ index: match.index, value });
  }
  // Bare VND requires an explicit budget label, so bottle counts aren't money.
  for (const match of input.matchAll(/\bngan sach\s*(?:(?:la|con|thanh|len|xuong|tam|khoang)\s*)*([0-9]{1,3}(?:[.,][0-9]{3})+|[0-9]{4,})(?![\w.,])/gu)) {
    if (!/^\s*(?:k|tr|nghin|ngan|trieu|dong|vnd|d)\b/u.test(input.slice(match.index + match[0].length))) budgets.push({ index: match.index, value: amount(match[1], 'd') });
  }
  for (const match of input.matchAll(/(?:\b(?:bo|xoa)\s+(?:gioi han\s+)?ngan sach|\bkhong\s+(?:gioi han|han che)\s+ngan sach|\bngan sach\s+(?:chua chot|chua ro|chua xac dinh)|\bchua\s+(?:chot|ro|xac dinh)\s+ngan sach)/gu)) budgets.push({ index: match.index, value: null });
  if (budgets.length) result.budget = budgets.sort((a, b) => a.index - b.index).at(-1)!.value;
  return result;
}
