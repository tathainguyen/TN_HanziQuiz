import { useEffect, useRef } from 'react';

/**
 * Quản lý ngăn xếp nút Quay lại (Back button stack) cho Android (.apk) & Mobile Web.
 * Thứ tự ưu tiên:
 *   priority 100: Modal đang mở (đóng modal trên cùng trước)
 *   priority 50 : Màn hình con (đang làm trắc nghiệm -> setup, chi tiết bộ -> danh sách bộ)
 *   priority 10 : Lịch sử chuyển tab (quay lại tab trước)
 *   Mặc định    : Ở màn gốc -> bấm lần 2 trong 2 giây để thoát app.
 */

type BackHandler = () => boolean | void;

interface RegisteredHandler {
  id: number;
  priority: number;
  handler: BackHandler;
}

let nextId = 1;
const handlers: RegisteredHandler[] = [];

export function registerBackHandler(handler: BackHandler, priority = 0): () => void {
  const id = nextId++;
  handlers.push({ id, priority, handler });
  handlers.sort((a, b) => a.priority - b.priority || a.id - b.id);

  return () => {
    const idx = handlers.findIndex((h) => h.id === id);
    if (idx !== -1) handlers.splice(idx, 1);
  };
}

export function dispatchBackAction(): boolean {
  for (let i = handlers.length - 1; i >= 0; i--) {
    const res = handlers[i].handler();
    if (res !== false) {
      return true;
    }
  }
  return false;
}

export function useBackHandler(active: boolean, onBack: () => void, priority = 50): void {
  const callbackRef = useRef(onBack);
  callbackRef.current = onBack;

  useEffect(() => {
    if (!active) return;
    return registerBackHandler(() => {
      callbackRef.current();
      return true;
    }, priority);
  }, [active, priority]);
}
