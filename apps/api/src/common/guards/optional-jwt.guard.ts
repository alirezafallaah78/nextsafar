import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

/** مثل JwtAuthGuard ولی بدون توکن هم اجازه می‌دهد (مهمان). در صورت وجود توکن، req.user پر می‌شود. */
@Injectable()
export class OptionalJwtGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const h: string = req.headers?.authorization || '';
    if (h.startsWith('Bearer ')) {
      try {
        const payload: any = await this.jwt.verifyAsync(h.slice(7));
        req.user = { userId: payload.sub, sub: payload.sub, mobile: payload.mobile, roles: payload.roles };
      } catch {}
    }
    return true;
  }
}
