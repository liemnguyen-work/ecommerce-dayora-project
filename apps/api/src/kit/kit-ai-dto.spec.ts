/** Kiểm tra biên độ dài 3 và 300 ký tự, dữ liệu sai kiểu và lời nhắn chỉ chứa khoảng trắng. */

import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { KitAiDto } from './kit.dto.js';

describe('Kit AI text boundaries', () => {
  it('accepts text with 3 or 300 characters', async () => {
    for (const text of ['abc', 'x'.repeat(300)]) expect(await validate(plainToInstance(KitAiDto, { text }))).toHaveLength(0);
  });
  it('rejects non-string values and whitespace-only input', async () => {
    for (const text of [42, null, '   ']) expect((await validate(plainToInstance(KitAiDto, { text }))).length).toBeGreaterThan(0);
  });
});
