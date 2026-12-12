export type ToastVariant = "success" | "error" | "warning" | "info";

type Notification = {
  id: number;
  title: string;
  description?: string;
  variant: ToastVariant;
  open: boolean;
};

let nextId = 0;
let current: Notification | null = null;
const listeners = new Set<() => void>();

function publish(notification: Notification) {
  current = notification;
  listeners.forEach((listener) => listener());
}

export const toastStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getSnapshot: () => current,
  dismiss(id: number) {
    if (current?.id === id && current.open) {
      publish({ ...current, open: false });
    }
  },
};

function notify(variant: ToastVariant, title: string, description?: string) {
  publish({ id: ++nextId, title, description, variant, open: true });
}

export const toast = {
  success: (title: string, description?: string) => notify("success", title, description),
  error: (title: string, description?: string) => notify("error", title, description),
  warning: (title: string, description?: string) => notify("warning", title, description),
  info: (title: string, description?: string) => notify("info", title, description),
};
