import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { SettingsService } from '../settings/settings.service';
import { decryptSecret } from '../common/crypto.util';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  constructor(private settings: SettingsService) {}

  private async cfg() {
    const s: any = await this.settings.getGroup('email');
    return {
      ...s,
      password: decryptSecret(s.password_enc || ''),
      mailgun: { ...s.mailgun, api_key: decryptSecret(s.mailgun?.api_key_enc || '') },
      sendgrid: { ...s.sendgrid, api_key: decryptSecret(s.sendgrid?.api_key_enc || '') },
    };
  }

  private transport(s: any) {
    return nodemailer.createTransport({
      host: s.host,
      port: Number(s.port) || 587,
      secure: s.encryption === 'ssl',
      auth: s.username ? { user: s.username, pass: s.password } : undefined,
      tls: { rejectUnauthorized: true },
    });
  }

  private configured(s: any): boolean {
    if (!s.enabled || s.provider === 'disabled') return false;
    if (s.provider === 'smtp') return !!s.host;
    if (s.provider === 'mailgun') return !!(s.mailgun?.api_key && s.mailgun?.domain);
    if (s.provider === 'sendgrid') return !!s.sendgrid?.api_key;
    return false;
  }

  async send(to: string, subject: string, text: string, html?: string): Promise<void> {
    const s = await this.cfg();
    if (!this.configured(s)) {
      if (process.env.NODE_ENV !== 'production') { this.logger.warn(`[MAIL DEV] to ${to}: ${subject}`); return; }
      throw new Error('سرویس ایمیل پیکربندی نشده است');
    }
    const from = `"${s.from_name || 'سفر بعدی'}" <${s.from_email || s.username}>`;
    if (s.provider === 'smtp') {
      await this.transport(s).sendMail({ from, to, subject, text, html: html || text.replace(/\n/g, '<br/>') });
      return;
    }
    if (s.provider === 'mailgun') {
      const form = new URLSearchParams({ from, to, subject, text, html: html || text.replace(/\n/g, '<br/>') });
      const res = await fetch(`https://api.mailgun.net/v3/${s.mailgun.domain}/messages`, {
        method: 'POST',
        headers: { Authorization: 'Basic ' + Buffer.from(`api:${s.mailgun.api_key}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(), signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw new Error(`Mailgun HTTP ${res.status}`);
      return;
    }
    const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: { Authorization: `Bearer ${s.sendgrid.api_key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: to }] }],
        from: { email: s.from_email || s.username, name: s.from_name || 'سفر بعدی' },
        subject,
        content: [{ type: 'text/plain', value: text }],
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`SendGrid HTTP ${res.status}`);
  }

  async test(to?: string): Promise<{ success: boolean; message: string }> {
    const s = await this.cfg();
    if (!s.enabled || s.provider === 'disabled') return { success: false, message: 'سرویس ایمیل غیرفعال است' };
    try {
      if (s.provider === 'smtp') {
        if (!s.host) return { success: false, message: 'هاست SMTP وارد نشده' };
        await this.transport(s).verify();
        if (to) { await this.send(to, 'ایمیل تست سفر بعدی', 'اتصال ایمیل با موفقیت برقرار شد ✅'); return { success: true, message: `اتصال SMTP موفق — ایمیل تست به ${to} ارسال شد` }; }
        return { success: true, message: `اتصال به SMTP ${s.host} موفق بود` };
      }
      if (s.provider === 'mailgun') {
        if (!s.mailgun?.api_key || !s.mailgun?.domain) return { success: false, message: 'کلید/دامنه Mailgun وارد نشده' };
        const res = await fetch(`https://api.mailgun.net/v3/domains/${s.mailgun.domain}`, {
          headers: { Authorization: 'Basic ' + Buffer.from(`api:${s.mailgun.api_key}`).toString('base64') },
          signal: AbortSignal.timeout(12000),
        });
        return res.ok ? { success: true, message: 'اتصال Mailgun موفق بود' } : { success: false, message: `Mailgun HTTP ${res.status}` };
      }
      const res = await fetch('https://api.sendgrid.com/v3/scopes', {
        headers: { Authorization: `Bearer ${s.sendgrid.api_key}` }, signal: AbortSignal.timeout(12000),
      });
      return res.ok ? { success: true, message: 'اتصال SendGrid موفق بود' } : { success: false, message: `SendGrid HTTP ${res.status}` };
    } catch (e: any) {
      return { success: false, message: e?.message || 'خطا در اتصال' };
    }
  }
}
