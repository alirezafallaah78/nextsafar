import { Controller, Get, Patch, Param, Body, Query, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OrdersService } from '../orders/services/orders.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('admin/commerce')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'super_admin')
export class AdminCommerceController {
  constructor(private prisma: PrismaService, private orders: OrdersService) {}

  @Get('orders')
  async listOrders(@Query('page') page = '1', @Query('limit') limit = '25', @Query('status') status?: string, @Query('q') q?: string) {
    const take = Math.min(100, Math.max(1, Number(limit) || 25));
    const skip = (Math.max(1, Number(page) || 1) - 1) * take;
    const where: any = {};
    if (status) where.status = status;
    if (q) where.OR = [{ orderNumber: { contains: q } }, { user: { mobile: { contains: q } } }, { user: { email: { contains: q } } }];
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where, skip, take, orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, firstName: true, lastName: true, mobile: true, email: true } },
          items: true,
          payments: { take: 1, orderBy: { createdAt: 'desc' } },
        },
      }),
      this.prisma.order.count({ where }),
    ]);
    return { success: true, data: rows, meta: { total, page: Number(page) || 1, per_page: take } };
  }

  @Get('orders/:id')
  async order(@Param('id') id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, mobile: true, email: true } },
        items: true, passengers: true, payments: { orderBy: { createdAt: 'desc' } },
        statusHistory: { orderBy: { createdAt: 'desc' } }, transactions: true,
      },
    });
    const visaCase = await this.prisma.visaCase.findFirst({ where: { notes: { contains: id } }, include: { documents: true, visaType: { select: { title: true, slug: true } } } });
    return { success: true, data: { order, visaCase } };
  }

  @Patch('orders/:id/status')
  async setStatus(@Param('id') id: string, @Body() body: { status: string; reason?: string }) {
    return this.orders.updateOrderStatus(id, body?.status, body?.reason || 'admin');
  }

  @Get('payments')
  async listPayments(@Query('page') page = '1', @Query('limit') limit = '25', @Query('status') status?: string) {
    const take = Math.min(100, Math.max(1, Number(limit) || 25));
    const skip = (Math.max(1, Number(page) || 1) - 1) * take;
    const where: any = status ? { status } : {};
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.payment.findMany({
        where, skip, take, orderBy: { createdAt: 'desc' },
        include: { order: { select: { id: true, orderNumber: true, currency: true, user: { select: { mobile: true, email: true, firstName: true, lastName: true } } } } },
      }),
      this.prisma.payment.count({ where }),
    ]);
    return { success: true, data: rows, meta: { total, page: Number(page) || 1, per_page: take } };
  }
}
