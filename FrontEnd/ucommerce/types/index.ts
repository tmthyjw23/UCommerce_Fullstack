export interface CatalogProduct {
  id: number;
  title: string;
  price: number;
  owner_id: number;
  owner_name: string;
}

export interface RegisterRequest {
  username: string;
  password: string;
  name: string;
  email: string;
}

export interface RegisterResponse {
  code: number;
  message: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  code: number;
  message: string;
  token: string;
  user: string;
  role: string;
}

export interface AddProductRequest {
  owner_id: number;
  title: string;
  price: number;
}

export interface ApiMessageResponse {
  code: number;
  message: string;
}

export interface AuthUser {
  username: string;
  role: string;
  name: string;
  ownerId: number | null;
}

export interface AuthState {
  token: string | null;
  user: AuthUser | null;
}

export interface ToastItem {
  id: number;
  title: string;
  description: string;
  variant?: "success" | "error" | "info";
}
