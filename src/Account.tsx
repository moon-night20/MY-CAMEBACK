import { useEffect, useState, type FormEvent, type ReactNode } from "react";

export async function api<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(`/api${url}`, { method, credentials: "include", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let data: unknown = {};
  if (text) {
    try { data = JSON.parse(text); }
    catch { throw new Error("The server returned an invalid response."); }
  }
  if (!res.ok) {
    const error = typeof data === "object" && data !== null && "error" in data && typeof data.error === "string"
      ? data.error
      : "Something went wrong.";
    throw new Error(error);
  }
  return data as T;
}

export default function Account({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");
  const [checkingSession, setCheckingSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    api<{ username: string }>("/auth/me")
      .then((u) => setUser(u.username))
      .catch(() => {})
      .finally(() => setCheckingSession(false));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setSubmitting(true);
    setError("");
    try {
      await api<{ username: string }>(joining ? "/auth/register" : "/auth/login", "POST", fields);
      const me = await api<{ username: string }>("/auth/me");
      setUser(me.username);
    } catch (e) { setError((e as Error).message); }
    finally { setSubmitting(false); }
  }

  async function signOut() {
    try { await api("/auth/logout", "POST"); }
    finally { setUser(null); }
  }

  if (checkingSession) return <main className="page-content account-loading" style={{ maxWidth: 380, margin: "20vh auto", padding: 16 }}><p>Opening your account...</p></main>;

  if (user) return <>
    {children}
    <button className="skip-button" onClick={signOut}>Sign out ({user})</button>
  </>;

  return <main className="page-content" style={{ maxWidth: 380, margin: "10vh auto", padding: 16 }}>
    <h1>my comeback</h1>
    <p>{joining ? "Create your account and start your comeback." : "Welcome back. Sign in to continue."}</p>
    <form className="profile-edit-form" onSubmit={submit}>
      <label>Username (not your real name)<input name="username" required maxLength={20} /></label>
      <label>Password<input name="password" type="password" minLength={10} required /></label>
      <button className="small-primary" type="submit" disabled={submitting}>{submitting ? (joining ? "Creating account..." : "Signing in...") : (joining ? "Create account" : "Sign in")}</button>
      {error && <p className="inline-notice" role="alert">{error}</p>}
    </form>
    <button className="plain-link" disabled={submitting} onClick={() => { setJoining(!joining); setError(""); }}>{joining ? "I already have an account" : "New here? Create an account"}</button>
  </main>;
}
