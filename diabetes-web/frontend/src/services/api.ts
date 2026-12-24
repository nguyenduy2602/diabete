export async function api<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch("/api" + path, {
    method: body === undefined ? "GET" : "POST",
    headers:
      body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(55000),
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok)
    throw new Error(
      typeof data?.detail === "string"
        ? data.detail
        : JSON.stringify(data?.detail ?? `HTTP ${response.status}`),
    );
  if (
    !response.headers.get("content-type")?.includes("application/json") ||
    data === null
  ) {
    throw new Error(
      "API không trả về JSON. Kiểm tra deployment có cả backend FastAPI và frontend, với Root Directory là diabetes-web và Application Preset là Services.",
    );
  }
  return data as T;
}
