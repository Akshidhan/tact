export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 pt-safe pb-safe text-center">
      <h1 className="text-xl font-semibold tracking-tight">You are offline</h1>
      <p className="mt-2 max-w-xs text-sm text-muted-foreground">
        This page has not been cached yet. Reconnect to load it, or return to a
        previously opened screen.
      </p>
    </main>
  );
}
