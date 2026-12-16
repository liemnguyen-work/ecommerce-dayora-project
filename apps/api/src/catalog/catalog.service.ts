/**
 * Truy vấn sản phẩm công khai, biến thể, sản phẩm liên quan và gợi ý giỏ hàng.
 */

import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CatalogQuery } from './catalog-query.pipe.js';

const productSelect = {
  id: true,
  slug: true,
  name: true,
  description: true,
  guide: true,
  material: true,
  scenarios: true,
  isFeatured: true,
  createdAt: true,
  category: { select: { id: true, code: true, name: true } },
  skus: {
    where: { status: 'ACTIVE' },
    orderBy: { code: 'asc' },
    select: {
      id: true,
      code: true,
      color: true,
      price: true,
      salePrice: true,
      stock: true,
      reserved: true,
      unit: true,
      unitQty: true,
      lengthCm: true,
      widthCm: true,
      heightCm: true,
      volumeMl: true,
      capacityPeople: true,
      useType: true,
      imageUrl: true,
      imageSource: true,
    },
  },
} satisfies Prisma.ProductSelect;

type CatalogProduct = Prisma.ProductGetPayload<{ select: typeof productSelect }>;
type CatalogSku = CatalogProduct['skus'][number];

/**
 * Kiểm tra cùng một SKU theo giá đang áp dụng, sức chứa và kích thước để các điều kiện lọc không
 * bị ghép sai giữa các biến thể.
 */
function matchesSku(sku: CatalogSku, query: CatalogQuery): boolean {
  const price = sku.salePrice ?? sku.price;
  if (query.minPrice !== undefined && price < query.minPrice) return false;
  if (query.maxPrice !== undefined && price > query.maxPrice) return false;
  if (query.capacity !== undefined &&
      (sku.capacityPeople === null || sku.capacityPeople < query.capacity)) return false;
  if (query.size !== undefined) {
    const dimensions = [sku.lengthCm, sku.widthCm, sku.heightCm];
    for (let index = 0; index < query.size.length; index += 1) {
      const actual = dimensions[index];
      if (actual === null || actual === undefined || Number(actual) < query.size[index]) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Tạo dữ liệu SKU công khai với giá đang áp dụng và tồn khả dụng, giữ stock/reserved nội bộ ở
 * backend.
 */
function publicSku({ stock, reserved, ...sku }: CatalogSku) {
  const availableStock = Math.max(0, stock - reserved);
  return {
    ...sku,
    lengthCm: sku.lengthCm === null ? null : Number(sku.lengthCm),
    widthCm: sku.widthCm === null ? null : Number(sku.widthCm),
    heightCm: sku.heightCm === null ? null : Number(sku.heightCm),
    effectivePrice: sku.salePrice ?? sku.price,
    availableStock,
    inStock: availableStock > 0,
  };
}

@Injectable()
export class CatalogService {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Loại sản phẩm đã có trong giỏ, chọn SKU còn tồn và xếp hạng gợi ý theo nhóm hàng, tình huống sử
   * dụng.
   */
  async recommendationsForCart(userId: string) {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      select: { items: { select: { sku: { select: {
        productId: true, product: { select: { categoryId: true, scenarios: true } },
      } } } } },
    });
    const items = cart?.items ?? [];
    const excluded = [...new Set(items.map(item => item.sku.productId))];
    const categories = new Set(items.map(item => item.sku.product.categoryId));
    const scenarios = new Set(items.flatMap(item => item.sku.product.scenarios));
    const products = await this.prisma.product.findMany({
      where: { id: { notIn: excluded }, status: 'ACTIVE', skus: { some: { status: 'ACTIVE' } } },
      select: productSelect,
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }, { id: 'asc' }],
    });
    // Lọc SKU còn tồn khả dụng trước khi lấy tối đa bốn sản phẩm gợi ý. Loại cả
    // biến thể khác của sản phẩm đã có trong giỏ, kể cả các dòng thuộc bộ đồ dùng.
    const score = (product: Pick<CatalogProduct, 'category' | 'scenarios'>) =>
      Number(categories.has(product.category.id)) + Number(product.scenarios.some(value => scenarios.has(value)));
    return { items: products
      .map(product => ({ ...product, skus: product.skus.filter(sku => sku.stock - sku.reserved > 0).map(publicSku) }))
      .filter(product => product.skus.length > 0)
      .sort((a, b) => score(b) - score(a))
      .slice(0, 4)
      .map(product => ({ ...product, minPrice: Math.min(...product.skus.map(sku => sku.effectivePrice)) })) };
  }

  /**
   * Chỉ trả nhóm có sản phẩm và SKU đang hoạt động để bộ lọc công khai có dữ liệu sử dụng được.
   */
  categories() {
    return this.prisma.category.findMany({
      where: {
        products: { some: { status: 'ACTIVE', skus: { some: { status: 'ACTIVE' } } } },
      },
      select: { id: true, code: true, name: true },
      orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
    });
  }

  /**
   * Tìm sản phẩm hoạt động theo slug, lấy SKU và các sản phẩm cùng nhóm rồi chuẩn hóa dữ liệu trả
   * về.
   */
  async detail(slug: string) {
    if (slug.length > 200 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }

    const product = await this.prisma.product.findFirst({
      where: { slug, status: 'ACTIVE', skus: { some: { status: 'ACTIVE' } } },
      select: productSelect,
    });
    if (!product) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }

    const related = await this.prisma.product.findMany({
      where: {
        categoryId: product.category.id,
        id: { not: product.id },
        status: 'ACTIVE',
        skus: { some: { status: 'ACTIVE' } },
      },
      select: productSelect,
      orderBy: [{ isFeatured: 'desc' }, { name: 'asc' }],
      take: 4,
    });


    return {
      ...product,
      skus: product.skus.map(publicSku),
      related: related.map((item) => ({ ...item, skus: item.skus.map(publicSku) })),
    };
  }
  // D10: tổng số lượng bán của các đơn PAID,
  // không có trạng thái CANCELLED.
  // Cửa sổ 30 ngày liên tục (30 * 24 giờ),
  // tính theo Order.createdAt trong [now - 30 ngày, now].
  // Không sử dụng Payment.paidAt làm mốc lọc.
  private async getBestsellerQuantities(
    productIds: string[],
  ): Promise<Map<string, number>> {
    const quantities = new Map<string, number>();

    if (productIds.length === 0) {
      return quantities;
    }

    const now = new Date();

    const from = new Date(
      now.getTime() - 30 * 24 * 60 * 60 * 1000,
    );

    const sales = await this.prisma.orderItem.groupBy({
      by: ['skuId'],
      where: {
        order: {
          paymentStatus: 'PAID',
          status: { not: 'CANCELLED' },
          createdAt: {
            gte: from,
            lte: now,
          },
        },
        sku: {
          productId: {
            in: productIds,
          },
        },
      },
      _sum: {
        quantity: true,
      },
    });

    if (sales.length === 0) {
      return quantities;
    }

    const skus = await this.prisma.sku.findMany({
      where: {
        id: {
          in: sales.map((item) => item.skuId),
        },
      },
      select: {
        id: true,
        productId: true,
      },
    });

    const productBySku = new Map(
      skus.map((sku) => [sku.id, sku.productId]),
    );

    const eligibleIds = new Set(productIds);

    for (const sale of sales) {
      const productId = productBySku.get(sale.skuId);

      if (!productId || !eligibleIds.has(productId)) {
        continue;
      }

      const quantity = sale._sum.quantity ?? 0;

      quantities.set(
        productId,
        (quantities.get(productId) ?? 0) + quantity,
      );
    }

    return quantities;
  }
  /**
   * Kết hợp điều kiện sản phẩm và SKU, xếp hạng theo yêu cầu rồi giới hạn kết quả sau khi lọc.
   */
  async list(query: CatalogQuery) {
    const where: Prisma.ProductWhereInput = {
      status: 'ACTIVE',
      skus: { some: { status: 'ACTIVE' } },
    };

    if (query.q !== undefined) {
      where.OR = [
        { name: { contains: query.q, mode: 'insensitive' } },
        { description: { contains: query.q, mode: 'insensitive' } },
      ];
    }
    if (query.category !== undefined) where.category = { code: query.category };
    if (query.scenario !== undefined) where.scenarios = { has: query.scenario };
    if (query.material !== undefined) {
      where.material = { contains: query.material, mode: 'insensitive' };
    }

    const products = await this.prisma.product.findMany({
      where,
      select: productSelect,
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });

    const items = products
      .map((product) => ({
        ...product,
        skus: product.skus
          .filter((sku) => matchesSku(sku, query))
          .map(publicSku),
      }))
      .filter((product) => product.skus.length > 0)
      .map((product) => ({
        ...product,
        minPrice: Math.min(...product.skus.map((sku) => sku.effectivePrice)),
      }));

    if (query.sort === 'bestseller') {
      const quantities = await this.getBestsellerQuantities(
        items.map((item) => item.id),
      );

      items.sort((a, b) => {
        const soldA = quantities.get(a.id) ?? 0;
        const soldB = quantities.get(b.id) ?? 0;

        // Ưu tiên tổng số lượng bán giảm dần.
        if (soldA !== soldB) {
          return soldB - soldA;
        }

        // Khi chưa có doanh số hoặc doanh số bằng nhau,
        // ưu tiên sản phẩm nổi bật.
        const featuredOrder =
          Number(b.isFeatured) - Number(a.isFeatured);

        if (featuredOrder !== 0) {
          return featuredOrder;
        }

        // Ưu tiên sản phẩm mới hơn khi doanh số
        // và trạng thái nổi bật bằng nhau.
        const createdAtOrder =
          b.createdAt.getTime() -
          a.createdAt.getTime();

        if (createdAtOrder !== 0) {
          return createdAtOrder;
        }

        // Sản phẩm cũ có thể cùng mốc thời gian được điền bổ sung.
        // Dùng id ASC để bảo đảm thứ tự ổn định.
        if (a.id < b.id) {
          return -1;
        }

        if (a.id > b.id) {
          return 1;
        }

        return 0;
      });
    } else if (
      query.sort === 'price_asc' ||
      query.sort === 'price_desc'
    ) {
      const direction =
        query.sort === 'price_asc' ? 1 : -1;

      items.sort(
        (a, b) =>
          direction * (a.minPrice - b.minPrice) ||
          a.id.localeCompare(b.id),
      );
    }

    const total = items.length;

    return {
      items:
        query.limit === undefined
          ? items
          : items.slice(0, query.limit),
      total,
    };

  }
}
