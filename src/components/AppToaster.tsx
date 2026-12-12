import { useCallback, useSyncExternalStore } from "react";
import Toast from "./arc/toast/toast";
import { toastStore } from "../lib/toast";

export function AppToaster() {
  const notification = useSyncExternalStore(toastStore.subscribe, toastStore.getSnapshot);
  const id = notification?.id;
  const onOpenChange = useCallback(
    (open: boolean) => {
      if (!open && id !== undefined) {
        toastStore.dismiss(id);
      }
    },
    [id],
  );

  if (!notification) {
    return null;
  }
  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[1000] flex justify-center sm:left-auto sm:right-6 sm:bottom-6 sm:w-[26rem]">
      <Toast
        key={notification.id}
        title={notification.title}
        description={notification.description}
        variant={notification.variant}
        open={notification.open}
        onOpenChange={onOpenChange}
        duration={notification.variant === "success" ? 6500 : 8000}
      />
    </div>
  );
}
