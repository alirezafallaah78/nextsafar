import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CustomerAuthService } from '../../customer-auth/customer-auth.service';

@Injectable()
export class PaymentAuthGuard implements CanActivate {
  constructor(private jwt: JwtService, private customer: CustomerAuthService) {}
  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const auth = req.headers['authorization'];
    if (auth && auth.startsWith('Bearer ')) {
      try { const p: any = await this.jwt.verifyAsync(auth.slice(7)); req.user = { userId: p.sub, sub: p.sub, roles: p.roles }; return true; } catch {}
    }
    const c = await this.customer.userByToken(req.headers['x-ns-session']);
    if (c) { req.user = { userId: c.user.id, sub: c.user.id }; return true; }
    throw new UnauthorizedException();
  }
}
