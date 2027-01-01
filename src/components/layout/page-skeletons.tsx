import { Skeleton } from "@/components/ui/skeleton";

export function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading Today">
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-3.5 w-20" />
        <Skeleton className="h-8 w-44" />
      </div>
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-20" />
        </div>
        <div className="flex gap-2 overflow-hidden rounded-2xl border border-border/60 p-1.5">
          {Array.from({ length: 7 }, (_, idx) => (
            <Skeleton key={idx} className="h-[70px] w-[52px] shrink-0 rounded-xl" />
          ))}
        </div>
      </div>
      <Skeleton className="h-44 w-full rounded-xl" />
      <Skeleton className="h-44 w-full rounded-xl" />
    </div>
  );
}

export function RoutinesSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading Routines">
      <Skeleton className="h-8 w-32" />
      <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card/40 p-5">
        <Skeleton className="size-10 rounded-lg" />
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
      <Skeleton className="h-28 w-full rounded-xl" />
    </div>
  );
}

export function MachinesSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading Machines">
      <Skeleton className="h-8 w-44" />
      <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card/40 p-5">
        <Skeleton className="size-10 rounded-lg" />
        <Skeleton className="h-5 w-52" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
      </div>
    </div>
  );
}

export function ProgressSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading Progress">
      <Skeleton className="h-8 w-28" />
      <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card/40 p-5">
        <Skeleton className="size-10 rounded-lg" />
        <Skeleton className="h-5 w-56" />
        <Skeleton className="h-4 w-full" />
      </div>
      <Skeleton className="h-48 w-full rounded-xl" />
    </div>
  );
}

export function SettingsSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading Settings">
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-80 w-full rounded-xl" />
      <Skeleton className="h-36 w-full rounded-xl" />
    </div>
  );
}

export function RoutePageSkeleton({ pathname }: { pathname: string }) {
  if (pathname.startsWith("/routines")) return <RoutinesSkeleton />;
  if (pathname.startsWith("/machines")) return <MachinesSkeleton />;
  if (pathname.startsWith("/progress")) return <ProgressSkeleton />;
  if (pathname.startsWith("/settings")) return <SettingsSkeleton />;
  return <DashboardSkeleton />;
}
