// NS-FIX-v1 — global interceptor: register guard / login self-heal / profile push
import { CallHandler, ConflictException, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, catchError, from, switchMap, tap, throwError } from 'rxjs';
import { wpVerify, linkIdentity, healPassword, wpPushProfile, normMobile } from './wp-identity.helpers';

@Injectable()
export class WpIdentityInterceptor implements NestInterceptor {
  intercept(ctx: ExecutionContext, next: CallHandler): Observable<any> {
    const req = ctx.switchToHttp().getRequest();
    const url: string = req.url || '';
    const method: string = req.method || 'GET';
    const body = req.body || {};
    if (/\/internal\//.test(url)) return next.handle(); // webhook path — no push loop
    const hasCreds = body?.password && (body?.email || body?.mobile || body?.username);
    const isRegister = method === 'POST' && /register|sign-?up/i.test(url) && hasCreds;
    const isLogin = method === 'POST' && /login|sign-?in/i.test(url) && hasCreds;
    const isProfile = /PATCH|PUT|POST/.test(method) && /(users\/profile|auth\/me|admin\/users\/[^/]+|users\/[^/]+)$/.test(url.split('?')[0]) && (body?.email || body?.mobile);

    const pre = async () => {
      if (!isRegister) return;
      const v = await wpVerify(body.email, body.mobile, body.password);
      if (v?.exists && !v?.matched && !v?.error) {
        throw new ConflictException({
          code: 'PASSWORD_MISMATCH_WP',
          message: 'این ایمیل/شماره در وردپرس ثبت شده است. رمز عبور باید با رمز حساب وردپرس شما یکسان باشد (یا از بازیابی رمز استفاده کنید).',
        });
      }
      if (v?.matched) (req as any).__nsWp = v.user;
    };

    return from(pre()).pipe(
      switchMap(() =>
        next.handle().pipe(
          tap((res) => {
            const data = res?.data ?? res;
            if (isRegister && (req as any).__nsWp) {
              const id = data?.id ?? data?.user?.id;
              if (id) void linkIdentity(id, (req as any).__nsWp);
            }
            if (isProfile) {
              const id = data?.id ?? (req as any).user?.id ?? (req as any).user?.userId;
              void wpPushProfile({ userId: id, email: data?.email ?? (req as any).user?.email, new_email: body.email, new_mobile: body.mobile ? normMobile(body.mobile) : undefined });
            }
          }),
          catchError((err) => {
            const status = err?.status ?? err?.getStatus?.();
            if (isLogin && status === 401 && !(req as any).__nsHealed) {
              (req as any).__nsHealed = true;
              return from(healPassword(body.email || body.username, body.mobile, body.password)).pipe(
                switchMap((ok) => (ok ? next.handle() : throwError(() => err))),
              );
            }
            return throwError(() => err);
          }),
        ),
      ),
    );
  }
}
