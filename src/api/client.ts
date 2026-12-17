import axios, { AxiosError, isAxiosError, type InternalAxiosRequestConfig } from "axios";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import type { ListMeta, SessionTokens } from "@/types";

/**
 * The API base URL. On a phone, "localhost" is the phone itself, so in development set
 * EXPO_PUBLIC_API_URL to your computer's LAN address. The Android emulator reaches the computer
 * at 10.0.2.2.
 */
function resolveApiUrl() {
  const configured = process.env.EXPO_PUBLIC_API_URL || "http://localhost:4000/api/v1";
  if (Platform.OS === "android" && configured.includes("localhost")) return configured.replace("localhost", "10.0.2.2");
  return configured;
}

export const API_URL = resolveApiUrl();
export const WEB_URL = (process.env.EXPO_PUBLIC_WEB_URL || "https://theclutter.ng").replace(/\/+$/, "");

const KEYS = { access: "tc_access", refresh: "tc_refresh", expires: "tc_session_expires" } as const;

/* ---------- Token storage (SecureStore on phones, localStorage on Expo web) ---------- */

const store = {
  get: (key: string) => (Platform.OS === "web" ? Promise.resolve(globalThis.localStorage?.getItem(key) ?? null) : SecureStore.getItemAsync(key)),
  set: (key: string, value: string) =>
    Platform.OS === "web" ? Promise.resolve(globalThis.localStorage?.setItem(key, value)) : SecureStore.setItemAsync(key, value),
  remove: (key: string) => (Platform.OS === "web" ? Promise.resolve(globalThis.localStorage?.removeItem(key)) : SecureStore.deleteItemAsync(key)),
};

export async function saveTokens(tokens: SessionTokens) {
  await store.set(KEYS.access, tokens.accessToken);
  await store.set(KEYS.refresh, tokens.refreshToken);
  await store.set(KEYS.expires, tokens.sessionExpiresAt);
}

export async function clearTokens() {
  await Promise.all([store.remove(KEYS.access), store.remove(KEYS.refresh), store.remove(KEYS.expires)]);
}

export async function hasSession() {
  const [refresh, expires] = await Promise.all([store.get(KEYS.refresh), store.get(KEYS.expires)]);
  return Boolean(refresh) && (!expires || new Date(expires).getTime() > Date.now());
}

/* ---------- Errors ---------- */

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: any,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** A friendly message for any error thrown by an API call. */
export function errorMessage(error: unknown, fallback = "Something went wrong. Please try again.") {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export const isApiError = (error: unknown, code?: string): error is ApiError => error instanceof ApiError && (!code || error.code === code);

/* ---------- Client ---------- */

let onSessionEnded: (() => void) | null = null;
/** Called when the session can't be refreshed, so the app can show the signed-out state. */
export function setSessionEndedHandler(handler: () => void) {
  onSessionEnded = handler;
}

// eslint-disable-next-line import/no-named-as-default-member -- axios.create is the documented API
export const http = axios.create({ baseURL: API_URL, timeout: 20_000, headers: { "X-Client": "mobile" } });

http.interceptors.request.use(async (config) => {
  const token = await store.get(KEYS.access);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/**
 * The server rotates the refresh token on every refresh and revokes the session if an old one is
 * reused, so concurrent 401s share one refresh and the new refresh token is always stored.
 */
let refreshInFlight: Promise<string> | null = null;

async function refreshAccessToken() {
  const refreshToken = await store.get(KEYS.refresh);
  if (!refreshToken) throw new ApiError(401, "SESSION_EXPIRED", "Please sign in again.");
  const response = await axios.post(`${API_URL}/auth/refresh`, { refreshToken }, { timeout: 20_000, headers: { "X-Client": "mobile" } });
  const tokens = response.data.data as SessionTokens;
  await saveTokens(tokens);
  return tokens.accessToken;
}

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const body = error.response?.data as { error?: { code?: string; message?: string; details?: unknown } } | undefined;
    const code = body?.error?.code;
    const isAuthCall = original?.url?.startsWith("/auth/");
    if (error.response?.status === 401 && original && !original._retry && !isAuthCall && code !== "UNAUTHENTICATED") {
      original._retry = true;
      try {
        refreshInFlight ??= refreshAccessToken().finally(() => {
          refreshInFlight = null;
        });
        const accessToken = await refreshInFlight;
        original.headers.Authorization = `Bearer ${accessToken}`;
        return http(original);
      } catch (refreshError) {
        // No connection is not a rejected session: keep the person signed in.
        if (isAxiosError(refreshError) && !refreshError.response) return Promise.reject(toApiError(refreshError));
        await clearTokens();
        onSessionEnded?.();
      }
    }
    if (code === "ACCOUNT_BANNED") {
      await clearTokens();
      onSessionEnded?.();
    }
    return Promise.reject(toApiError(error));
  },
);

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (isAxiosError(error)) {
    const body = error.response?.data as { error?: { code?: string; message?: string; details?: unknown } } | undefined;
    if (body?.error) return new ApiError(error.response!.status, body.error.code ?? "ERROR", body.error.message ?? "Something went wrong.", body.error.details);
    if (!error.response) return new ApiError(0, "NETWORK", "No internet connection. Check your data or Wi-Fi and try again.");
    return new ApiError(error.response.status, "ERROR", "Something went wrong on our side. Please try again.");
  }
  return new ApiError(0, "UNKNOWN", error instanceof Error ? error.message : "Something went wrong.");
}

/* ---------- Helpers returning the envelope's data ---------- */

type Params = Record<string, string | number | boolean | undefined | null>;
const clean = (params?: Params) => Object.fromEntries(Object.entries(params ?? {}).filter(([, value]) => value !== undefined && value !== null && value !== ""));

export async function get<T>(path: string, params?: Params) {
  const response = await http.get(path, { params: clean(params) });
  return response.data.data as T;
}

export async function getPage<T>(path: string, params?: Params) {
  const response = await http.get(path, { params: clean(params) });
  return { items: response.data.data as T[], meta: response.data.meta as ListMeta };
}

export async function post<T>(path: string, body?: unknown) {
  const response = await http.post(path, body ?? {});
  return response.data.data as T;
}

export async function patch<T>(path: string, body?: unknown) {
  const response = await http.patch(path, body ?? {});
  return response.data.data as T;
}

export async function put<T>(path: string, body?: unknown) {
  const response = await http.put(path, body ?? {});
  return response.data.data as T;
}

export async function del<T>(path: string, body?: unknown) {
  const response = await http.delete(path, { data: body });
  return response.data.data as T;
}

/** Uploads a local photo (file:// URI from the picker) as multipart field `photo`. */
export async function uploadPhoto<T>(path: string, uri: string, mimeType = "image/jpeg") {
  const form = new FormData();
  if (Platform.OS === "web") {
    const blob = await (await fetch(uri)).blob();
    form.append("photo", blob, "photo.jpg");
  } else {
    form.append("photo", { uri, name: "photo.jpg", type: mimeType } as unknown as Blob);
  }
  const response = await http.post(path, form, { headers: { "Content-Type": "multipart/form-data" }, timeout: 60_000 });
  return response.data.data as T;
}
