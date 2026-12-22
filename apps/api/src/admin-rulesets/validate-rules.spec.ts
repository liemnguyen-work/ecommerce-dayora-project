/** Kiểm tra bộ quy tắc lưu trữ chỉ chấp nhận chế độ tính số lượng hợp lệ và có khai báo rõ ràng. */

import { describe, expect, it } from 'vitest';
import { validateRules } from './validate-rules.js';

/** Tạo quy tắc chỗ ngồi cho cả ba tình huống để từng ca thay đổi riêng trường mode. */
function fixture() {
  return ['PICNIC', 'DATE', 'BEACH'].map(
    (scenario) => ({
      scenario,
      useType: 'seating',
      essential: true,
      mode: 'shared',
      perPerson: 1,
      unit: 'người',
    }),
  );
}

describe('RuleSet persisted mode contract', () => {
  it.each(['shared', 'per_person'])(
    'chấp nhận mode %s',
    (mode) => {
      const rules = fixture().map((rule) => ({
        ...rule,
        mode,
      }));

      expect(validateRules(rules)).toEqual([]);
    },
  );

  it.each(['personal', 'unknown', '', null, 1])(
    'từ chối mode không hợp lệ: %s',
    (mode) => {
      const rules = fixture().map((rule, index) =>
        index === 0 ? { ...rule, mode } : rule,
      );

      expect(validateRules(rules)).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            path: 'rules[0].mode',
            message: expect.any(String),
          }),
        ]),
      );
    },
  );

  it('từ chối rule thiếu mode', () => {
    const rules: Record<string, unknown>[] =
      fixture();

    delete rules[0].mode;

    expect(validateRules(rules)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: 'rules[0].mode',
          message: expect.any(String),
        }),
      ]),
    );
  });
});
