"use client";

import { Component, type ReactNode } from "react";

/**
 * SectionGuard — مرز خطای هر سکشن صفحه اصلی
 * اگر یک سکشن داده‌محور throw کند (WP قطع/داده نامعتبر)،
 * فقط همان سکشن حذف می‌شود — نه کل صفحه.
 * رفتار خالی‌بودن سکشن‌ها (return null) با رفتار خطا یکسان می‌شود.
 */
export default class SectionGuard extends Component<
  { children: ReactNode; name: string },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("[section]", this.props.name, error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}