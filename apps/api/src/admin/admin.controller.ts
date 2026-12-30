import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, Req, BadRequestException } from '@nestjs/common';
import { AdminService } from './services/admin.service';
import { ReportsService } from '../reports/services/reports.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'super_admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly reportsService: ReportsService,
  ) {}

  @Get('dashboard')
  getDashboard() {
    return this.adminService.getDashboardStats();
  }

  @Get('users')
  getUsers(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '20',
    @Query('search') search?: string,
  ) {
    return this.adminService.getAllUsers(parseInt(page), parseInt(limit), search);
  }

  @Get('orders')
  getOrders(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '20',
    @Query('status') status?: string,
  ) {
    return this.adminService.getAllOrders(parseInt(page), parseInt(limit), status);
  }

  @Get('leads')
  getLeads(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '20',
    @Query('status') status?: string,
  ) {
    return this.adminService.getAllLeads(parseInt(page), parseInt(limit), status);
  }

  @Get('leads/:id')
  getLead(@Param('id') id: string) {
    return this.adminService.getLead(id);
  }

  @Patch('leads/:id')
  updateLead(@Param('id') id: string, @Body() body: { status?: string; notes?: any }) {
    return this.adminService.updateLead(id, body);
  }

  @Delete('leads/:id')
  deleteLead(@Param('id') id: string) {
    return this.adminService.deleteLead(id);
  }

  @Post('leads/:id/payment-link')
  createLeadPaymentLink(@Param('id') id: string, @Body() body: { amountToman: number; description?: string }) {
    return this.adminService.createLeadPaymentLink(id, body);
  }

  @Post('orders')
  createOrder(@Body() body: any) { return this.adminService.createOrderAdmin(body); }

  @Get('orders/:id')
  getOrder(@Param('id') id: string) {
    return this.adminService.getOrder(id);
  }

  @Patch('orders/:id')
  updateOrder(@CurrentUser() user: any, @Param('id') id: string, @Body() body: { status: string; reason?: string }) {
    return this.adminService.setOrderStatus(id, body?.status, user?.userId, body?.reason);
  }

  @Get('payments')
  getPayments(@Query('page') page = '1', @Query('limit') limit = '20', @Query('status') status?: string) {
    return this.adminService.getAllPayments(parseInt(page), parseInt(limit), status);
  }

  @Get('payments/:id')
  getPayment(@Param('id') id: string) { return this.adminService.getPayment(id); }

  @Patch('payments/:id')
  updatePayment(@Param('id') id: string, @Body() body: { status?: string; gatewayRefId?: string }) {
    return this.adminService.updatePayment(id, body);
  }

  @Delete('payments/:id')
  deletePayment(@Param('id') id: string) { return this.adminService.deletePayment(id); }

  @Delete('orders/:id')
  deleteOrder(@Param('id') id: string) {
    return this.adminService.deleteOrder(id);
  }

  @Get('visa-cases')
  getVisaCases(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '20',
    @Query('status') status?: string,
  ) {
    return this.adminService.getAllVisaCases(parseInt(page), parseInt(limit), status);
  }

  @Get('logs')
  getLogs(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '50',
  ) {
    return this.adminService.getAdminActivityLogs(parseInt(page), parseInt(limit));
  }

  @Get('reports/revenue')
  getRevenueReport(
    @Query('range') range?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    let start: Date;
    let end: Date;

    if (startDate || endDate) {
      start = new Date(startDate ?? '');
      end = endDate ? new Date(endDate) : new Date();
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        throw new BadRequestException('startDate/endDate is not a valid date');
      }
    } else {
      end = new Date();
      start = new Date();
      switch (range) {
        case 'yearly':
          start.setFullYear(start.getFullYear() - 1);
          break;
        case 'monthly':
          start.setDate(start.getDate() - 29);
          break;
        case 'weekly':
        default:
          start.setDate(start.getDate() - 6);
          break;
      }
      start.setHours(0, 0, 0, 0);
    }

    return this.reportsService.getRevenueReport(start, end);
  }

  @Get('reports/orders-by-status')
  getOrdersByStatus() {
    return this.reportsService.getOrdersByStatusReport();
  }

  @Get('reports/visa')
  getVisaReport() {
    return this.reportsService.getVisaReport();
  }

  @Get('reports/demand')
  getDemandReport() {
    return this.adminService.getDemandReport();
  }

  @Get('reports/top-destinations')
  getTopDestinations(@Query('limit') limit: string = '10') {
    return this.reportsService.getTopDestinations(parseInt(limit));
  }

  @Post('audit')
  async logActivity(
    @CurrentUser() user: any,
    @Body() body: { action: string; entityType?: string; entityId?: string; metadata?: any },
    @Req() req: any,
  ) {
    await this.adminService.logAdminActivity(
      user.userId,
      body.action,
      body.entityType,
      body.entityId,
      body.metadata,
      req.ip,
      req.headers['user-agent'],
    );

    return { success: true, data: { message: 'Activity logged' } };
  }
}
