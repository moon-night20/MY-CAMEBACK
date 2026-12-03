import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";

export type AccountProfile = {
  id: string;
  username: string;
  email: string;
  full_name: string;
  about_me: string;
  avatar_data: string | null;
};

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

export const supabase: SupabaseClient | null = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
    auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true },
  })
  : null;

function isAccountProfile(value: unknown): value is AccountProfile {
  if (typeof value !== "object" || value === null) return false;
  const profile = value as Record<string, unknown>;
  return typeof profile.id === "string"
    && typeof profile.username === "string"
    && typeof profile.email === "string"
    && typeof profile.full_name === "string"
    && typeof profile.about_me === "string"
    && (profile.avatar_data === null || typeof profile.avatar_data === "string");
}

export async function fetchMemberProfile(userId: string): Promise<AccountProfile> {
  if (!supabase) throw new Error("Account sign-in is not configured.");
  const { data, error } = await supabase
    .from("member_profiles")
    .select("id, username, email, full_name, about_me, avatar_data")
    .eq("id", userId)
    .single();
  if (error) throw new Error("Your account profile could not be loaded. Please try again.");
  const profile: unknown = data;
  if (!isAccountProfile(profile)) throw new Error("Your account profile has an invalid format.");
  return profile;
}

export async function updateMemberProfile(userId: string, profile: Pick<AccountProfile, "full_name" | "about_me" | "avatar_data">) {
  if (!supabase) throw new Error("Account sign-in is not configured.");
  const { error } = await supabase
    .from("member_profiles")
    .update(profile)
    .eq("id", userId);
  if (error) throw new Error("Your profile could not be saved to your account. Please try again.");
}

export async function loginWithUsername(username: string, password: string): Promise<Session> {
  if (!supabase) throw new Error("Account sign-in is not configured.");
  const response = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error("The sign-in service returned an invalid response.");
  }
  const errorMessage = typeof result === "object" && result !== null && "error" in result && typeof result.error === "string"
    ? result.error
    : "Unable to sign in. Please try again.";
  if (!response.ok || typeof result !== "object" || result === null || !("session" in result)) {
    throw new Error(errorMessage);
  }
  const session = result.session;
  if (typeof session !== "object" || session === null || !("access_token" in session) || !("refresh_token" in session)
    || typeof session.access_token !== "string" || typeof session.refresh_token !== "string") {
    throw new Error("The sign-in service returned an invalid session.");
  }
  const { data, error } = await supabase.auth.setSession({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
  });
  if (error || !data.session) throw new Error("Unable to start your account session. Please try again.");
  return data.session;
}

export async function registerWithEmail(input: {
  email: string;
  password: string;
  username: string;
  fullName: string;
  aboutMe: string;
  avatarData: string | null;
}) {
  if (!supabase) throw new Error("Account registration is not configured.");
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: {
        username: input.username.toLowerCase(),
        full_name: input.fullName,
        about_me: input.aboutMe,
        avatar_data: input.avatarData,
      },
    },
  });
  if (error) {
    if (/already registered|already exists/i.test(error.message)) {
      throw new Error("That email may already have an account. Try signing in or use a different email.");
    }
    if (/database error|trigger|profile details are invalid/i.test(error.message)) {
      throw new Error("That username may already be taken, or the profile details were not accepted. Check them and try again.");
    }
    throw new Error("Account registration could not be completed. Check your details and try again.");
  }
  return { needsEmailConfirmation: !data.session, session: data.session };
}
