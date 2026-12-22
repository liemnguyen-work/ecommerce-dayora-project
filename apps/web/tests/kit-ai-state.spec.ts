// Kiểm tra cách hỏi lại thông tin còn thiếu, giữ dữ liệu khách đã xác nhận và nhận biết món mang sẵn đã đủ.

import { describe, expect, it } from 'vitest';
import { answerTripQuestion, emptyTrip, suppliedLine, tripQuestions, validAiTrip } from '../src/lib/kit-ai-state';

describe('AI trip clarification', () => {
  it('does not guess absent people, counts or mat capacity', () => {
    expect(tripQuestions({ ...emptyTrip(), owned: [{ useType: 'seating' }] }).map(item => item.key)).toEqual(['people', 'quantity:seating', 'capacity:seating']);
  });
  it('answers party size while keeping budget and owned items', () => {
    const trip = { ...emptyTrip(), budget: 500000, owned: [{ useType: 'seating', quantity: 1 }] };
    expect(answerTripQuestion(trip, 'people', 4)).toEqual({ ...trip, people: 4 });
  });
  it('answers capacity without overwriting mat quantity', () => {
    const trip = { ...emptyTrip(), owned: [{ useType: 'seating', quantity: 2 }] };
    expect(answerTripQuestion(trip, 'capacity:seating', 4).owned).toEqual([{ useType: 'seating', quantity: 2, capacityPeople: 4 }]);
  });
  it.each([0, 9, -1, 1.5, NaN])('rejects invalid party size %s', value => { const trip = emptyTrip(); expect(answerTripQuestion(trip, 'people', value)).toBe(trip); });
  it('rejects unsupported or duplicate AI owned items without accepting the response', () => {
    expect(validAiTrip({ ...emptyTrip(), note: '', owned: [{ useType: 'speaker' }] })).toBe(false);
    expect(validAiTrip({ ...emptyTrip(), note: '', owned: [{ useType: 'seating' }, { useType: 'seating' }] })).toBe(false);
  });
  it('accepts an incomplete trip for follow-up questions', () => expect(validAiTrip({ ...emptyTrip(), note: '', owned: [{ useType: 'seating' }] })).toBe(true));
  it('only labels a line supplied when numeric server evidence confirms coverage', () => {
    expect(suppliedLine({ sku: null, required: 4, owned: 4, toBuy: 0 })).toBe(true);
    expect(suppliedLine({ sku: null, required: 4, owned: 2, toBuy: 2 })).toBe(false);
    expect(suppliedLine({ sku: null })).toBe(false);
    expect(suppliedLine({ sku: {}, required: 4, owned: 4, toBuy: 0 })).toBe(false);
  });
});
