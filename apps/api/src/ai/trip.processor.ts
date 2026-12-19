import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { TripPlannerService } from './trip-planner.service';
import { PrismaService } from '../prisma/prisma.service';

@Processor('ai-trip')
export class TripProcessor extends WorkerHost {
  private readonly logger = new Logger(TripProcessor.name);
  constructor(private planner: TripPlannerService, private prisma: PrismaService) { super(); }

  async process(job: Job): Promise<any> {
    if (job.name === 'generate') {
      this.logger.log(`🔄 Processing AI trip #${job.data.planId} (attempt ${job.attemptsMade + 1})`);
      try {
        await this.planner.process(job.data.planId);
      } catch (e: any) {
        const max = job.opts?.attempts ?? 3;
        if (job.attemptsMade >= max - 1) {
          this.logger.error(`AI trip #${job.data.planId} permanently failed: ${e?.message || e}`);
          await this.prisma.aiTripPlan.update({
            where: { id: job.data.planId },
            data: { status: 'failed', errorMessage: String(e?.message || e).slice(0, 500) },
          }).catch(() => {});
        }
        throw e;
      }
    }
  }
}
