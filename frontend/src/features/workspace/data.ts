import { queryOptions } from "@tanstack/react-query";
import { api, ApiError } from "../../lib/api";

export type Role = "OWNER" | "MANAGER" | "RECEPTIONIST" | "TECHNICIAN";
export type Business = {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  createdAt: string;
  myRole: Role;
};
export type Customer = {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  address: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};
export type Member = {
  id: string;
  role: Role;
  createdAt: string;
  user: { id: string; name: string; email: string };
};

type CustomersResult = {
  items: Customer[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};
type MembersResult = {
  items: Member[];
  page: number;
  limit: number;
  total: number;
};

export const roleLabel = (role: string) =>
  role.charAt(0).toUpperCase() + role.slice(1).toLowerCase();
export const formatDate = (value: string) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    new Date(value),
  );
export const errorMessage = (error: unknown) =>
  error instanceof ApiError
    ? error.message
    : "Something went wrong. Please try again.";
export const canWriteCustomers = (role: string) =>
  ["OWNER", "MANAGER", "RECEPTIONIST"].includes(role);
export const canManageCustomers = (role: string) =>
  ["OWNER", "MANAGER"].includes(role);
export const canReadTeam = (role: string) =>
  ["OWNER", "MANAGER"].includes(role);

export const customerKey = (businessId: string) =>
  ["workspace", businessId, "customers"] as const;
export const teamKey = (businessId: string) =>
  ["workspace", businessId, "team"] as const;

export function customerList(
  businessId: string,
  page = 1,
  search = "",
  sortBy: "createdAt" | "fullName" = "createdAt",
  order: "asc" | "desc" = "desc",
  limit = 12,
) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sortBy,
    order,
  });
  if (search) params.set("search", search);
  return queryOptions({
    queryKey: [...customerKey(businessId), "list", params.toString()],
    queryFn: ({ signal }) =>
      api<CustomersResult>(`/api/v1/customers?${params}`, { signal }),
  });
}

export function customerDetail(businessId: string, id: string) {
  return queryOptions({
    queryKey: [...customerKey(businessId), "detail", id],
    queryFn: ({ signal }) =>
      api<Customer>(`/api/v1/customers/${encodeURIComponent(id)}`, { signal }),
  });
}

export function teamList(businessId: string, page = 1, limit = 12) {
  return queryOptions({
    queryKey: [...teamKey(businessId), page, limit],
    queryFn: ({ signal }) =>
      api<MembersResult>(`/api/v1/members?page=${page}&limit=${limit}`, {
        signal,
      }),
  });
}

export function currentBusiness(businessId: string) {
  return queryOptions({
    queryKey: ["workspace", businessId, "settings"],
    queryFn: ({ signal }) =>
      api<Business>("/api/v1/businesses/current", { signal }),
  });
}
