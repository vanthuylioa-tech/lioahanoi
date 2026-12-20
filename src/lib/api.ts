export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fieldErrors: Record<string, string>,
    readonly payload: Record<string, unknown>,
  ) {
    super(message);
  }
}

export async function postJson<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError("Mất kết nối mạng. Vui lòng thử lại.", 0, {}, {});
  }
  const json = await response.json().catch(() => null);
  if (!response.ok || !json?.ok) {
    throw new ApiError(
      json?.error ?? "Có lỗi xảy ra. Vui lòng thử lại.",
      response.status,
      json?.fieldErrors ?? {},
      json ?? {},
    );
  }
  return json.data as T;
}
