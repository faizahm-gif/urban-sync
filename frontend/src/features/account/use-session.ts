import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchSessionUser, login, logout } from "./api";

const sessionQueryKey = ["session"] as const;

/** The signed-in user, shared across the app through the query cache. */
export function useSession() {
  return useQuery({ queryKey: sessionQueryKey, queryFn: fetchSessionUser, retry: false, staleTime: 5 * 60_000 });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: login,
    onSuccess: (user) => queryClient.setQueryData(sessionQueryKey, user),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSuccess: () => queryClient.setQueryData(sessionQueryKey, null),
  });
}
