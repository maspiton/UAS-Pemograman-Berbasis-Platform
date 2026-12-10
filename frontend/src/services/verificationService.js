import { api } from "./api.js";

export const verificationService = {
  list: (filters) =>
    api(`admin/verification?${new URLSearchParams(filters)}`, undefined, "GET"),
  detail: (id) =>
    api(`admin/verification/${encodeURIComponent(id)}`, undefined, "GET"),
  decide: (id, decision) =>
    api(`admin/verification/${encodeURIComponent(id)}`, decision, "PATCH"),
};
