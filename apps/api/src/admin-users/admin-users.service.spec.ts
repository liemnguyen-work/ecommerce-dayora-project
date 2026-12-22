/** Đảm bảo danh sách, kết quả tìm kiếm và tổng số bản ghi phân trang chỉ tính tài khoản khách hàng. */


import 'reflect-metadata';
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { AdminUsersService } from './admin-users.service.js';

const prisma = {
  user: {
    findMany: vi.fn(),
    count: vi.fn(),
  },
};

describe('AdminUsersService - customer list', () => {
  beforeEach(() => {
    vi.resetAllMocks();

    prisma.user.findMany.mockResolvedValue([]);
    prisma.user.count.mockResolvedValue(0);
  });

  it('chỉ lấy và đếm tài khoản CUSTOMER', async () => {
    prisma.user.findMany.mockResolvedValue([
      {
        id: 'customer-1',
        email: 'customer@example.com',
        fullName: 'Khách hàng 1',
        role: 'CUSTOMER',
        isActive: true,
        createdAt: new Date('2026-12-01'),
        _count: { orders: 3 },
      },
    ]);

    prisma.user.count.mockResolvedValue(1);

    const service = new AdminUsersService(
      prisma as never,
    );

    const result = await service.list({});

    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { role: 'CUSTOMER' },
        skip: 0,
        take: 20,
      }),
    );

    expect(prisma.user.count).toHaveBeenCalledWith({
      where: { role: 'CUSTOMER' },
    });

    expect(result).toMatchObject({
      items: [
        {
          id: 'customer-1',
          role: 'CUSTOMER',
          orderCount: 3,
        },
      ],
      total: 1,
      page: 1,
    });

    expect(result.items[0]).not.toHaveProperty(
      'passwordHash',
    );

    expect(result.items[0]).not.toHaveProperty(
      '_count',
    );
  });

  it('tìm kiếm vẫn giới hạn role CUSTOMER', async () => {
    const service = new AdminUsersService(
      prisma as never,
    );

    await service.list({ q: 'chau' });

    const where = {
      role: 'CUSTOMER',
      OR: [
        {
          email: {
            contains: 'chau',
            mode: 'insensitive',
          },
        },
        {
          fullName: {
            contains: 'chau',
            mode: 'insensitive',
          },
        },
      ],
    };

    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where }),
    );

    expect(prisma.user.count).toHaveBeenCalledWith({
      where,
    });
  });

  it('phân trang chỉ trên danh sách CUSTOMER', async () => {
    const service = new AdminUsersService(
      prisma as never,
    );

    await service.list({ page: 2 });

    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { role: 'CUSTOMER' },
        skip: 20,
        take: 20,
      }),
    );
  });
});
