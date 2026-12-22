"""TraceMind React Query hooks for API integration."""

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { traceMindApi } from "@/services/api";

export const traceKeys = {
  all: ["traces"] as const,
  list: (filters?: Record<string, string | number>) => [...traceKeys.all, "list", filters] as const,
  detail: (traceId: string) => [...traceKeys.all, "detail", traceId] as const,
  graph: (traceId: string) => [...traceKeys.all, "graph", traceId] as const,
  findings: (traceId: string) => [...traceKeys.all, "findings", traceId] as const,
  findingEvidence: (traceId: string, findingId: string) => [...traceKeys.all, "finding-evidence", traceId, findingId] as const,
};

export const analyticsKeys = {
  all: ["analytics"] as const,
  overview: (params?: Record<string, string>) => [...analyticsKeys.all, "overview", params] as const,
  percentiles: (params?: Record<string, string>) => [...analyticsKeys.all, "percentiles", params] as const,
};

export function useTraces(params?: { limit?: number; offset?: number; service_name?: string; status?: string }) {
  return useQuery({
    queryKey: traceKeys.list(params),
    queryFn: () => traceMindApi.listTraces(params),
    staleTime: 30_000,
  });
}

export function useTraceDetail(traceId: string | undefined) {
  return useQuery({
    queryKey: traceKeys.detail(traceId ?? ""),
    queryFn: () => traceMindApi.getTraceDetail(traceId!),
    enabled: !!traceId,
  });
}

export function useTraceGraph(traceId: string | undefined) {
  return useQuery({
    queryKey: traceKeys.graph(traceId ?? ""),
    queryFn: () => traceMindApi.getTraceGraph(traceId!),
    enabled: !!traceId,
  });
}

export function useFindings(traceId: string | undefined) {
  return useQuery({
    queryKey: traceKeys.findings(traceId ?? ""),
    queryFn: () => traceMindApi.getFindings(traceId!),
    enabled: !!traceId,
  });
}

export function useFindingEvidence(traceId: string | undefined, findingId: string | undefined) {
  return useQuery({
    queryKey: traceKeys.findingEvidence(traceId ?? "", findingId ?? ""),
    queryFn: () => traceMindApi.getFindingEvidence(traceId!, findingId!),
    enabled: !!traceId && !!findingId,
  });
}

export function useAnalyticsOverview(params?: { start_after?: string; start_before?: string }) {
  return useQuery({
    queryKey: analyticsKeys.overview(params),
    queryFn: () => traceMindApi.getAnalyticsOverview(params),
    staleTime: 60_000,
  });
}

export function usePercentiles(params?: { start_after?: string; start_before?: string }) {
  return useQuery({
    queryKey: analyticsKeys.percentiles(params),
    queryFn: () => traceMindApi.getPercentiles(params),
    staleTime: 60_000,
  });
}

export function useIngestTrace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: any) => traceMindApi.ingestTrace(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: traceKeys.all });
      queryClient.invalidateQueries({ queryKey: analyticsKeys.all });
    },
  });
}

export function useCompareTraces() {
  return useMutation({
    mutationFn: ({ groupA, groupB, labelA, labelB }: { groupA: string[]; groupB: string[]; labelA?: string; labelB?: string }) =>
      traceMindApi.compareTraces(groupA, groupB, labelA, labelB),
  });
}

export function useCompareReleases() {
  return useMutation({
    mutationFn: ({ releaseA, releaseB }: { releaseA: string; releaseB: string }) =>
      traceMindApi.compareReleases(releaseA, releaseB),
  });
}
