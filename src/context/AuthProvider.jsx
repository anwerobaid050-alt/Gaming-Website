import { useCallback, useEffect, useMemo, useState } from "react";
import AuthContext from "./AuthContext.js";

const TOKEN_KEY = "gaming-hub-token";

function getTokenExpiration(token) {
  try {
    const payloadSegment = token.split(".")[1];
    if (!payloadSegment) return null;

    const base64Payload = payloadSegment
      .replace(/-/g, "+")
      .replace(/_/g, "/");
    const paddedPayload = base64Payload.padEnd(
      Math.ceil(base64Payload.length / 4) * 4,
      "="
    );
    const payload = JSON.parse(window.atob(paddedPayload));

    return typeof payload.exp === "number" ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

function getInitialToken() {
  const token = window.sessionStorage.getItem(TOKEN_KEY);
  if (!token) return null;

  const expiration = getTokenExpiration(token);
  if (!expiration || expiration <= Date.now()) {
    window.sessionStorage.removeItem(TOKEN_KEY);
    return null;
  }

  return token;
}

function AuthProvider({ children }) {
  const [token, setToken] = useState(getInitialToken);

  useEffect(() => {
    if (!token) return undefined;

    const expiration = getTokenExpiration(token);
    if (!expiration) return undefined;

    const timeout = window.setTimeout(() => {
      window.sessionStorage.removeItem(TOKEN_KEY);
      setToken(null);
    }, Math.max(0, expiration - Date.now()));

    return () => window.clearTimeout(timeout);
  }, [token]);

  const signIn = useCallback((nextToken) => {
    const expiration = getTokenExpiration(nextToken);
    if (!expiration || expiration <= Date.now()) {
      window.sessionStorage.removeItem(TOKEN_KEY);
      setToken(null);
      return false;
    }

    window.sessionStorage.setItem(TOKEN_KEY, nextToken);
    setToken(nextToken);
    return true;
  }, []);

  const signOut = useCallback(() => {
    window.sessionStorage.removeItem(TOKEN_KEY);
    setToken(null);
  }, []);

  const auth = useMemo(() => ({ token, signIn, signOut }), [token, signIn, signOut]);

  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
