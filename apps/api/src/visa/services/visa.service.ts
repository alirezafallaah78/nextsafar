import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateVisaCaseDto, UpdateVisaCaseStatusDto, CreateAppointmentDto } from '../dto/visa.dto';
import { VisaBookingDto } from '../dto/visa-booking.dto';
import { ExchangeService } from '../../exchange/exchange.service';

@Injectable()
export class VisaService {
  constructor(private prisma: PrismaService, private exchange: ExchangeService) {}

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

  /* عمومی: ویزا + variantهای فعال با شناسه Core (برای فرانت) */
  async getPublicVisaBySlug(slug: string) {
    const visa = await this.prisma.visaType.findFirst({
      where: { slug, isActive: true },
      include: { variants: { where: { isActive: true }, orderBy: { sortOrder: 'asc' }, include: { price: true } } },
    });
    if (!visa) throw new NotFoundException('Visa not found');
    const variants = await Promise.all(
      visa.variants.map(async (v) => ({
        id: v.id, type: v.type, duration: v.duration, person: v.person,
        price: v.price?.price ?? null, currency: v.price?.currency ?? visa.currency,
        priceToman: v.price?.price != null ? await this.exchange.convertToToman(v.price.price, v.price?.currency ?? visa.currency) : null,
      })),
    );
    return {
      success: true,
      data: {
        id: visa.id, slug: visa.slug, title: visa.title,
        basePrice: visa.basePrice, currency: visa.currency,
        basePriceToman: visa.basePrice != null ? await this.exchange.convertToToman(visa.basePrice, visa.currency) : null,
        issueTime: visa.issueTime, expiryTime: visa.expiryTime,
        variants,
      },
    };
  }

  /* رزرو عمومی ویزا: Core قیمت را از DB خودش می‌خواند و مبلغ را محاسبه می‌کند (نه فرانت) */
  async createBookingRequest(slug: string, dto: VisaBookingDto) {
    const visa = await this.prisma.visaType.findFirst({ where: { slug, isActive: true } });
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

    if (dto.idempotencyKey) {
      const dup = await this.prisma.lead.findFirst({ where: { leadType: 'VISA', notes: { path: ['idempotencyKey'], equals: dto.idempotencyKey } } });
      if (dup) return { success: true, data: { reference: dup.id, totalAmount, currency, unitPrice, unitToman, totalToman, count: dto.count, status: dup.status }, meta: { message: 'Duplicate request (idempotent)' } };
    }

    const lead = await this.prisma.lead.create({
      data: {
        leadType: 'VISA', customerName: dto.customerName, phone: dto.phone, email: dto.email || null,
        passengerCount: dto.count, message: dto.message || null, source: 'WEB', status: 'NEW',
        notes: { visaTypeId: visa.id, visaSlug: visa.slug, visaTitle: visa.title, variantId: variant.id, variantType: variant.type, duration: variant.duration, person: variant.person, unitPrice, currency, totalAmount, unitToman, totalToman, idempotencyKey: dto.idempotencyKey || null },
      },
    });
    return { success: true, data: { reference: lead.id, totalAmount, currency, unitPrice, unitToman, totalToman, count: dto.count, status: lead.status } };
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
