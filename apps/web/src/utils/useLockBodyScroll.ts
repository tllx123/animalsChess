import { useEffect } from 'react';

let lockCount = 0;
let savedHtmlOverflow = '';
let savedHtmlOverscroll = '';
let savedBodyOverflow = '';
let savedBodyOverscroll = '';
let savedBodyPaddingRight = '';

/**
 * 在弹窗打开期间锁定外层页面滚动（支持多层嵌套弹窗引用计数安全解锁）：
 * - 同时锁死 html 与 body 的 overflow，并设置 overscroll-behavior: none 防止移动端/触控板滚动穿透；
 * - 桌面端若存在纵向滚动条，自动补偿 paddingRight 避免页面横向跳动。
 */
export function useLockBodyScroll(locked: boolean): void {
  useEffect(() => {
    if (!locked || typeof document === 'undefined') return;

    const html = document.documentElement;
    const body = document.body;

    if (lockCount === 0) {
      savedHtmlOverflow = html.style.overflow;
      savedHtmlOverscroll = html.style.overscrollBehavior;
      savedBodyOverflow = body.style.overflow;
      savedBodyOverscroll = body.style.overscrollBehavior;
      savedBodyPaddingRight = body.style.paddingRight;

      const scrollbarWidth = Math.max(0, window.innerWidth - html.clientWidth);
      if (scrollbarWidth > 0) {
        const computedPadding = parseFloat(window.getComputedStyle(body).paddingRight || '0') || 0;
        body.style.paddingRight = `${computedPadding + scrollbarWidth}px`;
      }
      html.style.overflow = 'hidden';
      html.style.overscrollBehavior = 'none';
      body.style.overflow = 'hidden';
      body.style.overscrollBehavior = 'none';
    }

    lockCount += 1;

    return () => {
      lockCount = Math.max(0, lockCount - 1);
      if (lockCount === 0) {
        html.style.overflow = savedHtmlOverflow;
        html.style.overscrollBehavior = savedHtmlOverscroll;
        body.style.overflow = savedBodyOverflow;
        body.style.overscrollBehavior = savedBodyOverscroll;
        body.style.paddingRight = savedBodyPaddingRight;
      }
    };
  }, [locked]);
}
