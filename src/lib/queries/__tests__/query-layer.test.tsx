import fs from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { useQueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { QueryProvider } from "@/components/providers/query-provider";
import { cacheTags, queryKeys } from "@/lib/queries/keys";

function QueryClientProbe() {
  const client = useQueryClient();
  const networkMode = client.getDefaultOptions().queries?.networkMode;
  return <div data-testid="probe">{networkMode}</div>;
}

describe("TanStack Query setup & keys", () => {
  it("provides offlineFirst defaults via QueryProvider", () => {
    render(
      <QueryProvider>
        <QueryClientProbe />
      </QueryProvider>,
    );

    expect(screen.getByTestId("probe")).toHaveTextContent("offlineFirst");
  });

  it("produces deterministic keys regardless of exerciseId order", () => {
    expect(queryKeys.workouts.lastExerciseSets(["b", "a"])).toEqual(
      queryKeys.workouts.lastExerciseSets(["a", "b"]),
    );
    expect(cacheTags.userProgress("u1")).toBe("user:u1:progress");
  });
});

describe("Supabase SQL migrations security & coverage sanity", () => {
  const migrationsDir = path.resolve(process.cwd(), "supabase/migrations");
  const coreSql = fs.readFileSync(
    path.join(migrationsDir, "20261229000001_core_schema.sql"),
    "utf8",
  );
  const rlsSql = fs.readFileSync(
    path.join(migrationsDir, "20261229000002_rls_and_grants.sql"),
    "utf8",
  );
  const fnSql = fs.readFileSync(
    path.join(migrationsDir, "20261229000003_functions_and_triggers.sql"),
    "utf8",
  );
  const seedSql = fs.readFileSync(
    path.join(migrationsDir, "20261229000004_seed_global_catalogs.sql"),
    "utf8",
  );

  const publicTables = [
    "users",
    "subscriptions",
    "machine_templates",
    "user_machines",
    "routines",
    "exercises",
    "routine_exercises",
    "workout_sessions",
    "set_logs",
    "body_metrics",
    "notification_prefs",
    "user_progress",
    "daily_quotes",
  ] as const;

  it("defines all 13 SRS public tables and enables RLS + explicit grants on each", () => {
    for (const table of publicTables) {
      expect(coreSql).toContain(`create table if not exists public.${table}`);
      expect(rlsSql).toContain(
        `alter table public.${table} enable row level security;`,
      );
      expect(rlsSql).toContain(`on public.${table} to authenticated`);
      expect(rlsSql).toContain(`on public.${table} to service_role`);
    }
  });

  it("follows Supabase Postgres security best practices", () => {
    // No deprecated auth.role()
    expect(rlsSql).not.toContain("auth.role()");
    // Leaderboard view uses security_invoker = true
    expect(coreSql).toContain("with (security_invoker = true)");
    // user_progress only grants column-scoped leaderboard_opt update to authenticated
    expect(rlsSql).toContain(
      "grant select, update (leaderboard_opt) on public.user_progress to authenticated;",
    );
    // subscriptions is SELECT-only for authenticated
    expect(rlsSql).toContain(
      "grant select on public.subscriptions to authenticated;",
    );
    // All security definer functions pin search_path = ''
    expect(fnSql).toContain("set search_path = ''");
    // Global catalogs seed idempotently
    expect(seedSql).toContain("on conflict (slug) do nothing");
    expect(seedSql).toContain("on conflict (quote_text) do nothing");
  });
});
