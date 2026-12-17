import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export interface ToastItem {
  id: number;
  title: string;
  description?: string;
  tone: 'default' | 'success' | 'danger';
}

let nextId = 0;
let queue: ToastItem[] = [];
const listeners = new Set<(items: ToastItem[]) => void>();

function notify() {
  listeners.forEach((fn) => fn([...queue]));
}

export const toast = {
  show(title: string, description?: string, tone: ToastItem['tone'] = 'default') {
    const item: ToastItem = { id: ++nextId, title, description, tone };
    queue = [...queue.slice(-2), item];
    notify();
    window.setTimeout(() => {
      queue = queue.filter((x) => x.id !== item.id);
      notify();
    }, 2600);
  },
};

export function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    listeners.add(setItems);
    return () => {
      listeners.delete(setItems);
    };
  }, []);

  if (!mounted) return null;

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[90] flex flex-col items-center gap-2 px-4 pb-[calc(env(safe-area-inset-bottom)+var(--tabbar-h)+1rem)] md:pb-6"
    >
      {items.map((item) => (
        <div
          key={item.id}
          className="toast-item pointer-events-auto flex max-w-[92vw] items-center gap-2.5 rounded-[var(--radius-sm)] border border-line-strong bg-raised px-3.5 py-2.5 shadow-[var(--shadow-toast)]"
        >
          <span
            aria-hidden="true"
            className={
              item.tone === 'success'
                ? 'size-1.5 shrink-0 rounded-full bg-ok'
                : item.tone === 'danger'
                  ? 'size-1.5 shrink-0 rounded-full bg-danger'
                  : 'size-1.5 shrink-0 rounded-full bg-accent'
            }
          />
          <div className="min-w-0">
            <p className="text-[13px] font-medium leading-tight text-fg">{item.title}</p>
            {item.description && (
              <p className="mt-0.5 text-[11.5px] leading-tight text-faint">{item.description}</p>
            )}
          </div>
        </div>
      ))}
    </div>,
    document.body,
  );
}
