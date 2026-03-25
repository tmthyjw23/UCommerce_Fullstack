"use client";

import { useSyncExternalStore } from "react";

import type { AuthState, AuthUser } from "@/types";

const AUTH_STORAGE_KEY = "ucommerce-auth";
const AUTH_EVENT = "ucommerce-auth-change";
const EMPTY_AUTH_STATE: AuthState = { token: null, user: null };

let cachedRawAuth: string | null = null;
let cachedAuthState: AuthState = EMPTY_AUTH_STATE;

function readStoredAuth(): AuthState {
  if (typeof window === "undefined") {
    return EMPTY_AUTH_STATE;
  }

  const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
  if (!raw) {
    cachedRawAuth = null;
    cachedAuthState = EMPTY_AUTH_STATE;
    return cachedAuthState;
  }

  if (raw === cachedRawAuth) {
    return cachedAuthState;
  }

  try {
    cachedRawAuth = raw;
    cachedAuthState = JSON.parse(raw) as AuthState;
    return cachedAuthState;
  } catch {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    cachedRawAuth = null;
    cachedAuthState = EMPTY_AUTH_STATE;
    return cachedAuthState;
  }
}

function emitAuthChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_EVENT));
  }
}

function subscribe(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const handler = () => onStoreChange();

  window.addEventListener("storage", handler);
  window.addEventListener(AUTH_EVENT, handler);

  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(AUTH_EVENT, handler);
  };
}

export function useAuth() {
  const auth = useSyncExternalStore(
    subscribe,
    readStoredAuth,
    () => EMPTY_AUTH_STATE,
  );

  const persistAuth = (nextAuth: AuthState) => {
    if (typeof window !== "undefined") {
      const serialized = JSON.stringify(nextAuth);
      cachedRawAuth = serialized;
      cachedAuthState = nextAuth;
      window.localStorage.setItem(AUTH_STORAGE_KEY, serialized);
      emitAuthChange();
    }
  };

  const login = (token: string, user: AuthUser) => {
    persistAuth({ token, user });
  };

  const logout = () => {
    if (typeof window !== "undefined") {
      cachedRawAuth = null;
      cachedAuthState = EMPTY_AUTH_STATE;
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
      emitAuthChange();
    }
  };

  const updateOwnerId = (ownerId: number) => {
    if (!auth.user) {
      return;
    }

    persistAuth({
      token: auth.token,
      user: {
        ...auth.user,
        ownerId,
      },
    });
  };

  return {
    isReady: true,
    isAuthenticated: Boolean(auth.token && auth.user),
    token: auth.token,
    user: auth.user,
    login,
    logout,
    updateOwnerId,
  };
}
