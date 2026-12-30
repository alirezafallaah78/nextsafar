import { BadRequestException, Body, Controller, Get, Param, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { OptionalJwtGuard } from '../common/guards/optional-jwt.guard';
import { ChatService } from './chat.service';
import { TripPlannerService } from './trip-planner.service';
import { PrismaService } from '../prisma/prisma.service';
import * as crypto from 'crypto';

function clientIp(req: any): string {
  const xff = req.headers['x-forwarded-for'];
  if (xff) return String(xff).split(',')[0].trim();
  return req.headers['x-real-ip'] || req.ip || '127.0.0.1';
}

function ensureSid(req: any, res: any): string {
  const cookies: string = req.headers.cookie || '';
  const m = cookies.match(/(?:^|;\s*)ns_trip_sid=([^;]+)/);
  if (m) return m[1].slice(0, 64);
  const sid = crypto.randomBytes(16).toString('hex');
  res.append('Set-Cookie', `ns_trip_sid=${sid}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax`);
  return sid;
}

@Controller('ai')
@UseGuards(OptionalJwtGuard)
export class AiController {
  constructor(private chat: ChatService, private planner: TripPlannerService, private prisma: PrismaService) {}

  private ctx(req: any, res: any) {
    return { userId: req.user?.userId, sessionId: ensureSid(req, res), ip: clientIp(req) };
  }

  @Post('chat')
  async chatRoute(@Body() body: any, @Req() req: any, @Res({ passthrough: true }) res: any) {
    return this.chat.chat(String(body?.message || ''), body?.history || [], this.ctx(req, res));
  }

  @Post('trip/generate')
  async generate(@Body() body: any, @Req() req: any, @Res({ passthrough: true }) res: any) {
    return this.planner.create(body || {}, this.ctx(req, res));
  }

  @Get('trip/plan/:id')
  async plan(@Param('id') id: string, @Req() req: any, @Res({ passthrough: true }) res: any) {
    const n = parseInt(id); if (!Number.isFinite(n)) throw new BadRequestException('شناسه نامعتبر'); return this.planner.getPlan(n, this.ctx(req, res));
  }

  @Get('trip/plan-entities')
  async planEntities(@Query('id') id: string) {
    const n = parseInt(id); if (!Number.isFinite(n)) throw new BadRequestException('شناسه نامعتبر'); return this.planner.getPlanEntities(n);
  }

  @Get('trip/history')
  async history(@Query('session_id') sid: string, @Req() req: any, @Res({ passthrough: true }) res: any) {
    return this.planner.history(this.ctx(req, res), sid);
  }

  @Post('trip/delete')
  async delete(@Body() body: any, @Req() req: any, @Res({ passthrough: true }) res: any) {
    const n = parseInt(body?.id); if (!Number.isFinite(n)) throw new BadRequestException('شناسه نامعتبر'); return this.planner.deletePlan(n, this.ctx(req, res));
  }

  @Get('destinations')
  async destinations() {
    const [dests, hotels] = await Promise.all([
      this.prisma.tourDestination.findMany({ where: { isActive: true }, take: 500, include: { parent: true } }),
      this.prisma.hotel.findMany({ where: { publishStatus: 'PUBLISHED', city: { not: null } }, select: { city: true, country: true }, distinct: ['city'], take: 300 }),
    ]);
    const seen = new Set<string>();
    const items: { city: string; country: string }[] = [];
    for (const d of dests) {
      const city = d.name, country = d.parent?.name || '';
      if (city && !seen.has(city)) { seen.add(city); items.push({ city, country }); }
    }
    for (const h of hotels) {
      if (h.city && !seen.has(h.city)) { seen.add(h.city); items.push({ city: h.city, country: h.country || '' }); }
    }
    return { items };
  }
}
