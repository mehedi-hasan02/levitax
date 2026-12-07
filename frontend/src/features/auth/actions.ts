"use server";

import { redirect } from "next/navigation";

import { ApiError, apiFetch } from "@/lib/api";
import { clearSession, setSession } from "@/lib/session";

export type LoginState = {
  email: string;
  error?: string;
};

type TokenResponse = {
  access_token: string;
  token_type: string;
  expires_in: number;
};

export async function login(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { email, error: "Enter your email and password." };
  }

  try {
    const token = await apiFetch<TokenResponse>("/auth/login", {
      method: "POST",
      form: { username: email, password },
    });
    await setSession(token.access_token, token.expires_in);
  } catch (error) {
    if (error instanceof ApiError) {
      const message =
        error.status === 401 || error.status === 422
          ? "Wrong email or password."
          : error.code === "ACCOUNT_DISABLED"
            ? "This account is turned off. Ask an admin to turn it back on."
            : error.message;
      return { email, error: message };
    }
    throw error;
  }

  redirect("/");
}

export async function logout() {
  await clearSession();
  redirect("/login");
}
