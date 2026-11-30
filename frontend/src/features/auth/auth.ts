import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
export type Me = {
  user: { id: string; name: string; email: string };
  business: { id: string; name: string; role: string } | null;
};
export const meKey = ["me"] as const;
export const getMe = () => api<Me>("/api/v1/auth/me");
export function useMe() {
  return useQuery({ queryKey: meKey, queryFn: getMe, retry: false });
}
