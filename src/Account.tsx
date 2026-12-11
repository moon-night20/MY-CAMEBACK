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
    throw new ApiError(error, res.status);
  }
  return data as T;
}

class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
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
      .catch((reason: unknown) => {
        if (!(reason instanceof ApiError && reason.status === 401)) {
          setError(reason instanceof Error ? reason.message : "Unable to check your sign-in status.");
        }
      })
      .finally(() => setCheckingSession(false));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setSubmitting(true);
    setError("");
    try {
      const authenticated = await api<{ username: string }>(joining ? "/auth/register" : "/auth/login", "POST", fields);
      setUser(authenticated.username);
    } catch (e) { setError((e as Error).message); }
    finally { setSubmitting(false); }
  }

  async function signOut() {
    try {
      await api("/auth/logout", "POST");
      setUser(null);
      setError("");
    } catch (reason) {
      setError((reason as Error).message);
    }
  }

  if (checkingSession) return <main className="page-content account-loading" style={{ maxWidth: 380, margin: "20vh auto", padding: 16 }}><p>Opening your account...</p></main>;

  if (user) return <>
    {children}
    <button className="skip-button" onClick={signOut}>Sign out ({user})</button>
    {error && <p className="inline-notice" role="alert">{error}</p>}
  </>;

  return <main className="page-content" style={{ maxWidth: 380, margin: "10vh auto", padding: 16 }}>
    <h1>my comeback</h1>
    <p>{joining ? "Create your account and start your comeback." : "Welcome back. Sign in to continue."}</p>
    <form className="profile-edit-form" onSubmit={submit}>
      {joining ? <>
        <label>Name or nickname<input name="name" autoComplete="name" required maxLength={60} /></label>
        <label>Username (not your real name)<input name="username" autoComplete="username" required maxLength={20} /></label>
        <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
      </> : <label>Email or username<input name="identifier" autoComplete="username" required maxLength={254} /></label>}
      <label>Password<input name="password" type="password" autoComplete={joining ? "new-password" : "current-password"} minLength={10} maxLength={100} required /></label>
      <button className="small-primary" type="submit" disabled={submitting}>{submitting ? (joining ? "Creating account..." : "Signing in...") : (joining ? "Create account" : "Sign in")}</button>
      {error && <p className="inline-notice" role="alert">{error}</p>}
    </form>
    <button className="plain-link" disabled={submitting} onClick={() => { setJoining(!joining); setError(""); }}>{joining ? "I already have an account" : "New here? Create an account"}</button>
  </main>;
}
