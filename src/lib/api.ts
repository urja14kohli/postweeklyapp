const BASE = import.meta.env.VITE_BACKEND_URL || "";

type ApiResponse<T> = { data: T };
type ApiError = { error: { message: string; code: string } };

class ApiClient {
  private async request<T>(
    path: string,
    options: RequestInit = {}
  ): Promise<T> {
    const res = await fetch(`${BASE}${path}`, {
      ...options,
      credentials: "include",
      headers: {
        ...(options.body instanceof FormData
          ? {}
          : { "Content-Type": "application/json" }),
        ...options.headers,
      },
    });

    const json = await res.json();

    if (!res.ok) {
      const err = json as ApiError;
      throw new Error(err.error?.message || "Request failed");
    }

    return (json as ApiResponse<T>).data;
  }

  get<T>(path: string) {
    return this.request<T>(path);
  }

  post<T>(path: string, body?: unknown) {
    return this.request<T>(path, {
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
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
