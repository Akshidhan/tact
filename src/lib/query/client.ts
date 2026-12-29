import { QueryClient } from "@tanstack/react-query";

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        gcTime: 1000 * 60 * 30,
        retry: 1,
        networkMode: "offlineFirst",
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: 0,
        networkMode: "offlineFirst",
      },
    },
  });
}
