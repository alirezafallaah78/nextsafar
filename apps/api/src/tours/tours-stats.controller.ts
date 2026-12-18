import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('tours')
export class ToursStatsController {
  constructor(private prisma: PrismaService) {}

  @Get('count')
  async getActiveToursCount() {
    const count = await this.prisma.tour.count({
      where: {
        status: {
          in: ['PUBLISHED', 'SELLING']
        }
      }
    });
    
    return {
      success: true,
      data: {
        activeTours: count,
        published: await this.prisma.tour.count({ where: { status: 'PUBLISHED' } }),
        selling: await this.prisma.tour.count({ where: { status: 'SELLING' } }),
        draft: await this.prisma.tour.count({ where: { status: 'DRAFT' } }),
        total: await this.prisma.tour.count()
      }
    };
  }

  @Get('stats')
  async getToursStats() {
    const [activeTours, totalTours, totalDestinations, totalCategories] = await Promise.all([
      this.prisma.tour.count({
        where: { status: { in: ['PUBLISHED', 'SELLING'] } }
      }),
      this.prisma.tour.count(),
      this.prisma.tourDestination.count({ where: { isActive: true } }),
      this.prisma.tourCategory.count()
    ]);

    return {
      success: true,
      data: {
        activeTours,
        totalTours,
        totalDestinations,
        totalCategories
      }
    };
  }
}
