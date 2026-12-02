import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

/** Lưu sự kiện đã được xác thực, có tiền vào đúng tài khoản nhưng không khớp đơn. */
@Injectable()
export class SepayUnmatchedService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async record(txnNo: string, amount: number, receivedCode: string | null) {
    try {
      await this.prisma.paymentWebhookEvent.create({
        data: { provider: 'SEPAY', txnNo, amount, receivedCode, result: 'UNMATCHED' },
      });
    } catch (error: unknown) {
      if (typeof error !== 'object' || error === null || !('code' in error) || error.code !== 'P2002') throw error;
      const existing = await this.prisma.paymentWebhookEvent.findUnique({
        where: { provider_txnNo: { provider: 'SEPAY', txnNo } },
        select: { id: true },
      });
      if (!existing) throw error;
    }
    return { success: true };
  }
}
