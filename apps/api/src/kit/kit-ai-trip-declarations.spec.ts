/** Tách số người và ngân sách từ lời khách, tránh nhầm sức chứa thảm hay giá từng món với nhu cầu cả nhóm. */

import { describe, expect, it } from 'vitest';
import { declaredTripFields } from './kit-ai-trip-declarations';
const current = { people: 4, budget: 800000 };

describe('literal trip requirements independent of model omissions', () => {
  it.each([
    ['3 người, đi núi, 600k', { people: 3, budget: 600000 }],
    ['3 người đi picnic, ngân sách 600000 đồng', { people: 3, budget: 600000 }],
    ['nhóm ba người đi biển, tầm 1tr2', { people: 3, budget: 1200000 }],
    ['ngân sách 600.000', { budget: 600000 }],
    ['ngân sách 600k, bình có giá 159k', { budget: 600000 }],
    ['giữ nguyên ngân sách, có 1 thảm 4 người', {}],
    ['500k-800k', {}],
    ['100k một người', {}],
    ['4 nguoi, ngan sach 600.000 VND', { people: 4, budget: 600000 }],
    ['2 người, 1,5 triệu', { people: 2, budget: 1500000 }],
    ['2 người, ngân sách 600000', { people: 2, budget: 600000 }],
    ['5 người đi biển, 900k, đã có 1 thảm 4 người', { people: 5, budget: 900000 }],
    ['đã có 1 thảm đủ 4 người và 2 bình nước', {}],
    ['đã có 1 thảm 4 người, nhóm mình đi 5 người', { people: 5 }],
    ['thêm 1 người, giảm ngân sách 100k', { people: 5, budget: 700000 }],
    ['bớt hai người, tăng ngân sách thêm 200k', { people: 2, budget: 1000000 }],
    ['đổi thành 3 người, ngân sách lên 600k', { people: 3, budget: 600000 }],
    ['chưa chốt số người, bỏ giới hạn ngân sách', { people: null, budget: null }],
    ['4 người, chưa rõ số người', { people: null }],
    ['Số người chưa chốt. Mình có một bình nước, cả nhóm có hai bình nước nữa. Chốt lại 4 người.', { people: 4 }],
    ['chưa rõ số người, chốt lại 3 người', { people: 3 }],
    ['600k, bỏ ngân sách', { budget: null }],
    ['bỏ ngân sách, chốt 700k', { budget: 700000 }],
    ['giữ nguyên ngân sách, đổi bình nước', {}],
    ['bình có giá 159k, có thảm 4 người', {}],
    ['0 người', { people: 0 }],
    ['9 người', { people: 9 }],
  ])('%s', (text, expected) => expect(declaredTripFields(text, current)).toEqual(expected));
  it('does not invent a starting value for relative changes', () => expect(declaredTripFields('thêm 1 người, giảm ngân sách 100k', { people: null, budget: null })).toEqual({ people: null, budget: null }));
});
