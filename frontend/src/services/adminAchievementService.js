import { api } from "./api.js";

export const adminAchievementService = {
  list: (filters) =>
    api(`admin/achievements?${new URLSearchParams(filters)}`, undefined, "GET"),
  detail: (id) =>
    api(`admin/achievements/${encodeURIComponent(id)}`, undefined, "GET"),
};
