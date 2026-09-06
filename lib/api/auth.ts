import { apiFetch } from "./client";
import type { User } from "@/types";

export const authApi = {
  register: (body: { name: string; email: string; password: string }) =>
    apiFetch<void>("/auth/register", { method: "POST", body }),
  login: (body: { email: string; password: string }) =>
    apiFetch<void>("/auth/login", { method: "POST", body }),
  logout: () => apiFetch<void>("/auth/logout", { method: "POST" }),
  refresh: () => apiFetch<void>("/auth/refresh", { method: "POST" }),
  me: () => apiFetch<User>("/me"),
};
