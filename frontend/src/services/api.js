import { readLanguage, translate } from "../utils/i18n.js";

export async function api(path, body, method = "POST") {
  // Negotiate the response language with the backend. Only "id" and "en" are
  // supported, and Indonesian stays the default when storage is unavailable.
  const language = readLanguage();
  const response = await fetch(`/api/${path}`, {
    method,
    credentials: "include",
    headers: {
      "Accept-Language": language,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response
    .json()
    .catch(() => ({
      message: translate(language, "Server tidak dapat dihubungi. Coba lagi nanti."),
    }));
  if (!response.ok) {
    const message =
      data.message ||
      data.error ||
      data.detail ||
      translate(language, "Permintaan gagal. Silakan coba lagi.");
    throw Object.assign(new Error(message), { status: response.status, fields: data.fields });
  }
  return data;
}
