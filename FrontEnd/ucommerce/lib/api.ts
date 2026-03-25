import type {
  AddProductRequest,
  ApiMessageResponse,
  CatalogProduct,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
} from "@/types";

const API_BASE_URL = "http://localhost:8080";

class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const message =
      typeof payload === "string"
        ? payload
        : (payload as { message?: string }).message ?? "Terjadi kesalahan pada server.";
    throw new ApiError(message, response.status);
  }

  return payload as T;
}

export async function getCatalog(signal?: AbortSignal): Promise<CatalogProduct[]> {
  const response = await fetch(`${API_BASE_URL}/catalog`, {
    method: "GET",
    signal,
    cache: "no-store",
  });

  return parseResponse<CatalogProduct[]>(response);
}

export async function registerUser(body: RegisterRequest): Promise<RegisterResponse> {
  const response = await fetch(`${API_BASE_URL}/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  return parseResponse<RegisterResponse>(response);
}

export async function loginUser(body: LoginRequest): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE_URL}/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  return parseResponse<LoginResponse>(response);
}

export async function addProduct(
  body: AddProductRequest,
  token: string,
): Promise<ApiMessageResponse> {
  const response = await fetch(`${API_BASE_URL}/add_product`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  return parseResponse<ApiMessageResponse>(response);
}

export { ApiError };
