import { useCallback } from "react";
import { router } from "expo-router";
import { useAuth } from "./session";
import { useMeta } from "@/api/queries";

/**
 * Browsing is open to everyone. Selling, saving, contacting and reporting need an account, and
 * selling/contacting also need a verified phone number (when the server requires it).
 * `require(...)` returns true when the person may go ahead, otherwise it routes them to the
 * right step and returns false.
 */
export function useGate() {
  const { user } = useAuth();
  const meta = useMeta();

  return useCallback(
    (need: "account" | "sell" | "contact", returnTo?: string) => {
      if (!user) {
        router.push({ pathname: "/welcome", params: returnTo ? { returnTo } : {} });
        return false;
      }
      const needsPhone = need === "sell" ? meta.data?.rules.requirePhoneToSell !== false : need === "contact" ? meta.data?.rules.requirePhoneToContact !== false : false;
      if (needsPhone && !user.phoneVerified) {
        router.push({ pathname: "/verify-phone", params: { reason: need, ...(returnTo ? { returnTo } : {}) } });
        return false;
      }
      return true;
    },
    [user, meta.data],
  );
}
