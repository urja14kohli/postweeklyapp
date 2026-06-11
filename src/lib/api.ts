const BASE = import.meta.env.VITE_BACKEND_URL || "";

type ApiResponse<T> = { data: T };
type ApiError = { error: { message: string; code: string } };

type RequestOptions = RequestInit & { timeoutMs?: number };

class ApiClient {
  private async request<T>(
    path: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const { timeoutMs, ...fetchOptions } = options;
    const controller = timeoutMs ? new AbortController() : undefined;
    const timeoutId =
      controller &&
      setTimeout(() => controller.abort(), timeoutMs);

    try {
    const res = await fetch(`${BASE}${path}`, {
      ...fetchOptions,
      signal: controller?.signal,
      credentials: "include",
      headers: {
        ...(fetchOptions.body instanceof FormData
          ? {}
          : { "Content-Type": "application/json" }),
        ...fetchOptions.headers,
      },
    });

    const json = await res.json();

    if (!res.ok) {
      const err = json as ApiError;
      throw new Error(err.error?.message || "Request failed");
    }

    return (json as ApiResponse<T>).data;
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        throw new Error("Request timed out. Image generation can take a few minutes — try again.");
      }
      throw err;
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  get<T>(path: string) {
    return this.request<T>(path);
  }

  post<T>(path: string, body?: unknown, options?: { timeoutMs?: number }) {
    return this.request<T>(path, {
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
      ...options,
    });
  }

  patch<T>(path: string, body?: unknown) {
    return this.request<T>(path, {
      method: "PATCH",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  delete<T>(path: string) {
    return this.request<T>(path, { method: "DELETE" });
  }

  async upload<T>(path: string, formData: FormData): Promise<T> {
    const res = await fetch(`${BASE}${path}`, {
      method: "POST",
      credentials: "include",
      body: formData,
    });

    const json = await res.json();
    if (!res.ok) {
      const err = json as ApiError;
      throw new Error(err.error?.message || "Upload failed");
    }
    return (json as ApiResponse<T>).data;
  }
}

export const api = new ApiClient();
