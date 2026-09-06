import { apiFetch } from "./client";
import type { Stop } from "@/types";

export const stopsApi = {
  list: () => apiFetch<Stop[]>("/stops"),
};
