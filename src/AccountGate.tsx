import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, Heart, Image, LockKeyhole, ShieldCheck, Sparkles } from "lucide-react";
import {
  fetchMemberProfile,
  loginWithUsername,
  registerWithEmail,
  supabase,
  type AccountProfile,
} from "./auth";

type Account = { userId: string; profile: AccountProfile };
type Props = {
  children: (account: Account, signOut: () => void) => ReactNode;
};

async function resizeAvatar(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose a JPEG, PNG, or WebP profile photo.");
  }
  if (file.size > 8 * 1024 * 1024) throw new Error("Choose an image smaller than 8 MB.");
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new window.Image();
    image.src = objectUrl;
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("That image could not be opened."));
    });
    const scale = Math.min(1, 320 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not process that image.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
    if (dataUrl.length > 230_000) throw new Error("Choose a smaller or simpler image.");
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export default function AccountGate({ children }: Props) {
  const [session, setSession] = useState<{ user: { id: string } } | null>(null);
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [busy, setBusy] = useState(true);
  const [profileError, setProfileError] = useState("");

  useEffect(() => {
    if (!supabase) {
      setBusy(false);
      return;
    }
    let active = true;
    let loadId = 0;
    async function loadProfile(userId: string) {
      const requestId = ++loadId;
      setBusy(true);
      setProfileError("");
      try {
        const nextProfile = await fetchMemberProfile(userId);
        if (active && requestId === loadId) {
          setProfile(nextProfile);
        }
      } catch (error) {
        if (active && requestId === loadId) setProfileError(error instanceof Error ? error.message : "The account profile could not be loaded.");
      } finally {
        if (active && requestId === loadId) setBusy(false);
      }
    }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ? { user: { id: nextSession.user.id } } : null);
      if (nextSession) {
        setProfile(null);
        window.setTimeout(() => { if (active) void loadProfile(nextSession.user.id); }, 0);
      } else {
        loadId += 1;
        setProfile(null);
        setProfileError("");
        setBusy(false);
      }
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setProfileError("Your saved sign-in session could not be checked. Please sign in again.");
        setBusy(false);
        return;
      }
      const currentSession = data.session;
      setSession(currentSession ? { user: { id: currentSession.user.id } } : null);
      if (currentSession) void loadProfile(currentSession.user.id);
      else setBusy(false);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) setProfileError("You could not be signed out. Please try again.");
  }

  async function openRegisteredAccount(userId: string) {
    setBusy(true);
    setProfile(null);
    setProfileError("");
    setSession({ user: { id: userId } });
    try {
      const nextProfile = await fetchMemberProfile(userId);
      setProfile(nextProfile);
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : "Your new account profile could not be loaded.");
    } finally {
      setBusy(false);
    }
  }

  if (!supabase) return <AuthPage configured={false} />;
  if (busy) return <div className="account-loading"><span className="journey-header-icon"><Heart size={23} /></span><p>Opening your private space…</p></div>;
  if (session && profile) return <>{children({ userId: session.user.id, profile }, signOut)}</>;
  if (session && profileError) return <AuthPage profileError={profileError} onSignOut={signOut} />;
  return <AuthPage onRegistered={openRegisteredAccount} />;
}

function AuthPage({ configured = true, profileError = "", onSignOut, onRegistered }: {
  configured?: boolean;
  profileError?: string;
  onSignOut?: () => void;
  onRegistered?: (userId: string) => Promise<void>;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [aboutMe, setAboutMe] = useState("");
  const [password, setPassword] = useState("");
  const [avatarData, setAvatarData] = useState<string | null>(null);
  const [avatarName, setAvatarName] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(profileError);
  const photoInput = useRef<HTMLInputElement>(null);

  async function selectPhoto(file: File | undefined) {
    if (!file) return;
    try {
      setAvatarData(await resizeAvatar(file));
      setAvatarName(file.name);
      setError("");
    } catch (photoError) {
      setError(photoError instanceof Error ? photoError.message : "The profile photo could not be processed.");
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!supabase) return;
    const normalizedUsername = username.trim().toLowerCase();
    if (mode === "register" && !/^[a-z0-9._-]{3,24}$/.test(normalizedUsername)) {
      setError("Username must be 3–24 characters and use letters, numbers, dots, dashes, or underscores.");
      return;
    }
    if (password.length < 10) {
      setError("Use a password with at least 10 characters.");
      return;
    }
    setLoading(true);
    try {
      if (mode === "login") {
        await loginWithUsername(normalizedUsername, password);
      } else {
        if (fullName.trim().length < 2) throw new Error("Enter a name with at least 2 characters.");
        const registration = await registerWithEmail({
          email: email.trim().toLowerCase(),
          password,
          username: normalizedUsername,
          fullName: fullName.trim(),
          aboutMe: aboutMe.trim(),
          avatarData,
        });
        setPassword("");
        if (registration.session) {
          await onRegistered?.(registration.session.user.id);
          return;
        }
        setNotice("Registration received. Check your email and open the confirmation link to continue into MY COMEBACK. If the link doesn’t sign you in automatically, return here and sign in with your username and password.");
        setMode("login");
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Your request could not be completed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return <main className="account-screen">
    <section className="account-card">
      <header className="account-brand"><span><Heart size={22} /></span><div><strong>MY COMEBACK</strong><small>YOUR STORY. YOUR GROWTH.</small></div></header>
      <div className="account-heading"><span className="section-kicker">{mode === "register" ? "CREATE YOUR ACCOUNT" : "WELCOME BACK"}</span><h1>{mode === "register" ? "A space that’s yours." : "Your story continues."}</h1><p>{mode === "register" ? "Create your account to save your profile and return to it later." : "Sign in with the username and password you registered."}</p></div>
      {!configured ? <div className="account-setup-notice" role="alert"><ShieldCheck size={19} /><div><strong>Secure sign-in needs setup</strong><p>Configure the Supabase project URL, public client key, server service key, and database migration. Follow the Account setup section in README. No account data is stored until this is configured.</p></div></div> : <>
        {profileError && <p className="account-error" role="alert">{profileError}</p>}
        {error && <p className="account-error" role="alert">{error}</p>}
        {notice && <p className="account-success" role="status">{notice}</p>}
        <form className="account-form" onSubmit={submit}>
          {mode === "register" && <>
            <label>Display name<input value={fullName} onChange={(event) => setFullName(event.target.value)} maxLength={60} autoComplete="name" required placeholder="Your name" /></label>
            <label>Username<input value={username} onChange={(event) => setUsername(event.target.value)} minLength={3} maxLength={24} autoComplete="username" required placeholder="Choose a username" /><small>3–24 characters: letters, numbers, dots, dashes, or underscores.</small></label>
            <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required placeholder="you@example.com" /></label>
            <label>About me <span className="account-optional">Optional</span><textarea value={aboutMe} onChange={(event) => setAboutMe(event.target.value)} maxLength={160} rows={3} placeholder="A short introduction (up to 160 characters)" /></label>
            <div className="account-photo-picker"><div className="account-photo-preview">{avatarData ? <img src={avatarData} alt="Profile photo preview" /> : <Image size={20} />}</div><div><strong>Profile photo</strong><small>{avatarName || "Optional · JPEG, PNG, or WebP"}</small><button type="button" className="account-photo-button" onClick={() => photoInput.current?.click()}>{avatarData ? "Change photo" : "Choose photo"}</button></div><input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" className="visually-hidden" onChange={(event) => { void selectPhoto(event.target.files?.[0]); event.target.value = ""; }} /></div>
          </>}
          {mode === "login" && <label>Username<input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" required placeholder="Your username" /></label>}
          <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={10} maxLength={128} autoComplete={mode === "register" ? "new-password" : "current-password"} required placeholder={mode === "register" ? "At least 10 characters" : "Your password"} /></label>
          <button type="submit" className="account-submit" disabled={loading}>{loading ? "Please wait…" : mode === "register" ? "Create account" : "Sign in"} {!loading && <ArrowRight size={16} />}</button>
        </form>
        <p className="account-mode-switch">{mode === "register" ? "Already have an account?" : "New to MY COMEBACK?"} <button type="button" onClick={() => { setMode(mode === "register" ? "login" : "register"); setError(""); setNotice(""); }}>{mode === "register" ? "Sign in" : "Create account"}</button></p>
        <div className="account-privacy"><LockKeyhole size={15} /><span>Your profile is connected to your account. Avoid posting sensitive information. A profile photo and About Me are visible in your signed-in profile.</span></div>
      </>}
      {onSignOut && <button className="account-retry-button" type="button" onClick={onSignOut}>Sign out and try again</button>}
      <footer className="account-footer"><Sparkles size={14} /> Small steps. Meaningful changes. Your own journey.</footer>
    </section>
  </main>;
}
