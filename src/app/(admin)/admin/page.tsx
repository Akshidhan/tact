import type { Metadata } from "next";
import { Card, CardDescription, CardHeader } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Admin",
};

export default function AdminHomePage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Admin Operations</h1>
      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold">
            Isolated Admin Shell (Phase 7)
          </h2>
          <CardDescription>
            Protected by Next.js proxy and server-side requireAdmin() against
            private.admin_users. Excluded from PWA service worker caching.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
