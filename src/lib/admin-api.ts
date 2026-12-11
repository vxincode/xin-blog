/**
 * 后台统一的接口封装。
 *
 * 所有接口都返回 { code, message, data }：
 * code === 0 表示成功，否则 message 是中文错误提示、data 为 null。
 * 这里把失败统一转成 AdminApiError，调用方直接读 error.message 展示即可。
 */

export interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T | null;
}

export class AdminApiError extends Error {
  readonly status: number;

  constructor(message: string, status = 500) {
    super(message);
    this.name = "AdminApiError";
    this.status = status;
  }
}

/** 把任意异常转成可以直接展示的中文文案 */
export function errorMessage(error: unknown, fallback = "操作失败，请稍后再试"): string {
  if (error instanceof AdminApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { credentials: "same-origin", ...init });
  } catch {
    throw new AdminApiError("网络请求失败，请检查网络连接", 0);
  }

  let payload: ApiEnvelope<T> | null = null;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    payload = null;
  }

  if (!response.ok || !payload || payload.code !== 0) {
    throw new AdminApiError(
      payload?.message || `请求失败（${response.status}）`,
      response.status,
    );
  }

  return payload.data as T;
}

function jsonBody(method: string, body?: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  };
}

export const adminApi = {
  get: <T,>(url: string) => request<T>(url),
  post: <T,>(url: string, body?: unknown) => request<T>(url, jsonBody("POST", body)),
  put: <T,>(url: string, body?: unknown) => request<T>(url, jsonBody("PUT", body)),
  patch: <T,>(url: string, body?: unknown) => request<T>(url, jsonBody("PATCH", body)),
  delete: <T,>(url: string) => request<T>(url, { method: "DELETE" }),
  /** 上传图片：multipart/form-data，字段名 file */
  upload: <T,>(file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<T>("/api/v1/admin/upload", { method: "POST", body: form });
  },
};
