import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { clearTokens, del, get, hasSession, post, saveTokens, setSessionEndedHandler } from "@/api/client";
import { keys } from "@/api/queries";
import { getPushToken } from "@/lib/push";
import type { Me, SignInResult } from "@/types";

type AuthState = {
  /** False until stored tokens have been checked on launch. */
  ready: boolean;
  user: Me | null;
  signedIn: boolean;
  signIn: (result: SignInResult) => Promise<void>;
  signOut: () => Promise<void>;
  /** Clears local state when the account was deleted on the server. */
  forget: () => Promise<void>;
  refreshUser: () => Promise<Me | null>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const [ready, setReady] = useState(false);
  const [hasTokens, setHasTokens] = useState(false);
  const pushToken = useRef<string | null>(null);

  const me = useQuery({
    queryKey: keys.me,
    queryFn: () => get<Me>("/me"),
    enabled: ready && hasTokens,
    staleTime: 60_000,
  });

  const resetLocal = useCallback(async () => {
    await clearTokens();
    setHasTokens(false);
    client.setQueryData(keys.me, null);
    // Drop anything personal; public lists refetch with the signed-out view.
    client.removeQueries({ queryKey: keys.myListingsAll });
    client.removeQueries({ queryKey: keys.saved });
    client.removeQueries({ queryKey: keys.notifications });
    client.invalidateQueries({ queryKey: keys.listingsAll });
  }, [client]);

  useEffect(() => {
    setSessionEndedHandler(() => void resetLocal());
    hasSession()
      .then(setHasTokens)
      .finally(() => setReady(true));
  }, [resetLocal]);

  // Register this device for push once signed in. Failures are silent: push is a bonus.
  useEffect(() => {
    if (!me.data) return;
    let cancelled = false;
    getPushToken().then((token) => {
      if (cancelled || !token || token === pushToken.current) return;
      pushToken.current = token;
      post("/me/push-token", { token }).catch(() => undefined);
    });
    return () => {
      cancelled = true;
    };
  }, [me.data]);

  const signIn = useCallback(
    async (result: SignInResult) => {
      await saveTokens(result);
      client.setQueryData(keys.me, result.user);
      setHasTokens(true);
      client.invalidateQueries({ queryKey: keys.listingsAll });
    },
    [client],
  );

  const signOut = useCallback(async () => {
    try {
      await post("/auth/logout", pushToken.current ? { pushToken: pushToken.current } : {});
    } catch {
      // Signing out locally still works when offline.
    }
    pushToken.current = null;
    await resetLocal();
  }, [resetLocal]);

  const refreshUser = useCallback(async () => {
    const result = await me.refetch();
    return result.data ?? null;
  }, [me]);

  const value = useMemo<AuthState>(
    () => ({
      ready: ready && (!hasTokens || !me.isLoading),
      user: hasTokens ? (me.data ?? null) : null,
      signedIn: hasTokens && Boolean(me.data),
      signIn,
      signOut,
      forget: resetLocal,
      refreshUser,
    }),
    [ready, hasTokens, me.data, me.isLoading, signIn, signOut, resetLocal, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}

export const deleteAccount = (input: { password?: string; confirm: "DELETE" }) => del("/me", input);
