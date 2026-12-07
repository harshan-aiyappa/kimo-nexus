"use client";

import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Modal behaviour shared by every dialog (command palette, project modal):
 * - Escape closes from anywhere in the document, not just while focus is inside.
 * - Tab and Shift+Tab cycle inside the dialog; focus that escapes (a click on the page) is
 *   pulled back in.
 * - The page behind can't scroll.
 * - On close, focus returns to whatever opened the dialog.
 *
 * `initialFocus` is focused on open; without it the first focusable element is.
 */
export function useDialog(open: boolean, onClose: () => void, panel: RefObject<HTMLElement | null>, initialFocus?: RefObject<HTMLElement | null>) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusables = () => [...(panel.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])].filter((el) => el.offsetParent !== null || el === document.activeElement);
    // Leave focus alone if the dialog's content already placed it (e.g. an input that autofocuses).
    const first = requestAnimationFrame(() => {
      if (panel.current?.contains(document.activeElement)) return;
      (initialFocus?.current ?? focusables()[0])?.focus();
    });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close.current();
        return;
      }
      if (e.key !== "Tab") return;
      const els = focusables();
      if (!els.length) return;
      const [head, tail] = [els[0], els[els.length - 1]];
      const inside = panel.current?.contains(document.activeElement);
      if (!inside) {
        e.preventDefault();
        (e.shiftKey ? tail : head).focus();
      } else if (e.shiftKey && document.activeElement === head) {
        e.preventDefault();
        tail.focus();
      } else if (!e.shiftKey && document.activeElement === tail) {
        e.preventDefault();
        head.focus();
      }
    };
    const onFocusIn = (e: FocusEvent) => {
      if (panel.current && e.target instanceof Node && !panel.current.contains(e.target)) focusables()[0]?.focus();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      cancelAnimationFrame(first);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocusIn);
      document.body.style.overflow = prevOverflow;
      // The opener may have unmounted (e.g. a palette row); fall back to the body silently.
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [open, panel, initialFocus]);
}
