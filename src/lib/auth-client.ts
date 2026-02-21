import { useState, useEffect, useCallback } from "react";

const BASE = import.meta.env.VITE_BACKEND_URL || "";

interface User {
  id: string;
  name: string;
  email: string;
  image?: string;
}

interface Session {
  user: User;
  session: { id: string; expiresAt: string };
}

export function useAuthState() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSession = useCallback(async () => {
    try {
      const res = await fetch(`${BASE}/api/auth/get-session`, {
        credentials: "include",
      });
      if (res.ok) {
        const data = (await res.json()) as Session;
        setUser(data?.user || null);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSession();
  }, [fetchSession]);

  return { user, isLoading, refetch: fetchSession };
}

export async function sendOtp(email: string) {
  const res = await fetch(`${BASE}/api/auth/email-otp/send-verification-otp`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, type: "sign-in" }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err?.message || "Failed to send OTP");
  }
  return res.json();
}

export async function verifyOtp(email: string, otp: string) {
  const res = await fetch(`${BASE}/api/auth/sign-in/email-otp`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, otp }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err?.message || "Invalid verification code");
  }
  return res.json();
}

export async function signOut() {
  await fetch(`${BASE}/api/auth/sign-out`, {
    method: "POST",
    credentials: "include",
  });
}
