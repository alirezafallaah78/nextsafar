// NS-FIX-v1
import { Body, Controller, Headers, HttpCode, Post, Req, UnauthorizedException, UseGuards } from '@nestjs/common';
import { handleWpWebhook, reconcile, verifySignature } from './wp-identity.helpers';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller()
export class WpIdentityController {
  @Post('internal/wordpress/identity-sync')
  @HttpCode(200)
  async webhook(@Headers('x-ns-timestamp') ts: string, @Headers('x-ns-signature') sig: string, @Req() req: any) {
    const raw = JSON.stringify(req.body ?? {});
    if (!verifySignature(ts || '', sig || '', raw)) throw new UnauthorizedException('bad signature');
    return handleWpWebhook(req.body);
  }
  @Post('admin/identity/reconcile')
  @UseGuards(JwtAuthGuard)
  reconcile() { return reconcile(); }
}
