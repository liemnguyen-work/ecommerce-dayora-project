/** Kiểm tra đầu vào của thao tác tạo và điều chỉnh bộ, gồm số người, ngân sách và thuộc tính lồng nhau. */

import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { AdjustKitDto, BuildKitDto } from './kit.dto.js';

const valid = { scenario: 'PICNIC', people: 4, budget: 800000, owned: [{ useType: 'drink', quantity: 2 }] };
/** Chuyển dữ liệu thô thành yêu cầu tạo bộ và báo lỗi nếu có trường ngoài danh sách cho phép. */
const check = (value: object) => validate(plainToInstance(BuildKitDto, value), { whitelist: true, forbidNonWhitelisted: true });

describe('DTO Kit Builder', () => {
  it.each([1, 8])('chấp nhận %i người', async (people) => {
    expect(await check({ ...valid, people })).toHaveLength(0);
  });

  it.each([0, 9, 1.5, '4'])('từ chối số người không hợp lệ %s', async (people) => {
    expect((await check({ ...valid, people })).some((error) => error.property === 'people')).toBe(true);
  });

  it('từ chối tình huống, ngân sách và trường lạ không hợp lệ', async () => {
    const errors = await check({ scenario: 'CAMPING', people: 4, budget: -1, extra: true });
    expect(errors.map((error) => error.property)).toEqual(expect.arrayContaining(['scenario', 'budget', 'extra']));
  });

  it.each([0, -1])('rejects nonpositive budget %i', async (budget) => {
    expect((await check({ ...valid, budget })).some((error) => error.property === 'budget')).toBe(true);
  });
  it('accepts a positive budget or no budget', async () => {
    expect(await check({ ...valid, budget: 1 })).toHaveLength(0);
    expect(await check({ ...valid, budget: undefined })).toHaveLength(0);
  });

  it('kiểm tra vật dụng đã có và điều chỉnh lồng nhau', async () => {
    const errors = await check({ ...valid, owned: [{ useType: 'drink', quantity: -1 }], lines: [{ ruleId: 'PICNIC:drink', selected: 'yes', quantity: 1 }] });
    expect(errors.map((error) => error.property)).toEqual(expect.arrayContaining(['owned', 'lines']));
  });

  it('chấp nhận điều chỉnh hợp lệ', async () => {
    const body = { ...valid, lines: [{ ruleId: 'PICNIC:drink', selected: true, skuId: 'drink', quantity: 2 }] };
    expect(await validate(plainToInstance(AdjustKitDto, body), { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(0);
  });
});

describe('DTO Kit Builder - R05 quantity change', () => {
  /** Ghép thay đổi cần thử vào bộ hợp lệ để tách lỗi điều chỉnh khỏi lỗi dữ liệu chuyến đi. */
  const checkChange = (change: object) =>
    validate(
      plainToInstance(AdjustKitDto, {
        ...valid,
        change,
      }),
      {
        whitelist: true,
        forbidNonWhitelisted: true,
      },
    );

  it.each([
    { ruleId: 'PICNIC:seating', quantity: 2 },
    { ruleId: 'PICNIC:seating', skuId: 'mat-2' },
    { ruleId: 'PICNIC:seating', skuId: 'mat-2', quantity: 2 },
  ])('chấp nhận change hợp lệ %j', async (change) => {
    expect(await checkChange(change)).toHaveLength(0);
  });

  it.each([
    { ruleId: 'PICNIC:seating' },
    { ruleId: 'PICNIC:seating', quantity: 0 },
    { ruleId: 'PICNIC:seating', quantity: -1 },
    { ruleId: 'PICNIC:seating', quantity: 1.5 },
    { ruleId: 'PICNIC:seating', quantity: '2' },
    { ruleId: 'PICNIC:seating', skuId: '' },
    { ruleId: 'PICNIC:seating', skuId: ' ' },
  ])('từ chối change không hợp lệ %j', async (change) => {
    expect(await checkChange(change)).not.toHaveLength(0);
  });
});
