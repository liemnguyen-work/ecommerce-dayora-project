
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
   NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';

import type {
  CreateCategoryDto,
  CreateProductDto,
   CreateSkuDto,
  SkuQueryDto,
  UpdateCategoryDto,
  UpdateProductDto,
  UpdateSkuDto,
} from './admin-catalog.dto.js';

@Injectable()
export class AdminCatalogService {
  constructor(
    @Inject(PrismaService)
    private readonly prisma: PrismaService,
  ) {}

  private handlePrismaError(error: unknown): never {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error
    ) {
      if (error.code === 'P2002') {
        throw new ConflictException(
          'Slug sản phẩm đã tồn tại',
        );
      }

      if (error.code === 'P2025') {
        throw new NotFoundException(
          'Không tìm thấy bản ghi cần cập nhật',
        );
      }

      if (error.code === 'P2003') {
        throw new BadRequestException(
          'Dữ liệu tham chiếu không hợp lệ',
        );
      }
    }

    throw error;
  }
  // CATEGORY

  async deleteCategory(id: string) {
    // Conditional DELETE is atomic; the existing FK also rejects a concurrent
    // Product insert. Include hidden products: no status filter here.
    try {
      const result = await this.prisma.category.deleteMany({
        where: { id, products: { none: {} } },
      });
      if (result.count === 1) return { id };
    } catch (error: unknown) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2003') {
        throw new ConflictException('Nhóm hàng vừa có sản phẩm liên kết, không thể xóa.');
      }
      throw error;
    }
    if (await this.prisma.category.findUnique({ where: { id }, select: { id: true } })) {
      throw new ConflictException('Nhóm hàng còn sản phẩm (kể cả sản phẩm đã ẩn), không thể xóa.');
    }
    throw new NotFoundException('Nhóm hàng không còn tồn tại.');
  }

  async listCategories() {
    return this.prisma.category.findMany({});
  }

  async createCategory(dto: CreateCategoryDto) {
    try {
      return await this.prisma.category.create({
        data: {
          code: dto.code.trim(),
          name: dto.name.trim(),
          sortOrder: dto.sortOrder ?? 0,
        },
      });
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Mã nhóm hàng đã tồn tại',
        );
      }

      this.handlePrismaError(error);
    }
  }

  async updateCategory(
    id: string,
    dto: UpdateCategoryDto,
  ) {
    try {
      return await this.prisma.category.update({
        where: { id },
        data: {
          ...(dto.code !== undefined
            ? { code: dto.code.trim() }
            : {}),
          ...(dto.name !== undefined
            ? { name: dto.name.trim() }
            : {}),
          ...(dto.sortOrder !== undefined
            ? { sortOrder: dto.sortOrder }
            : {}),
        },
      });
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Mã nhóm hàng đã tồn tại',
        );
      }

      this.handlePrismaError(error);
    }
  }

  // PRODUCT

  async listProducts() {
    // Admin xem cả ACTIVE và INACTIVE.
    return this.prisma.product.findMany({ include: { skus: true } });
  }

  async createProduct(dto: CreateProductDto) {
    try {
      return await this.prisma.product.create({
        data: {
          slug: dto.slug,
          name: dto.name,
          categoryId: dto.categoryId,
          description: dto.description,
          guide: dto.guide,
          material: dto.material,
          status: dto.status,
          isFeatured: dto.isFeatured,
          scenarios: dto.scenarios ?? [],
        },
      });
    } catch (error: unknown) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2003') {
        throw new BadRequestException('Nhóm hàng không tồn tại hoặc không còn hợp lệ.');
      }
      this.handlePrismaError(error);
    }
  }

async updateProduct(
  id: string,
  dto: UpdateProductDto,
) {
  try {
    return await this.prisma.product.update({
      where: { id },
      data: {
        slug: dto.slug,
        name: dto.name,
        ...(dto.categoryId !== undefined
          ? {
              category: {
                connect: { id: dto.categoryId },
              },
            }
          : {}),
        description: dto.description,
        guide: dto.guide,
        material: dto.material,
        status: dto.status,
        isFeatured: dto.isFeatured,
       ...(dto.scenarios !== undefined
  ? { scenarios: { set: dto.scenarios } }
  : {}),
      },
    });
  } catch (error: unknown) {
    if (typeof error === 'object' && error !== null && 'code' in error) {
      if (error.code === 'P2003') throw new BadRequestException('Nhóm hàng không tồn tại hoặc không còn hợp lệ.');
      if (error.code === 'P2025') throw new NotFoundException('Không tìm thấy sản phẩm hoặc nhóm hàng cần cập nhật.');
    }
    this.handlePrismaError(error);
  }
}
  // SKU


  async listSkus(query: SkuQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const where = query.productId
      ? { productId: query.productId }
      : {};

    const [items, total] = await Promise.all([
      this.prisma.sku.findMany({
        where,
        orderBy: [
          { code: 'asc' },
          { id: 'asc' },
        ],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.sku.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async createSku(dto: CreateSkuDto) {
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
      select: { id: true },
    });

    if (!product) {
      throw new NotFoundException(
        'Không tìm thấy sản phẩm',
      );
    }

    try {
      return await this.prisma.sku.create({
        data: {
          code: dto.code,
          productId: dto.productId,
          price: dto.price,
          salePrice: dto.salePrice,
          color: dto.color,
          unit: dto.unit,
          useType: dto.useType,
          stock: dto.stock ?? 0,
          reserved: 0,
          unitQty: dto.unitQty ?? 1,
          lengthCm: dto.lengthCm,
          widthCm: dto.widthCm,
          heightCm: dto.heightCm,
          volumeMl: dto.volumeMl,
          capacityPeople: dto.capacityPeople,
          imageUrl: dto.imageUrl,
          imageSource: dto.imageSource,
          status: dto.status ?? 'ACTIVE',
        },
      });
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Mã SKU đã tồn tại',
        );
      }

      this.handlePrismaError(error);
    }
  }

  async updateSku(id: string, dto: UpdateSkuDto) {
    // 1. Lay thong tin SKU hien tai.
    const current = await this.prisma.sku.findUnique({
      where: { id },
    });

    if (!current) {
      throw new NotFoundException('SKU not found');
    }

    // 2. Khong cho ton kho thap hon so luong dang giu.
    if (
      dto.stock !== undefined &&
      dto.stock < current.reserved
    ) {
      throw new BadRequestException(
        'Tồn kho không được nhỏ hơn số lượng đang giữ',
      );
    }

    // 3. Tinh gia sau khi cap nhat.
    const nextPrice =
      dto.price !== undefined
        ? dto.price
        : current.price;

    const nextSalePrice =
      dto.salePrice !== undefined
        ? dto.salePrice
        : current.salePrice;

    // Gia giam neu co phai nho hon gia niem yet.
    if (
      nextSalePrice !== null &&
      nextSalePrice !== undefined &&
      nextSalePrice >= nextPrice
    ) {
      throw new BadRequestException(
        'Giá giảm phải nhỏ hơn giá niêm yết',
      );
    }
    // 4. Optimistic locking:
    // Chi cap nhat neu du lieu chua thay doi.
   
const result = await this.prisma.sku.updateMany({
  where: {
    id,
    price: current.price,
    salePrice: current.salePrice,
    stock: current.stock,
    reserved: current.reserved,
  },
    data: {
    ...dto,
  },
});

    // 5. Khong cap nhat duoc -> HTTP 409.
    if (result.count !== 1) {
      throw new ConflictException(
        'SKU changed; retry',
      );
    }
    // 6. Tra ve SKU sau khi cap nhat.
    return this.prisma.sku.findUniqueOrThrow({
      where: { id },
    });
  }
  // Chuyển sản phẩm sang INACTIVE, không xóa dữ liệu.
 async hideProduct(id: string) {
  try {
    return await this.prisma.product.update({
      where: { id },
      data: { status: 'INACTIVE' },
    });
  } catch (error: unknown) {
    this.handlePrismaError(error);
  }
}
  // Chuyển SKU sang INACTIVE bằng optimistic locking.
  async hideSku(id: string) {
    const current = await this.prisma.sku.findUnique({
      where: { id },
    });

    if (!current) {
      throw new NotFoundException('SKU not found');
    }

    const result = await this.prisma.sku.updateMany({
      where: {
        id,
        price: current.price,
        salePrice: current.salePrice,
        stock: current.stock,
        reserved: current.reserved,
      },
      data: {
        status: 'INACTIVE',
      },
    });

    if (result.count !== 1) {
      throw new ConflictException('SKU changed; retry');
    }

    return this.prisma.sku.findUniqueOrThrow({
      where: { id },
    });
  }
}
