export async function api(path, body, method = "POST") {
  const response = await fetch(`/api/${path}`, {
    method,
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : {},
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response
    .json()
    .catch(() => ({
      message: "Server tidak dapat dihubungi. Coba lagi nanti.",
    }));
  if (!response.ok) {
    const message = data.message || data.error || data.detail || "Permintaan gagal. Silakan coba lagi.";
    throw Object.assign(new Error(message), { fields: data.fields });
  }
  return data;
}
