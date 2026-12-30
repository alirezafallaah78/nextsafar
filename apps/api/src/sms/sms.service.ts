import { Injectable, Logger } from '@nestjs/common';
import { SettingsService } from '../settings/settings.service';
import { decryptSecret } from '../common/crypto.util';

/** سرویس پیامک چندپروایدری — کاوه‌نگار و ملی پیامک (از ادمین قابل انتخاب) */
@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  constructor(private settings: SettingsService) {}

  private async cfg() {
    const s: any = await this.settings.getGroup('sms');
    return {
      ...s,
      kavenegar: { ...s.kavenegar, api_key: decryptSecret(s.kavenegar?.api_key_enc || '') },
      meli: { ...s.meli, password: decryptSecret(s.meli?.password_enc || '') },
    };
  }

  private configured(s: any): boolean {
    if (!s.enabled || s.provider === 'disabled') return false;
    if (s.provider === 'kavenegar') return !!s.kavenegar?.api_key;
    if (s.provider === 'meli_payamak') return !!(s.meli?.username && s.meli?.password);
    return false;
  }

  async sendOtp(phone: string, code: string): Promise<void> {
    const s = await this.cfg();
    if (!this.configured(s)) {
      if (process.env.NODE_ENV !== 'production') { this.logger.warn(`[SMS DEV] OTP for ${phone}: ${code}`); return; }
      throw new Error('سرویس پیامک پیکربندی نشده است');
    }
    if (s.provider === 'kavenegar') {
      const k = s.kavenegar;
      const url = `https://api.kavenegar.com/v1/${k.api_key}/verify/lookup.json?receptor=${encodeURIComponent(phone)}&token=${encodeURIComponent(code)}&template=${encodeURIComponent(k.template || 'nextsafar-otp')}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
      const data: any = await res.json().catch(() => ({}));
      if (data?.return?.status !== 200) throw new Error(data?.return?.message || `Kavenegar HTTP ${res.status}`);
      return;
    }
    const m = s.meli;
    const res = await fetch('https://rest.payamak-panel.com/api/SendSMS/BaseServiceNumber', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: m.username, password: m.password, to: phone, bodyId: Number(m.body_id) || 0, text: code }),
      signal: AbortSignal.timeout(12000),
    });
    const data: any = await res.json().catch(() => ({}));
    if (Number(data?.RetStatus) !== 1) throw new Error(data?.StrRetStatus || `MeliPayamak HTTP ${res.status}`);
  }

  async send(phone: string, text: string): Promise<void> {
    const s = await this.cfg();
    if (!this.configured(s)) {
      if (process.env.NODE_ENV !== 'production') { this.logger.warn(`[SMS DEV] to ${phone}: ${text}`); return; }
      throw new Error('سرویس پیامک پیکربندی نشده است');
    }
    const body = s.signature ? `${text}\n${s.signature}` : text;
    if (s.provider === 'kavenegar') {
      const k = s.kavenegar;
      const form = new URLSearchParams({ receptor: phone, sender: k.sender || '', message: body });
      const res = await fetch(`https://api.kavenegar.com/v1/${k.api_key}/sms/send.json`, {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form.toString(),
        signal: AbortSignal.timeout(12000),
      });
      const data: any = await res.json().catch(() => ({}));
      if (data?.return?.status !== 200) throw new Error(data?.return?.message || `Kavenegar HTTP ${res.status}`);
      return;
    }
    const m = s.meli;
    const res = await fetch('https://rest.payamak-panel.com/api/SendSMS/SendSMS', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: m.username, password: m.password, to: phone, from: m.sender || '', text: body }),
      signal: AbortSignal.timeout(12000),
    });
    const data: any = await res.json().catch(() => ({}));
    if (Number(data?.RetStatus) !== 1) throw new Error(data?.StrRetStatus || `MeliPayamak HTTP ${res.status}`);
  }

  async test(to?: string): Promise<{ success: boolean; message: string }> {
    const s = await this.cfg();
    if (!s.enabled || s.provider === 'disabled') return { success: false, message: 'سرویس پیامک غیرفعال است' };
    try {
      if (s.provider === 'kavenegar') {
        if (!s.kavenegar?.api_key) return { success: false, message: 'کلید API کاوه‌نگار وارد نشده' };
        const res = await fetch(`https://api.kavenegar.com/v1/${s.kavenegar.api_key}/account/info.json`, { signal: AbortSignal.timeout(12000) });
        const data: any = await res.json().catch(() => ({}));
        if (data?.return?.status !== 200) return { success: false, message: data?.return?.message || 'کلید نامعتبر' };
        if (to) { await this.send(to, 'پیامک تست سفر بعدی ✅'); return { success: true, message: `اتصال موفق — پیامک تست به ${to} ارسال شد` }; }
        return { success: true, message: `اتصال کاوه‌نگار موفق — اعتبار باقی‌مانده: ${Math.round(data?.return?.data?.remaincredit ?? 0)} پیامک` };
      }
      if (!s.meli?.username || !s.meli?.password) return { success: false, message: 'نام کاربری/رمز ملی پیامک وارد نشده' };
      const res = await fetch('https://rest.payamak-panel.com/api/SendSMS/GetCredit', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: s.meli.username, password: s.meli.password }),
        signal: AbortSignal.timeout(12000),
      });
      const credit = Number(await res.text().catch(() => 'NaN'));
      if (isNaN(credit)) return { success: false, message: 'پاسخ نامعتبر — نام کاربری/رمز را بررسی کنید' };
      if (to) { await this.send(to, 'پیامک تست سفر بعدی ✅'); return { success: true, message: `اتصال موفق — پیامک تست به ${to} ارسال شد` }; }
      return { success: true, message: `اتصال ملی پیامک موفق — اعتبار باقی‌مانده: ${Math.round(credit)} پیامک` };
    } catch (e: any) {
      return { success: false, message: e?.message || 'خطا در اتصال' };
    }
  }
}
