import { Injectable, NotFoundException, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateVisaCaseDto, UpdateVisaCaseStatusDto, CreateAppointmentDto } from '../dto/visa.dto';
import { VisaBookingDto } from '../dto/visa-booking.dto';
import { ExchangeService } from '../../exchange/exchange.service';
import { OrdersService } from '../../orders/services/orders.service';
import { PaymentsService } from '../../payments/services/payments.service';
import { CustomerAuthService } from '../../customer-auth/customer-auth.service';
import { SettingsService } from '../../settings/settings.service';

@Injectable()
export class VisaService {
  constructor(
    private prisma: PrismaService,
    private exchange: ExchangeService,
    private orders: OrdersService,
    private payments: PaymentsService,
    private customerAuth: CustomerAuthService,
    private settings: SettingsService,
  ) {}

  async getCountries() {
    const countries = await this.prisma.visaCountry.findMany({
      where: { isActive: true },
      include: {
        checklists: {
          orderBy: { order: 'asc' },
        },
      },
      orderBy: { name: 'asc' },
    });

    return {
      success: true,
      data: countries,
    };
  }

  async getVisaTypes() {
    const visaTypes = await this.prisma.visaType.findMany({
      where: { isActive: true },
      include: {
        visaChecklists: {
          orderBy: { order: 'asc' },
        },
      },
      orderBy: { title: 'asc' },
    });

    return {
      success: true,
      data: visaTypes,
    };
  }

  /* اسلاگ فارسی: WP آن را percent-encoded ذخیره می‌کند؛ هر سه شکل را بپذیر */
  private canonSlug(v: any): string {
    const raw = String(v ?? '');
    try { return decodeURIComponent(raw); } catch { return raw; }
  }

  private slugVariants(slug: string): string[] {
    const raw = String(slug || '');
    const dec = this.canonSlug(raw);
    const enc = encodeURIComponent(dec);
    const encLower = enc.replace(/%[0-9A-F]{2}/g, (x) => x.toLowerCase());
    const rawUpper = raw.replace(/%[0-9a-f]{2}/g, (x) => x.toUpperCase());
    return Array.from(new Set([raw, dec, enc, encLower, rawUpper]));
  }

  /* عمومی: ویزا + variantهای فعال با شناسه Core (برای فرانت) */
  async getPublicVisaBySlug(slug: string) {
    const visa = await this.prisma.visaType.findFirst({
      where: { slug: { in: this.slugVariants(slug) }, isActive: true },
      include: { variants: { where: { isActive: true }, orderBy: { sortOrder: 'asc' }, include: { price: true } } },
    });
    if (!visa) throw new NotFoundException('Visa not found');
    const variants = await Promise.all(
      visa.variants.map(async (v) => ({
        id: v.id, type: v.type, duration: v.duration, person: v.person,
        price: v.price?.price ?? null, currency: v.price?.currency ?? visa.currency,
        priceToman: v.price?.price != null ? await this.exchange.convertToToman(v.price.price, v.price?.currency ?? visa.currency) : null,
        priceDisplay: v.price?.price != null ? (await this.exchange.convertForDisplay(v.price.price, v.price?.currency ?? visa.currency)).amount : null,
      })),
    );
    return {
      success: true,
      data: {
        id: visa.id, slug: visa.slug, title: visa.title,
        basePrice: visa.basePrice, currency: visa.currency,
        basePriceToman: visa.basePrice != null ? await this.exchange.convertToToman(visa.basePrice, visa.currency) : null,
        basePriceDisplay: visa.basePrice != null ? (await this.exchange.convertForDisplay(visa.basePrice, visa.currency)).amount : null,
        display_unit: await this.exchange.getDisplayUnit(), display_label: (await this.exchange.convertForDisplay(0, 'IRR')).display_label,
        issueTime: visa.issueTime, expiryTime: visa.expiryTime,
        variants,
      },
    };
  }

  /* ثبت نهایی: سفارش + پرونده ویزا + مدارک + شروع پرداخت (تنها نقطهٔ نوشتن) */
  async createBookingWithDocuments(slug: string, body: any, files: any[], session?: string) {
    let payload: any = {};
    try { payload = JSON.parse(String(body?.payload || '{}')); } catch { throw new BadRequestException('payload نامعتبر'); }

    const ctx: any = await this.customerAuth.me({ headers: { 'x-ns-session': session || '' } }).catch(() => null);
    const userId = ctx?.user?.id;
    if (!userId) throw new UnauthorizedException('برای ثبت نهایی وارد حساب کاربری شوید');

    const visa = await this.prisma.visaType.findFirst({ where: { slug: { in: this.slugVariants(slug) }, isActive: true } });
    if (!visa) throw new NotFoundException('Visa not found');
    const variant = await this.prisma.visaVariant.findFirst({
      where: { id: String(payload?.variantId || ''), visaTypeId: visa.id, isActive: true }, include: { price: true },
    });
    if (!variant || !variant.price) throw new BadRequestException('Variant not available');

    const adults = Math.max(1, Number(payload?.adults) || 1);
    const children = Math.max(0, Number(payload?.children) || 0);
    const count = adults + children;
    const contact = payload?.contact || {};
    const pax: any[] = Array.isArray(payload?.pax) ? payload.pax : [];
    const leader = pax[0] || {};
    const leaderName = `${leader.firstName || ''} ${leader.lastName || ''}`.trim() || 'متقاضی ویزا';

    /* مبلغ canonical ریال — قیمت‌گذاری فقط در Core */
    const unitRial = await this.exchange.convertToRial(variant.price.price, variant.price.currency);
    if (!unitRial || unitRial <= 0) throw new BadRequestException('نرخ ارز این ویزا در دسترس نیست؛ بعداً تلاش کنید');
    const totalRial = unitRial * count;
    const totalDisp = await this.exchange.convertForDisplay(totalRial, 'IRR');

    /* سفارش (idempotent) */
    const orderRes: any = await this.orders.createOrder(userId, {
      items: [{ itemType: 'VISA', itemId: variant.id, itemName: `${visa.title} — ${variant.type}`, quantity: count, unitPrice: unitRial }],
      passengers: pax.map((p, i) => ({
        firstName: String(p.firstName || 'مسافر'), lastName: String(p.lastName || String(i + 1)),
        nationalId: p.nationalId || undefined, birthDate: p.birth || undefined,
        relationship: i === 0 ? 'SELF' : (p.kind === 'child' ? 'CHILD' : 'OTHER'),
      })),
      notes: `ویزا: ${visa.title} | نوع: ${variant.type} | بزرگسال:${adults} کودک:${children} | تماس: ${contact.email || '-'} / ${contact.code || ''}${contact.mobile || ''}`,
      idempotencyKey: payload?.idempotencyKey || undefined,
    } as any);
    const order = orderRes.data;

    if (order.status === 'PAID') {
      return { success: true, data: { orderId: order.id, reference: order.orderNumber, alreadyPaid: true, totalDisplay: totalDisp.amount, display_label: totalDisp.display_label } };
    }

    /* پرونده ویزا + مدارک (یک‌بار per order) */
    let visaCase = await this.prisma.visaCase.findFirst({ where: { userId, notes: { contains: order.id } } });
    if (!visaCase) {
      visaCase = await this.prisma.visaCase.create({
        data: {
          userId, visaTypeId: visa.id,
          caseNumber: `VISA-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
          status: files?.length ? 'DOCUMENTS_COMPLETE' : 'DOCUMENTS_INCOMPLETE',
          applicantName: leaderName,
          travelDate: leader.travel ? new Date(leader.travel) : null,
          visaCategory: variant.type,
          notes: `orderId=${order.id}\nنوع: ${variant.type}\nتماس: ${contact.email || '-'} / ${contact.code || ''}${contact.mobile || ''}\nتلفن ثابت: ${contact.landline || '-'}`,
        },
      });
      if (files?.length) {
        await this.prisma.visaCaseDocument.createMany({
          data: files.map((f) => ({
            caseId: visaCase!.id,
            fileName: `${String(f.fieldname || '').replace(/^doc::/, '')} — ${f.originalname}`,
            fileUrl: `/uploads/visa-docs/${f.filename}`, fileSize: f.size, mimeType: f.mimetype,
          })),
        });
      }
      await this.prisma.lead.create({
        data: {
          leadType: 'VISA', customerName: leaderName,
          phone: String(contact.mobile || '').replace(/\D/g, ''), email: contact.email || null,
          passengerCount: count, message: `سفارش ${order.orderNumber} — ${visa.title} / ${variant.type}`,
          source: 'WEB', status: 'NEW',
          notes: { orderId: order.id, caseId: visaCase.id, visaTypeId: visa.id, visaSlug: visa.slug, variantId: variant.id, adults, children, unitRial, totalRial, contact, passengers: pax },
        },
      });
    }

    /* پرداخت — بازاستفاده از پرداخت در جریان، جلوگیری از رکورد تکراری */
    const last = await this.prisma.payment.findFirst({ where: { orderId: order.id }, orderBy: { createdAt: 'desc' } });
    let gatewayUrl: string;
    if (last?.status === 'PENDING_GATEWAY' && last.gatewayTrackId) {
      const s: any = await this.settings.getGroup('payment');
      const base = s.zarinpal?.sandbox ? 'https://sandbox.zarinpal.com' : 'https://payment.zarinpal.com';
      gatewayUrl = last.gatewayName === 'MOCK'
        ? `${process.env.PUBLIC_WEB_URL || 'http://localhost:3002'}/payment/mock?authority=${last.gatewayTrackId}&amount=${last.amount}`
        : `${base}/pg/StartPay/${last.gatewayTrackId}`;
    } else {
      const pay: any = await this.payments.initiatePayment(order.id, userId, totalRial);
      gatewayUrl = pay.data.gatewayUrl;
    }

    return { success: true, data: {
      orderId: order.id, reference: order.orderNumber, caseId: visaCase.id, caseNumber: visaCase.caseNumber,
      gatewayUrl, amountRial: totalRial, totalDisplay: totalDisp.amount, display_label: totalDisp.display_label,
      documents: files?.length || 0,
    } };
  }

  /* رزرو عمومی ویزا: Core قیمت را از DB خودش می‌خواند و مبلغ را محاسبه می‌کند (نه فرانت) */
  async createBookingRequest(slug: string, dto: VisaBookingDto) {
    const visa = await this.prisma.visaType.findFirst({ where: { slug: { in: this.slugVariants(slug) }, isActive: true } });
    if (!visa) throw new NotFoundException('Visa not found');
    const variant = await this.prisma.visaVariant.findFirst({
      where: { id: dto.variantId, visaTypeId: visa.id, isActive: true },
      include: { price: true },
    });
    if (!variant || !variant.price) throw new BadRequestException('Variant not available');
    const unitPrice = variant.price.price;
    const currency = variant.price.currency;
    const totalAmount = unitPrice * dto.count; // ← محاسبه فقط در Core
    const unitToman = await this.exchange.convertToToman(unitPrice, currency);
    const totalToman = unitToman != null ? unitToman * dto.count : null;
    const unitDisp = await this.exchange.convertForDisplay(unitPrice, currency);
    const totalDisp = await this.exchange.convertForDisplay(unitPrice * dto.count, currency);

    if (dto.idempotencyKey) {
      const dup = await this.prisma.lead.findFirst({ where: { leadType: 'VISA', notes: { path: ['idempotencyKey'], equals: dto.idempotencyKey } } });
      if (dup) return { success: true, data: { reference: dup.id, totalAmount, currency, unitPrice, unitToman, totalToman, unitDisplay: unitDisp.amount, totalDisplay: totalDisp.amount, display_unit: unitDisp.display_unit, display_label: unitDisp.display_label, count: dto.count, status: dup.status }, meta: { message: 'Duplicate request (idempotent)' } };
    }

    const lead = await this.prisma.lead.create({
      data: {
        leadType: 'VISA', customerName: dto.customerName, phone: dto.phone, email: dto.email || null,
        passengerCount: dto.count, message: dto.message || null, source: 'WEB', status: 'NEW',
        notes: { visaTypeId: visa.id, visaSlug: visa.slug, visaTitle: visa.title, variantId: variant.id, variantType: variant.type, duration: variant.duration, person: variant.person, unitPrice, currency, totalAmount, unitToman, totalToman, idempotencyKey: dto.idempotencyKey || null },
      },
    });
    return { success: true, data: { reference: lead.id, totalAmount, currency, unitPrice, unitToman, totalToman, unitDisplay: unitDisp.amount, totalDisplay: totalDisp.amount, display_unit: unitDisp.display_unit, display_label: unitDisp.display_label, count: dto.count, status: lead.status } };
  }

  async createCase(userId: string, dto: CreateVisaCaseDto) {
    // Find country if countryId provided
    let country = null;
    if (dto.countryId) {
      country = await this.prisma.visaCountry.findUnique({
        where: { id: dto.countryId },
      });
      if (!country) {
        throw new BadRequestException('Country not found');
      }
    }

    // Find VisaType if visaTypeId provided (new system)
    let visaType = null;
    if (dto.visaTypeId) {
      visaType = await this.prisma.visaType.findUnique({
        where: { id: dto.visaTypeId },
      });
      if (!visaType) {
        throw new BadRequestException('Visa type not found');
      }
    }

    const caseNumber = `VISA-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

    const visaCase = await this.prisma.$transaction(async (tx) => {
      const newCase = await tx.visaCase.create({
        data: {
          userId,
          countryId: dto.countryId || null,
          visaTypeId: dto.visaTypeId || null,
          caseNumber,
          status: 'INITIAL',
          applicantName: dto.applicantName,
          applicantPassport: dto.applicantPassport,
          travelDate: dto.travelDate ? new Date(dto.travelDate) : null,
          visaCategory: dto.visaType, // renamed field (text value like TOURIST)
          notes: dto.notes,
          timeline: {
            create: {
              action: 'CASE_CREATED',
              newStatus: 'INITIAL',
              description: `Visa case created${country ? ` for ${country.name}` : ''}${visaType ? ` - ${visaType.title}` : ''}`,
            },
          },
        },
        include: {
          country: true,
          visaType: true,
        },
      });

      return newCase;
    });

    return {
      success: true,
      data: visaCase,
    };
  }

  async getUserCases(userId: string, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;

    const [cases, total] = await this.prisma.$transaction([
      this.prisma.visaCase.findMany({
        where: { userId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          country: true,
          visaType: true,
          documents: {
            take: 3,
            orderBy: { uploadedAt: 'desc' },
          },
          appointments: {
            take: 1,
            orderBy: { appointmentDate: 'desc' },
          },
        },
      }),
      this.prisma.visaCase.count({ where: { userId } }),
    ]);

    return {
      success: true,
      data: cases,
      meta: {
        page,
        per_page: limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
    };
  }

  async getCaseById(userId: string, caseId: string) {
    const visaCase = await this.prisma.visaCase.findFirst({
      where: { id: caseId, userId },
      include: {
        country: {
          include: {
            checklists: true,
          },
        },
        visaType: {
          include: {
            visaChecklists: true,
          },
        },
        documents: {
          orderBy: { uploadedAt: 'desc' },
        },
        appointments: {
          orderBy: { appointmentDate: 'desc' },
        },
        timeline: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!visaCase) {
      throw new NotFoundException('Visa case not found');
    }

    return {
      success: true,
      data: visaCase,
    };
  }

  async updateCaseStatus(caseId: string, dto: UpdateVisaCaseStatusDto, changedBy: string) {
    const visaCase = await this.prisma.visaCase.findUnique({ where: { id: caseId } });
    if (!visaCase) {
      throw new NotFoundException('Visa case not found');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const updatedCase = await tx.visaCase.update({
        where: { id: caseId },
        data: {
          status: dto.status,
          notes: dto.notes ? `${visaCase.notes || ''}\n${dto.notes}` : visaCase.notes,
        },
      });

      await tx.visaCaseTimeline.create({
        data: {
          caseId,
          action: 'STATUS_CHANGED',
          oldStatus: visaCase.status,
          newStatus: dto.status,
          description: dto.notes || `Status changed to ${dto.status}`,
          changedBy,
        },
      });

      return updatedCase;
    });

    return {
      success: true,
      data: updated,
    };
  }

  async createAppointment(caseId: string, dto: CreateAppointmentDto) {
    const visaCase = await this.prisma.visaCase.findUnique({ where: { id: caseId } });
    if (!visaCase) {
      throw new NotFoundException('Visa case not found');
    }

    const appointment = await this.prisma.$transaction(async (tx) => {
      const newAppointment = await tx.visaAppointment.create({
        data: {
          caseId,
          appointmentDate: new Date(dto.appointmentDate),
          location: dto.location,
          referenceNumber: dto.referenceNumber,
          notes: dto.notes,
          status: 'SCHEDULED',
        },
      });

      await tx.visaCaseTimeline.create({
        data: {
          caseId,
          action: 'APPOINTMENT_SCHEDULED',
          description: `Appointment scheduled for ${dto.appointmentDate}`,
        },
      });

      if (visaCase.status === 'APPOINTMENT_NEEDED') {
        await tx.visaCase.update({
          where: { id: caseId },
          data: { status: 'APPOINTMENT_DONE' },
        });
      }

      return newAppointment;
    });

    return {
      success: true,
      data: appointment,
    };
  }
}
