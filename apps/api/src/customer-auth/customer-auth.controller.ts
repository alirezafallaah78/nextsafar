import { Controller, Post, Get, Body, Req, Headers, UseInterceptors, UploadedFile, BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import * as crypto from 'crypto';
import { CustomerAuthService } from './customer-auth.service';

const avatarDir = join(process.cwd(), 'uploads', 'avatars');
if (!existsSync(avatarDir)) mkdirSync(avatarDir, { recursive: true });

@Controller('customer-auth')
export class CustomerAuthController {
  constructor(private readonly svc: CustomerAuthService) {}

  @Post('send-otp')
  sendOtp(@Body() body: any, @Req() req: any) { return this.svc.sendOtp(String(body?.phone || '').trim(), req); }

  @Post('verify-otp')
  verifyOtp(@Body() body: any, @Req() req: any) { return this.svc.verifyOtp(String(body?.phone || '').trim(), String(body?.code || '').trim(), req); }

  @Get('me')
  me(@Req() req: any) { return this.svc.me(req); }

  @Post('logout')
  logout(@Req() req: any) { return this.svc.logout(req); }

  @Get('public-config')
  publicConfig() { return this.svc.publicConfig(); }

  @Get('google/credentials')
  googleCreds(@Headers('x-ns-secret') secret: string) { return this.svc.googleCredentials(secret); }

  @Post('google/resolve-user')
  googleResolve(@Body() body: any, @Headers('x-ns-secret') secret: string, @Req() req: any) { return this.svc.googleResolve(body, secret, req); }

  @Get('account/profile')
  getProfile(@Req() req: any) { return this.svc.getProfile(req); }

  @Post('account/profile')
  updateProfile(@Body() body: any, @Req() req: any) { return this.svc.updateProfile(body, req); }

  @Post('account/phone')
  linkPhone(@Body() body: any, @Req() req: any) { return this.svc.linkPhone(body, req); }

  @Get('account/sessions')
  sessions(@Req() req: any) { return this.svc.listSessions(req); }

  @Post('account/sessions')
  revoke(@Body() body: any, @Req() req: any) { return this.svc.revokeSessions(body, req); }

  @Get('account/favorites')
  getFavs(@Req() req: any) { return this.svc.getFavorites(req); }

  @Post('account/favorites')
  setFavs(@Body() body: any, @Req() req: any) { return this.svc.setFavorites(body, req); }

  @Get('account/overview')
  overview(@Req() req: any) { return this.svc.overview(req); }

  @Get('account/bookings')
  bookings(@Req() req: any) { return this.svc.bookings(req); }

  @Get('account/transactions')
  transactions(@Req() req: any) { return this.svc.transactions(req); }

  @Post('account/avatar')
  @UseInterceptors(FileInterceptor('avatar', {
    storage: diskStorage({
      destination: avatarDir,
      filename: (_req, file, cb) => cb(null, `${crypto.randomBytes(16).toString('hex')}${extname(file.originalname).toLowerCase() || '.jpg'}`),
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) cb(null, true);
      else cb(new BadRequestException({ ok: false, error: 'invalid_file' }) as any, false);
    },
  }))
  avatar(@UploadedFile() file: any, @Req() req: any) {
    if (!file) throw new BadRequestException({ ok: false, error: 'no_file' });
    return this.svc.saveAvatar(file.filename, req);
  }
}
