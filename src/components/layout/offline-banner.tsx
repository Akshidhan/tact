"use client";

import { useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";

function subscribe(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getSnapshot() {
  return navigator.onLine;
}

function getServerSnapshot() {
  return true;
}

export function OfflineBanner() {
  const isOnline = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="border-b border-forge/30 bg-forge/15 px-4 py-2 text-center text-xs font-medium text-forge"
    >
      <span className="inline-flex items-center gap-1.5">
        <WifiOff className="size-3.5 shrink-0" aria-hidden="true" />
        Offline mode — changes will sync once you reconnect.
      </span>
    </div>
  );
}
