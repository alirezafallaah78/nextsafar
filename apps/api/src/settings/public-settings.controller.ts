import { Controller, Get } from '@nestjs/common';
import { SettingsService } from './settings.service';

/** کانفیگ عمومی سایت برای فرانت — بدون احراز هویت */
@Controller('public')
export class PublicSettingsController {
  constructor(private settings: SettingsService) {}

  @Get('site-config')
  async siteConfig() {
    const g: any = await this.settings.getGroup('general');
    const s: any = await this.settings.getGroup('seo');
    return {
      ok: true,
      site: { name: g.siteName, nameEn: g.siteNameEn, url: g.siteUrl, phone: g.supportPhone, email: g.supportEmail, address: g.address, tagline: g.tagline, language: g.language, currency: g.currency, timezone: g.timezone },
      maintenance: { enabled: !!g.maintenanceMode, message: g.maintenanceMessage },
      seo: { defaultTitle: s.defaultTitle, titleTemplate: s.titleTemplate, defaultDescription: s.defaultDescription, defaultKeywords: s.defaultKeywords, ogImage: s.ogImage, twitterHandle: s.twitterHandle, googleAnalyticsId: s.googleAnalyticsId, googleSearchConsole: s.googleSearchConsole, robotsTxt: s.robotsTxt, sitemapEnabled: s.sitemapEnabled !== false },
    };
  }
}
