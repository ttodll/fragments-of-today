import { request } from "./client";
import type {
  AuthResponse,
  AuthUser,
  ChangePasswordRequest,
  DeleteAccountRequest,
  FindAccountRequest,
  FindAccountResponse,
  LoginRequest,
  RegisterRequest,
} from "../types/auth";

export async function login(payload: LoginRequest): Promise<AuthResponse> {
  return request<AuthResponse>("/auth/login", {
    method: "POST",
    body: payload,
  });
}

export async function register(payload: RegisterRequest): Promise<AuthUser> {
  return request<AuthUser>("/auth/register", {
    method: "POST",
    body: payload,
  });
}

export async function getMe(): Promise<AuthUser> {
  return request<AuthUser>("/auth/me", {
    method: "GET",
    auth: true,
  });
}

export async function findAccount(
  payload: FindAccountRequest
): Promise<FindAccountResponse> {
  return request<FindAccountResponse>("/auth/find-account", {
    method: "POST",
    body: payload,
  });
}

export async function changePassword(
  payload: ChangePasswordRequest
): Promise<{ message: string }> {
  return request<{ message: string }>("/auth/password", {
    method: "PATCH",
    auth: true,
    body: payload,
  });
}

export async function deleteAccount(
  payload: DeleteAccountRequest
): Promise<{ message: string }> {
  return request<{ message: string }>("/auth/me", {
    method: "DELETE",
    auth: true,
    body: payload,
  });
}
