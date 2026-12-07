export type ToastTone = 'neutral' | 'success' | 'error';

export interface ToastItem {
  id: number;
  title: string;
  description?: string;
  tone: ToastTone;
  remainingMs: number;
  startedAt: number;
  timer?: ReturnType<typeof setTimeout>;
}

let nextId = 1;

class ToastStore {
  items = $state<ToastItem[]>([]);
  private paused = false;

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.pauseAll();
        } else {
          this.resumeAll();
        }
      });
    }
  }

  push(title: string, options?: { description?: string; tone?: ToastTone; durationMs?: number }) {
    const id = nextId++;
    const durationMs = options?.durationMs ?? 4500;
    const item: ToastItem = {
      id,
      title,
      description: options?.description,
      tone: options?.tone ?? 'neutral',
      remainingMs: durationMs,
      startedAt: Date.now(),
    };

    // Keep stack tidy (max 3 visible)
    if (this.items.length >= 3) {
      const oldest = this.items[0];
      if (oldest) this.dismiss(oldest.id);
    }

    this.items = [...this.items, item];
    if (!this.paused) {
      this.scheduleDismiss(item);
    }
    return id;
  }

  dismiss(id: number) {
    const found = this.items.find((t) => t.id === id);
    if (found?.timer) clearTimeout(found.timer);
    this.items = this.items.filter((t) => t.id !== id);
  }

  pauseAll() {
    if (this.paused) return;
    this.paused = true;
    const now = Date.now();
    for (const item of this.items) {
      if (item.timer) {
        clearTimeout(item.timer);
        item.timer = undefined;
      }
      item.remainingMs = Math.max(400, item.remainingMs - (now - item.startedAt));
    }
  }

  resumeAll() {
    if (!this.paused) return;
    this.paused = false;
    for (const item of this.items) {
      item.startedAt = Date.now();
      this.scheduleDismiss(item);
    }
  }

  private scheduleDismiss(item: ToastItem) {
    if (item.timer) clearTimeout(item.timer);
    item.timer = setTimeout(() => {
      this.dismiss(item.id);
    }, item.remainingMs);
  }
}

export const toast = new ToastStore();
