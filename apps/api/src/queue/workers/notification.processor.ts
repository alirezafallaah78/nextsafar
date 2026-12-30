import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { Logger } from '@nestjs/common';
import { SmsService } from '../../sms/sms.service';
import { MailService } from '../../mail/mail.service';

@Processor('notifications')
export class NotificationProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationProcessor.name);

  constructor(private readonly prisma: PrismaService, private readonly sms: SmsService, private readonly mail: MailService) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    this.logger.log(`🔄 Processing notification job ${job.id}`);
    const { notificationId, channel, recipient, template, data, subject } = job.data;
    const text = String(template || '').replace(/\{\{(\w+)\}\}/g, (_: string, k: string) => String(data?.[k] ?? ''));
    
    try {
      // Simulate sending based on channel
      switch (channel) {
        case 'SMS':
          await this.sms.send(recipient, text);
          break;
        case 'EMAIL':
          await this.mail.send(recipient, subject || 'اعلان سفر بعدی', text);
          break;
        case 'INTERNAL':
          this.logger.log(`🔔 [INTERNAL] Notification stored in DB`);
          break;
        case 'WHATSAPP':
          this.logger.log(`💬 [MOCK WHATSAPP] To: ${recipient}, Template: ${template}`);
          break;
      }

      // Update notification status
      await this.prisma.notification.update({
        where: { id: notificationId },
        data: {
          status: 'SENT',
          sentAt: new Date(),
          attempts: { increment: 1 },
        },
      });

      this.logger.log(`✅ Notification sent: ${notificationId}`);
    } catch (error) {
      await this.prisma.notification.update({
        where: { id: notificationId },
        data: {
          status: 'FAILED',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
          attempts: { increment: 1 },
        },
      });

      this.logger.error(`❌ Notification failed: ${notificationId}`, error);
      throw error;
    }
  }
}
