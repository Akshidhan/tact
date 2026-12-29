import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import {
  defaultShouldDehydrateQuery,
  type DehydratedState,
  type QueryKey,
} from "@tanstack/react-query";
import { makeQueryClient } from "@/lib/query/client";

type HydratedQuery = {
  queryKey: QueryKey;
  data: unknown;
};

type HydrationOptions = {
  tags: string[];
};

async function getHydrationUpdatedAt(tags: string[]) {
  "use cache";
  cacheTag(...tags);
  cacheLife("max");
  return Date.now();
}

/**
 * Next.js 16 Cache Components-safe dehydration helper.
 * Caches the hydration timestamp alongside the query's server cache tags
 * so prerendering never hits a current-time error.
 */
export async function dehydrateCachedQueries(
  queries: HydratedQuery[],
  options: HydrationOptions,
): Promise<DehydratedState> {
  const updatedAt = await getHydrationUpdatedAt(options.tags);
  const queryClient = makeQueryClient();

  for (const query of queries) {
    queryClient.setQueryData(query.queryKey, query.data, { updatedAt });
  }

  return {
    mutations: [],
    queries: queryClient
      .getQueryCache()
      .getAll()
      .filter((query) => defaultShouldDehydrateQuery(query))
      .map((query) => ({
        dehydratedAt: updatedAt,
        queryHash: query.queryHash,
        queryKey: query.queryKey,
        state: query.state,
        ...(query.meta ? { meta: query.meta } : {}),
      })),
  };
}
