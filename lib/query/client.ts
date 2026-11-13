import { QueryClient, isServer } from "@tanstack/react-query";

function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000, // 1 minute: data is fresh and won't trigger instant refetches
        gcTime: 5 * 60 * 1000, // 5 minutes: inactive cache retention
        retry: (failureCount, error) => {
          // Do not retry on 4xx client/validation errors
          if (error instanceof Error && (error.message.includes("400") || error.message.includes("404"))) {
            return false;
          }
          return failureCount < 2;
        },
        refetchOnWindowFocus: true,
      },
      mutations: {
        retry: 0,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined = undefined;

export function getQueryClient(): QueryClient {
  if (isServer) {
    // Server: always create a fresh QueryClient for each request
    return makeQueryClient();
  } else {
    // Browser: reuse client across renders
    if (!browserQueryClient) {
      browserQueryClient = makeQueryClient();
    }
    return browserQueryClient;
  }
}
