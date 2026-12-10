import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  Brain,
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Compass,
  Flower2,
  Heart,
  HeartHandshake,
  Home,
  Image,
  Leaf,
  LockKeyhole,
  MessageCircle,
  MoreHorizontal,
  PenLine,
  Plus,
  Play,
  Repeat2,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Trash2,
  ThumbsUp,
  X,
  UserRound,
  Video,
} from "lucide-react";
import { api } from "./Account";
import PsychologyJourney from "./PsychologyJourney";

type Page = "Home" | "Video" | "AI Assistant" | "Psychology" | "My Space" | "Profile" | "Journal" | "Growth" | "Support";
type Mood = { name: string; emoji: string };

const moods: Mood[] = [
  { name: "Happy", emoji: "☀️" },
  { name: "Calm", emoji: "🌿" },
  { name: "Okay", emoji: "🙂" },
  { name: "Sad", emoji: "🌧️" },
  { name: "Anxious", emoji: "🫧" },
  { name: "Tired", emoji: "🌙" },
];

const initialActivities = [
  { title: "Notice one thing you appreciate", detail: "A gentle 2-minute reflection", done: false },
  { title: "Learn about healthy boundaries", detail: "A short, 5-minute lesson", done: false },
  { title: "Make space for something you enjoy", detail: "Your time, your way", done: false },
];

const lessons = [
  { title: "Understanding my emotions", category: "EMOTIONAL WELLNESS", duration: "6 min", tint: "peach", icon: "☁️", overview: "Emotions can signal what matters to us and are shaped by both body responses and how we interpret events. Naming a feeling can help people reflect on it without treating it as a fact or instruction." },
  { title: "Learning healthy boundaries", category: "HEALTHY RELATIONSHIPS", duration: "8 min", tint: "lavender", icon: "🌱", overview: "Boundaries describe personal limits, needs, and choices. They communicate what someone will do to care for their own space; they are not a way to control another person." },
  { title: "Building confidence, gently", category: "CONFIDENCE", duration: "5 min", tint: "yellow", icon: "✨", overview: "Self-efficacy is a person's belief that they can take steps toward a particular task. It can grow through practice and achievable experiences, and it is different from a person's worth." },
  { title: "Finding words for my feelings", category: "COMMUNICATION", duration: "7 min", tint: "mint", icon: "💬", overview: "Active listening includes paying attention, checking your understanding, and asking open questions. Clear first-person statements can help people express their own feelings and needs." },
];

const inspirationClips = [
  { title: "You can grow at your own pace", caption: "You don’t have to bloom all at once.", tag: "A GENTLE REMINDER" },
  { title: "Small steps still move you forward", caption: "A little progress is still progress.", tag: "ONE SMALL STEP" },
  { title: "Give yourself a fresh start", caption: "You’re allowed to begin again today.", tag: "A NEW BEGINNING" },
];

type FeedPost = {
  id: number;
  author: string;
  initials: string;
  time: string;
  text: string;
  category: string;
  tone: string;
  likes: number;
  comments: string[];
  liked: boolean;
  image?: string;
  authorPhoto?: string | null;
  mine?: boolean;
  repostOf?: { id?: number; author: string; initials: string; text: string };
};

type UserProfile = { name: string; bio: string; photo: string | null };
type JournalEntry = { body: string; created: string };
type CompanionStyle = "sister" | "mother" | "friend";

function isCrisisMessage(message: string) {
  return /\b(?:suicid(?:e|al)|kill myself|end my life|want to die|hurt myself|self[-\s]?harm|harm myself|can't stay safe|cannot stay safe|going to hurt someone)\b/i.test(message);
}

function getOfflineCompanionReply(message: string, style: CompanionStyle) {
  const text = message.toLowerCase();
  const warmOpening = style === "friend" ? "I hear you." : style === "mother" ? "That sounds like a lot to carry." : "Thank you for sharing that.";

  if (/^(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(text)) {
    return "Hi, I’m here with you. What’s been on your mind today?";
  }
  if (/\b(thank you|thanks|that helped)\b/.test(text)) {
    return "You’re welcome. I’m glad you reached out. Is there anything else you’d like to talk through?";
  }
  if (/\b(overwhelmed|stress(?:ed)?|anxious|worried|panic|too much)\b/.test(text)) {
    return `${warmOpening} When everything feels like too much, try separating what needs attention today from what can wait. What’s one thing you can take care of first?`;
  }
  if (/\b(sad|down|upset|hurt|crying|heartbroken)\b/.test(text)) {
    return `${warmOpening} You don’t have to fix the feeling immediately. Give yourself a moment, and if you can, tell someone you trust how you’re doing. Would you like to share what brought this up?`;
  }
  if (/\b(angry|mad|furious|frustrated|annoyed)\b/.test(text)) {
    return `${warmOpening} It may help to pause before responding, so you can decide what you want to say rather than react in the heat of the moment. What happened that made you feel this way?`;
  }
  if (/\b(boundar(?:y|ies)|say no|people pleasing)\b/.test(text)) {
    return `${warmOpening} A boundary can be a clear statement about what you need or what you’ll do. For example: “I can’t do that today, but I can talk another time.” What would you like the other person to understand?`;
  }
  if (/\b(school|class|exam|homework|study|studying|assignment|work)\b/.test(text)) {
    return `${warmOpening} A busy workload can feel easier when you write down what’s due, pick the nearest or most important task, and work on it for just ten minutes. What do you need to get done first?`;
  }
  if (/\b(lonely|alone|no one|nobody)\b/.test(text)) {
    return `${warmOpening} Feeling alone can be hard. If it feels comfortable, consider messaging someone you trust: “Could we talk for a few minutes?” Is there someone you might reach out to?`;
  }
  if (/\b(goal|start|motivat|procrastinat|small step|how do i|what should i do)\b/.test(text)) {
    return `${warmOpening} Try choosing one small action that takes about five minutes. You don’t need to solve everything at once. What’s the first step that feels doable?`;
  }
  return `${warmOpening} You don’t have to figure everything out all at once. We can take it one step at a time. Would you like to tell me a little more, or think together about what to do next?`;
}

function getApiReply(value: unknown): string | null {
  if (typeof value !== "object" || value === null || !("reply" in value) || typeof value.reply !== "string") return null;
  return value.reply;
}

function getApiError(value: unknown): string | null {
  if (typeof value !== "object" || value === null || !("error" in value) || typeof value.error !== "string") return null;
  return value.error;
}

const companionStyles: { id: CompanionStyle; name: string; emoji: string; description: string }[] = [
  { id: "sister", name: "Big sister", emoji: "🌷", description: "Warm, honest encouragement" },
  { id: "mother", name: "Caring mom", emoji: "💗", description: "Gentle, reassuring support" },
  { id: "friend", name: "Best friend", emoji: "✨", description: "Friendly, upbeat listening" },
];

const initialPosts: FeedPost[] = [];

const defaultProfile: UserProfile = { name: "Sarah Morgan", bio: "Taking things one step at a time.", photo: null };

function initialsFor(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "S";
}

function ProfileAvatar({ name, photo, className = "" }: { name: string; photo: string | null; className?: string }) {
  return <span className={`avatar ${className}`}>{photo ? <img src={photo} alt={`${name} profile`} /> : initialsFor(name)}</span>;
}

function loadProfile(): { profile: UserProfile; notice: string } {
  return { profile: defaultProfile, notice: "" };
}

async function resizeImage(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
    throw new Error("Choose a JPEG, PNG, WebP, or GIF image.");
  }
  if (file.size > 8 * 1024 * 1024) throw new Error("Choose an image smaller than 8 MB.");
  const imageUrl = URL.createObjectURL(file);
  try {
    const image = document.createElement("img");
    image.src = imageUrl;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth > 10000 || image.naturalHeight > 10000) {
      throw new Error("This image has unsupported dimensions.");
    }
    const scale = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser couldn’t prepare this image.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
    if (dataUrl.length > 900_000) throw new Error("This image could not be compressed small enough. Try a smaller photo.");
    return dataUrl;
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

function loadFeedPosts(_profileName: string): { posts: FeedPost[]; notice: string } {
  return { posts: initialPosts, notice: "" };
}

const navigation: { name: Page; icon: typeof Home }[] = [
  { name: "Home", icon: Home },
  { name: "Video", icon: Video },
  { name: "AI Assistant", icon: Sparkles },
  { name: "Psychology", icon: Brain },
  { name: "My Space", icon: HeartHandshake },
  { name: "Profile", icon: UserRound },
];

function App() {
  const [page, setPage] = useState<Page>("Home");
  const [savedProfileState] = useState(loadProfile);
  const [profile, setProfile] = useState(savedProfileState.profile);
  const [profileNotice, setProfileNotice] = useState(savedProfileState.notice);
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [moodNote, setMoodNote] = useState("");
  const [moodSaved, setMoodSaved] = useState(false);
  const [activities, setActivities] = useState(initialActivities);
  const [quoteSaved, setQuoteSaved] = useState(false);
  const [homeLoaded, setHomeLoaded] = useState(false);
  const [journalText, setJournalText] = useState("");
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  const [goal, setGoal] = useState("");
  const [goals, setGoals] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [savedFeedState] = useState(() => loadFeedPosts(profile.name));
  const [feedPosts, setFeedPosts] = useState(savedFeedState.posts);
  const [postText, setPostText] = useState("");
  const [posting, setPosting] = useState(false);
  const [postImage, setPostImage] = useState<string | null>(null);
  const [activeCommentPost, setActiveCommentPost] = useState<number | null>(null);
  const [commentText, setCommentText] = useState("");
  const [feedNotice, setFeedNotice] = useState(savedFeedState.notice);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const load = (kind: string) => api<{ body: string }[]>(`/entries/${kind}`).then((rows) => rows.map((row) => row.body));
    api<{ body: string; created: string }[]>("/entries/journal")
      .then((rows) => setJournalEntries(rows.map((row) => ({ body: row.body, created: row.created }))))
      .catch(console.error);
    load("goal").then((rows) => setGoals(rows.reverse())).catch(console.error);
    api<UserProfile>("/profile").then(setProfile).catch(console.error);
    api<{ value: unknown }>("/state/home").then(({ value }) => {
      if (typeof value === "object" && value !== null) {
        const state = value as { activities?: typeof initialActivities; quoteSaved?: boolean };
        if (Array.isArray(state.activities) && state.activities.length === initialActivities.length) setActivities(state.activities);
        if (typeof state.quoteSaved === "boolean") setQuoteSaved(state.quoteSaved);
      }
      setHomeLoaded(true);
    }).catch((error) => { console.error(error); setHomeLoaded(true); });
    loadCommunityPosts().then(setFeedPosts).catch((error) => setFeedNotice((error as Error).message));
  }, []);

  useEffect(() => {
    if (!homeLoaded) return;
    api("/state/home", "PUT", { value: { activities, quoteSaved } }).catch(console.error);
  }, [activities, quoteSaved, homeLoaded]);

  const completed = activities.filter((activity) => activity.done).length;

  async function loadCommunityPosts() {
    type ApiPost = {
      id: number;
      parentId: number | null;
      repostId: number | null;
      body: string;
      image: string | null;
      created: string;
      author: string;
      likes: number;
      liked: boolean;
      mine: boolean;
    };
    const rows = await api<ApiPost[]>("/posts");
    const topLevel = rows.filter((row) => row.parentId === null);
    const comments = rows.filter((row) => row.parentId !== null);
    return topLevel.map((row) => {
      const repost = row.repostId ? rows.find((item) => item.id === row.repostId) : null;
      return {
        id: row.id,
        author: row.author,
        initials: initialsFor(row.author),
        time: row.created,
        text: row.body || (repost?.body ?? "Reposted an update."),
        category: row.repostId ? "REPOST" : "COMMUNITY UPDATE",
        tone: "post-art-peach",
        likes: row.likes,
        comments: comments.filter((comment) => comment.parentId === row.id).map((comment) => comment.body),
        liked: row.liked,
        mine: row.mine,
        ...(row.image ? { image: row.image } : {}),
        ...(repost ? { repostOf: { id: repost.id, author: repost.author, initials: initialsFor(repost.author), text: repost.body } } : {}),
      };
    });
  }

  function choosePage(nextPage: Page) {
    setPage(nextPage);
    setSearchOpen(false);
  }

  async function saveMood(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedMood) return;
    try {
      await api("/entries/mood", "POST", { body: `${selectedMood}${moodNote.trim() ? `: ${moodNote.trim()}` : ""}` });
      setMoodSaved(true);
      setMoodNote("");
    } catch (error) {
      window.alert((error as Error).message);
    }
  }

  function resetMood() {
    setMoodSaved(false);
    setSelectedMood(null);
    setMoodNote("");
  }

  async function saveJournal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!journalText.trim()) return;
    try { await api("/entries/journal", "POST", { body: journalText.trim() }); }
    catch (error) { window.alert((error as Error).message); return; }
    setJournalEntries((entries) => [{ body: journalText.trim(), created: new Date().toISOString() }, ...entries]);
    setJournalText("");
  }

  async function addGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!goal.trim()) return;
    try { await api("/entries/goal", "POST", { body: goal.trim() }); }
    catch (error) { window.alert((error as Error).message); return; }
    setGoals((items) => [...items, goal.trim()]);
    setGoal("");
  }

  async function addPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = postText.trim();
    if ((!text && !postImage) || posting) return;
    setPosting(true);
    try {
      const result = await api<{ id: number; status: string; support?: string }>("/posts", "POST", { body: text || "Shared a photo.", image: postImage ?? undefined });
      setPostText("");
      setPostImage(null);
      setSearch("");
      setFeedPosts(await loadCommunityPosts());
      setFeedNotice(result.status === "held" ? "Your post was held for moderator review." : "Your post was shared with the community.");
    } catch (error) {
      setFeedNotice((error as Error).message);
    } finally {
      setPosting(false);
    }
  }

  async function attachPostImage(file: File) {
    try {
      setPostImage(await resizeImage(file));
      setFeedNotice("");
    } catch (error) {
      setFeedNotice(error instanceof Error ? error.message : "The image couldn’t be added.");
    }
  }

  async function addComment(event: FormEvent<HTMLFormElement>, postId: number) {
    event.preventDefault();
    const text = commentText.trim();
    if (!text) return;
    try {
      await api("/posts", "POST", { body: text, parentId: postId });
      setCommentText("");
      setFeedPosts(await loadCommunityPosts());
    } catch (error) {
      setFeedNotice((error as Error).message);
    }
  }

  async function toggleLike(postId: number) {
    try {
      await api(`/posts/${postId}/react`, "POST");
      setFeedPosts(await loadCommunityPosts());
    } catch (error) {
      setFeedNotice((error as Error).message);
    }
  }

  async function repost(post: FeedPost) {
    const originalId = post.repostOf?.id ?? post.id;
    if (feedPosts.some((item) => item.mine && item.repostOf?.id === originalId)) {
      setFeedNotice("You’ve already reposted this post.");
      return;
    }
    try {
      await api("/posts", "POST", { repostId: originalId });
      setFeedPosts(await loadCommunityPosts());
      setFeedNotice("Your repost was shared with the community.");
    } catch (error) {
      setFeedNotice((error as Error).message);
    }
  }

  async function deletePost(postId: number) {
    const post = feedPosts.find((item) => item.id === postId);
    if (!post || !post.mine) return;
    if (!window.confirm("Remove this post from the community feed?")) return;
    try {
      await api(`/posts/${postId}`, "DELETE");
      setFeedPosts(await loadCommunityPosts());
      if (activeCommentPost === postId) setActiveCommentPost(null);
      setFeedNotice("Your post was removed.");
    } catch (error) {
      setFeedNotice((error as Error).message);
    }
  }

  async function updateProfilePhoto(file: File) {
    try {
      const photo = await resizeImage(file);
      setProfile((current) => ({ ...current, photo }));
      setProfileNotice("Your profile photo was updated.");
    } catch (error) {
      setProfileNotice(error instanceof Error ? error.message : "The profile photo couldn’t be updated.");
    }
  }

  const filteredLessons = lessons.filter((lesson) =>
    `${lesson.title} ${lesson.category} ${lesson.overview}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const matchingPosts = feedPosts.filter((post) =>
    `${post.author} ${post.text} ${post.category} ${post.repostOf?.author ?? ""}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const searchResults = search.trim() ? [
    ...filteredLessons.slice(0, 4).map((lesson) => ({ type: "lesson" as const, label: lesson.title, detail: lesson.category })),
    ...matchingPosts.slice(0, 4).map((post) => ({ type: "post" as const, label: post.author, detail: post.text })),
  ].slice(0, 6) : [];

  function openSearchResult(type: "lesson" | "post") {
    setPage(type === "lesson" ? "Psychology" : "Home");
    setSearchOpen(false);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => choosePage("Home")} aria-label="MY COMEBACK home">
          <span className="brand-mark"><Flower2 size={23} strokeWidth={1.8} /></span>
          <span className="brand-copy"><strong>my comeback</strong><small>YOUR STORY. YOUR GROWTH.</small></span>
        </button>
        <div className="search-container">
          <label className="global-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onFocus={() => setSearchOpen(true)}
              onBlur={() => setSearchOpen(false)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setSearchOpen(false);
                if (event.key === "Enter" && searchResults[0]) openSearchResult(searchResults[0].type);
              }}
              placeholder="Search posts and topics..."
              aria-label="Search community posts and learning topics"
              aria-expanded={searchOpen && Boolean(search.trim())}
            />
            {search && <button type="button" className="clear-search" onClick={() => setSearch("")} aria-label="Clear search"><X size={14} /></button>}
          </label>
          {searchOpen && search.trim() && <div className="search-results" role="listbox" aria-label="Search results">
            <span className="search-results-heading">RESULTS IN POSTS & LEARNING</span>
            {searchResults.length ? searchResults.map((result, index) => (
              <button
                type="button"
                className="search-result"
                key={`${result.type}-${result.label}-${index}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => openSearchResult(result.type)}
              >
                <span className="search-result-icon">{result.type === "lesson" ? <BookOpen size={16} /> : <MessageCircle size={16} />}</span>
                <span><strong>{result.label}</strong><small>{result.detail}</small></span>
                <ArrowRight size={15} />
              </button>
            )) : <p className="search-no-results">No matching posts or topics yet.</p>}
          </div>}
        </div>
        <nav className="top-navigation" aria-label="Main navigation">
          {navigation.map(({ name, icon: Icon }) => (
            <button key={name} className={`top-nav-item ${page === name ? "active" : ""}`} onClick={() => choosePage(name)} aria-current={page === name ? "page" : undefined}>
              <Icon size={21} strokeWidth={1.9} /><span>{name}</span>
            </button>
          ))}
        </nav>
        <div className="topbar-actions">
          <button className="icon-button notification-button" aria-label="Notifications" onClick={() => choosePage("Support")}><Heart size={19} /><span /></button>
          <button className="profile-chip" onClick={() => choosePage("Profile")}><ProfileAvatar name={profile.name} photo={profile.photo} /><span>{profile.name.split(/\s+/)[0]}</span><ChevronDown size={14} /></button>
        </div>
      </header>

      <div className="workspace">
        <aside className="left-rail">
          <button className="rail-profile" onClick={() => choosePage("Profile")}>
            <ProfileAvatar name={profile.name} photo={profile.photo} className="avatar-large" />
            <span><strong>{profile.name}</strong><small>View your profile</small></span>
            <ChevronDown size={15} />
          </button>
          <div className="left-shortcuts">
            <button className={`nav-item ${page === "My Space" || page === "Journal" || page === "Growth" || page === "Support" ? "active" : ""}`} onClick={() => choosePage("My Space")}><HeartHandshake size={19} /><span>My Space</span></button>
          </div>
          <div className="left-rail-note">
            <span className="mini-icon lavender"><LockKeyhole size={16} /></span>
            <div><strong>A gentle space</strong><p>Your wellbeing comes first. Share only what feels comfortable.</p></div>
          </div>
          <div className="rail-bottom">
            <button className="nav-item settings-link" onClick={() => choosePage("Support")}><Settings size={18} /><span>Privacy & safety</span></button>
            <div className="rail-footnote">A gentle reminder: you can take things one step at a time.</div>
          </div>
        </aside>

        <main className="main-column">
          {page === "Home" && (
            <HomePage
              selectedMood={selectedMood}
              setSelectedMood={(mood) => { setSelectedMood(mood); setMoodSaved(false); }}
              moodNote={moodNote}
              setMoodNote={setMoodNote}
              moodSaved={moodSaved}
              resetMood={resetMood}
              saveMood={saveMood}
              activities={activities}
              toggleActivity={(index) => setActivities((items) => items.map((item, i) => i === index ? { ...item, done: !item.done } : item))}
              completed={completed}
              openPage={choosePage}
              posts={search.trim() ? matchingPosts : feedPosts}
              profile={profile}
              search={search}
              postText={postText}
              posting={posting}
              setPostText={setPostText}
              addPost={addPost}
              postImage={postImage}
              onAttachImage={attachPostImage}
              onRemoveImage={() => setPostImage(null)}
              toggleLike={toggleLike}
              repost={repost}
              deletePost={deletePost}
              activeCommentPost={activeCommentPost}
              setActiveCommentPost={setActiveCommentPost}
              commentText={commentText}
              setCommentText={setCommentText}
              addComment={addComment}
              feedNotice={feedNotice}
              setFeedNotice={setFeedNotice}
            />
          )}
          {page === "Video" && <VideoPage openPsychology={() => choosePage("Psychology")} />}
          {page === "Psychology" && <PsychologyJourney learning={<PsychologyLearning lessons={filteredLessons} search={search} />} onOpenCompanion={() => choosePage("AI Assistant")} />}
          {page === "My Space" && <MySpacePage openPage={choosePage} completed={completed} goalsCount={goals.length} journalCount={journalEntries.length} />}
          {page === "Journal" && <JournalPage value={journalText} onChange={setJournalText} onSave={saveJournal} entries={journalEntries} />}
          {page === "Growth" && <GrowthPage goals={goals} value={goal} onChange={setGoal} onAdd={addGoal} completed={completed} />}
          {page === "AI Assistant" && <AIPage />}
          {page === "Profile" && <ProfilePage profile={profile} setProfile={setProfile} profileNotice={profileNotice} onPhotoSelected={updateProfilePhoto} />}
          {page === "Support" && <SupportPage />}
          <footer className="mobile-footer"><ShieldCheck size={14} /> Your wellbeing matters. Take what helps; leave what doesn’t.</footer>
        </main>

        <aside className="right-rail">
          <div className="side-card inspiration-card">
            <div className="side-card-heading"><span className="mini-icon blush"><Sun size={16} /></span><span> A thought for today</span><button className={`icon-button tiny ${quoteSaved ? "liked" : ""}`} aria-label={quoteSaved ? "Remove saved thought" : "Save thought"} onClick={() => setQuoteSaved(!quoteSaved)}><Bookmark size={16} fill={quoteSaved ? "currentColor" : "none"} /></button></div>
            <p className="quote">“You don’t have to figure everything out today. One small step is enough.”</p>
            <span className="quote-byline">A GENTLE REMINDER</span>
            {quoteSaved && <span className="saved-note"><Check size={13} /> Saved to your favorites</span>}
          </div>
          <div className="side-card weekly-card">
            <div className="side-card-heading"><span className="mini-icon lavender"><ArrowDownRight size={16} /></span><span>Your week, gently</span><button className="text-arrow" onClick={() => choosePage("Growth")} aria-label="See growth"><ArrowRight size={16} /></button></div>
            <div className="progress-summary"><div className="progress-ring" style={{ "--progress": `${Math.round(completed / activities.length * 100)}%` } as React.CSSProperties}><span>{completed}<small>/{activities.length}</small></span></div><div><strong>Small steps count</strong><p>{completed ? `${completed} little ${completed === 1 ? "step" : "steps"} taken today` : "There’s no rush to do it all."}</p></div></div>
            <button className="plain-link" onClick={() => choosePage("Growth")}>View your growth <ArrowRight size={14} /></button>
          </div>
          <div className="side-card support-card">
            <span className="support-art"><HeartHandshake size={23} /></span>
            <div><strong>You don’t have to do it alone.</strong><p>Explore ways to find the support that feels right for you.</p></div>
            <button className="outline-button" onClick={() => choosePage("Support")}>Explore support <ArrowRight size={15} /></button>
          </div>
          <div className="right-footer"><span>MY COMEBACK</span><span>Privacy · About · Help</span><span>© 2026 MY COMEBACK · Demo</span></div>
        </aside>
      </div>
      <nav className="bottom-navigation" aria-label="Main navigation">
        {navigation.map(({ name, icon: Icon }) => (
          <button key={name} className={`bottom-nav-item ${page === name ? "active" : ""}`} onClick={() => choosePage(name)} aria-current={page === name ? "page" : undefined}>
            <Icon size={21} strokeWidth={1.9} /><span>{name}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

type HomePageProps = {
  selectedMood: string | null;
  setSelectedMood: (mood: string) => void;
  moodNote: string;
  setMoodNote: (note: string) => void;
  moodSaved: boolean;
  resetMood: () => void;
  saveMood: (event: FormEvent<HTMLFormElement>) => void;
  activities: typeof initialActivities;
  toggleActivity: (index: number) => void;
  completed: number;
  openPage: (page: Page) => void;
  posts: FeedPost[];
  profile: UserProfile;
  search: string;
  postText: string;
  posting: boolean;
  setPostText: (text: string) => void;
  addPost: (event: FormEvent<HTMLFormElement>) => void;
  postImage: string | null;
  onAttachImage: (file: File) => void;
  onRemoveImage: () => void;
  toggleLike: (postId: number) => void;
  repost: (post: FeedPost) => void;
  deletePost: (postId: number) => void;
  activeCommentPost: number | null;
  setActiveCommentPost: (postId: number | null) => void;
  commentText: string;
  setCommentText: (text: string) => void;
  addComment: (event: FormEvent<HTMLFormElement>, postId: number) => void;
  feedNotice: string;
  setFeedNotice: (notice: string) => void;
};

function HomePage(props: HomePageProps) {
  const imageInput = useRef<HTMLInputElement>(null);
  const {
    selectedMood, setSelectedMood, moodNote, setMoodNote, moodSaved, resetMood, saveMood,
    activities, toggleActivity, completed, openPage, posts, profile, search, postText, posting, setPostText, addPost,
    postImage, onAttachImage, onRemoveImage, toggleLike, repost, deletePost, activeCommentPost, setActiveCommentPost, commentText, setCommentText,
    addComment, feedNotice, setFeedNotice,
  } = props;
  return (
    <>
      <div className="feed-heading"><div><span className="section-kicker">YOUR COMMUNITY</span><h1>Home</h1></div><button className="icon-button feed-menu-button" aria-label="More home options"><MoreHorizontal size={22} /></button></div>
      <p className="feed-visibility-note"><LockKeyhole size={13} /> Posts and reactions are shared through your account.</p>

      <section className="stories-row" aria-label="Community stories">
        <button className="story-card create-story" onClick={() => openPage("Profile")}><span className="story-avatar"><Plus size={21} /></span><strong>Your story</strong><small>Share a small win</small></button>
        <button className="story-card story-one" onClick={() => openPage("Psychology")}><span className="story-avatar">M</span><strong>Maya</strong></button>
        <button className="story-card story-two" onClick={() => openPage("Video")}><span className="story-avatar">J</span><strong>Jordan</strong></button>
        <button className="story-card story-three" onClick={() => openPage("AI Assistant")}><span className="story-avatar">A</span><strong>Alex</strong></button>
      </section>

      <form className="feed-composer" onSubmit={addPost}>
        <div className="composer-topline"><ProfileAvatar name={profile.name} photo={profile.photo} /><input value={postText} maxLength={1000} onChange={(event) => setPostText(event.target.value)} placeholder={`What’s on your mind, ${profile.name.split(/\s+/)[0]}?`} aria-label="Write a community post" /></div>
        <div className="composer-actions">
          <input ref={imageInput} className="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp,image/gif" aria-label="Choose a photo from this device" onChange={(event) => { const file = event.target.files?.[0]; if (file) onAttachImage(file); event.target.value = ""; }} />
          <button type="button" className="composer-action" onClick={() => imageInput.current?.click()}><Image size={19} /><span>Photo</span></button>
          <button type="button" className="composer-action" onClick={() => openPage("Video")}><Video size={19} /><span>Video</span></button>
          <button className="post-button" type="submit" disabled={posting || (!postText.trim() && !postImage)}>{posting ? "Posting..." : "Post"}</button>
        </div>
        {postImage && <div className="post-image-preview"><img src={postImage} alt="Selected post preview" /><button type="button" onClick={onRemoveImage} aria-label="Remove selected photo"><X size={15} /></button></div>}
        {feedNotice && <span className="inline-notice" role="status">{feedNotice}</span>}
      </form>

      {search.trim() && <p className="search-result-label">{posts.length} {posts.length === 1 ? "post" : "posts"} match “{search}”</p>}
      <section className="panel mood-panel feed-mood-panel" id="mood-checkin">
        <div className="panel-heading">
          <div><span className="section-kicker">A PRIVATE CHECK-IN</span><h2>How are you feeling today?</h2><p>Your check-in is just for you.</p></div>
          <span className="heading-illustration">☁️</span>
        </div>
        {moodSaved ? (
          <div className="success-message"><span className="success-check"><Check size={16} /></span><div><strong>Thank you for checking in.</strong><p>Your reflection is just for you, here in this demo.</p></div><button type="button" className="plain-link" onClick={resetMood}>Update</button></div>
        ) : (
          <form onSubmit={saveMood}>
            <div className="mood-options">
              {moods.map((mood) => <button type="button" key={mood.name} className={`mood-option ${selectedMood === mood.name ? "selected" : ""}`} onClick={() => setSelectedMood(mood.name)} aria-pressed={selectedMood === mood.name}><span>{mood.emoji}</span><small>{mood.name}</small></button>)}
            </div>
            {selectedMood && <div className="mood-note-row"><input value={moodNote} onChange={(event) => setMoodNote(event.target.value)} placeholder="Want to add a little note? (optional)" aria-label="Optional private note" /><button className="small-primary" type="submit">Save check-in</button><button type="button" className="skip-button" onClick={() => { setSelectedMood(""); setMoodNote(""); }}>Skip</button></div>}
          </form>
        )}
      </section>

      {posts.length === 0 && <div className="empty-state"><Search size={24} /><h3>{search.trim() ? "No posts found" : "Your feed is ready"}</h3><p>{search.trim() ? "Try another name or topic, or make the first post." : "Share a photo or an update to get started."}</p></div>}
      {posts.map((post) => (
        <article className="feed-post" key={post.id}>
          {post.repostOf && <div className="repost-context"><Repeat2 size={14} /> {post.author} reposted</div>}
          <div className="post-header"><ProfileAvatar name={post.repostOf?.author ?? post.author} photo={post.repostOf ? null : post.authorPhoto ?? null} className="post-avatar" /><div className="post-author"><strong>{post.repostOf?.author ?? post.author}</strong><span>{post.time} · <LockKeyhole size={11} /></span></div>{post.mine ? <button className="icon-button post-more" aria-label="Remove your post" onClick={() => deletePost(post.id)}><Trash2 size={17} /></button> : <button className="icon-button post-more" aria-label="Reporting is unavailable in this demo" onClick={() => setFeedNotice("Reporting is not connected in this local demo.")}><MoreHorizontal size={20} /></button>}</div>
          <p className="post-copy">{post.text}</p>
          {post.image ? <img className="feed-post-image" src={post.image} alt={`Photo shared by ${post.repostOf?.author ?? post.author}`} /> : <div className={`post-art ${post.tone}`}><span className="post-category">{post.category}</span><span className="post-art-title">{post.category === "GENTLE REMINDER" ? "One small step is still a step." : post.category === "COMMUNITY CHECK-IN" ? "Make room for what you can control." : "A little progress, shared with care."}</span><span className="post-art-flower">✳</span></div>}
          <div className="post-counts"><span><span className="like-dot"><Heart size={11} fill="currentColor" /></span>{post.likes} reactions</span><button onClick={() => setActiveCommentPost(activeCommentPost === post.id ? null : post.id)}>{post.comments.length} {post.comments.length === 1 ? "comment" : "comments"}</button></div>
          <div className="post-actions"><button className={post.liked ? "is-liked" : ""} onClick={() => toggleLike(post.id)} aria-pressed={post.liked}><ThumbsUp size={17} /> Like</button><button onClick={() => setActiveCommentPost(activeCommentPost === post.id ? null : post.id)}><MessageCircle size={17} /> Comment</button><button onClick={() => repost(post)}><Repeat2 size={17} /> Repost</button></div>
          {activeCommentPost === post.id && <div className="comments-area">{post.comments.map((comment, index) => <p className="comment-bubble" key={`${post.id}-${index}`}><strong>Community member</strong>{comment}</p>)}<form className="comment-form" onSubmit={(event) => addComment(event, post.id)}><ProfileAvatar name={profile.name} photo={profile.photo} /><input value={commentText} onChange={(event) => setCommentText(event.target.value)} placeholder="Write a supportive comment..." aria-label="Write a comment" /><button type="submit" disabled={!commentText.trim()} aria-label="Post comment"><Send size={16} /></button></form></div>}
        </article>
      ))}

      <section className="panel activities-panel">
        <div className="section-title-row"><div><span className="section-kicker">GENTLE IDEAS FOR TODAY</span><h2>Small things, meaningful moments</h2></div><span className="count-badge">{completed} of {activities.length}</span></div>
        <div className="activity-list" id="activity-list">
          {activities.map((activity, index) => <button key={activity.title} className={`activity-row ${activity.done ? "is-done" : ""}`} onClick={() => toggleActivity(index)} aria-pressed={activity.done}><span className="activity-check">{activity.done && <Check size={14} />}</span><span className="activity-copy"><strong>{activity.title}</strong><small>{activity.detail}</small></span><ArrowRight size={16} className="activity-arrow" /></button>)}
        </div>
        <div className="activity-bottom"><span>Choose what feels right. Rest is productive, too.</span><button className="plain-link" onClick={() => openPage("Growth")}>See your growth <ArrowRight size={14} /></button></div>
      </section>
      <div className="privacy-note"><LockKeyhole size={15} /><span>This is a demonstration community. Please don’t enter personal or sensitive information.</span></div>
    </>
  );
}

function VideoPage({ openPsychology }: { openPsychology: () => void }) {
  return <section className="page-content">
    <PageHeader kicker="WATCH & REFLECT" title="A little inspiration" description="Take a breath with these short, calming nature clips and gentle reminders. Press play when you’re ready." />
    <div className="video-demo-note"><Play size={16} /><span>Short, silent clips with playback controls. A gentle thought to take with you.</span></div>
    <div className="video-grid">{inspirationClips.map((clip, index) => <article className="video-card short-video-card" key={clip.title}>
      <div className={`video-frame video-scene-${index + 1}`}>
        <video controls playsInline muted loop preload="metadata" aria-label={`${clip.title}, short inspirational video`}>
          <source src="/videos/gentle-growth.mp4" type="video/mp4" />
          Your browser does not support video playback.
        </video>
        <div className="video-caption"><span>{clip.tag}</span><h2>{clip.caption}</h2></div>
      </div>
      <div className="video-card-body"><span className="section-kicker">5-SECOND NATURE CLIP</span><h2>{clip.title}</h2><p>A quiet moment to pause, breathe, and remember you can take things at your own pace.</p><button className="plain-link" onClick={openPsychology}>Explore wellbeing topics <ArrowRight size={14} /></button></div>
    </article>)}</div>
  </section>;
}

function PsychologyLearning({ lessons: items, search }: { lessons: typeof lessons; search: string }) {
  const [selectedLesson, setSelectedLesson] = useState<(typeof lessons)[number] | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [answerIsOffline, setAnswerIsOffline] = useState(false);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [apiReady, setApiReady] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then(async (response) => {
        if (!response.ok) throw new Error("The AI service is unavailable.");
        const status: unknown = await response.json();
        if (typeof status !== "object" || status === null || !("configured" in status)) {
          throw new Error("The AI service returned an invalid status.");
        }
        if (active) setApiReady(status.configured === true);
      })
      .catch(() => {
        if (active) setApiReady(false);
      });
    return () => { active = false; };
  }, []);

  async function askQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = question.trim();
    if (!selectedLesson || !text || loading) return;
    setLoading(true);
    setNotice("");
    setAnswer("");
    setAnswerIsOffline(false);
    setQuestion("");
    try {
      if (apiReady === false) {
        setAnswer(`The educational Q&A is offline right now. Here is the saved overview for this topic: ${selectedLesson.overview}`);
        setAnswerIsOffline(true);
        return;
      }
      const response = await fetch("/api/psychology/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: selectedLesson.title, question: text }),
      });
      const result: unknown = await response.json();
      const reply = getApiReply(result);
      if (!response.ok || !reply) {
        const message = getApiError(result) ?? "The education service could not answer right now. Please try again.";
        throw new Error(message);
      }
      setAnswer(reply);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The education service could not answer right now.");
      setQuestion(text);
    } finally {
      setLoading(false);
    }
  }

  return <section className="page-content">
    <PageHeader kicker="PSYCHOLOGY EDUCATION" title="Explore, at your own pace" description="Learn about psychological concepts and theories. This area is for education only; it does not offer personal advice, diagnosis, or treatment." />
    <div className="library-banner"><div className="library-icon"><BookOpen size={23} /></div><div><strong>Learning theory, not assessing people.</strong><p>These introductory demo materials have not been professionally reviewed. Choose a topic to read an overview and ask general educational questions; check answers against reliable sources. This is not personal advice or clinical care.</p></div></div>
    {search && <p className="search-result-label">{items.length} {items.length === 1 ? "resource" : "resources"} match “{search}”</p>}
    {items.length ? <div className="library-grid">{items.map((lesson) => <article className="library-card" key={lesson.title}><div className={`library-art ${lesson.tint}`}><span>{lesson.icon}</span><span className="lesson-duration">{lesson.duration}</span></div><div className="library-card-body"><span className="section-kicker">{lesson.category}</span><h3>{lesson.title}</h3><p>{lesson.overview}</p><button className="plain-link" onClick={() => { setSelectedLesson(lesson); setAnswer(""); setAnswerIsOffline(false); setNotice(""); setQuestion(""); }}>Study this topic <ArrowRight size={14} /></button></div></article>)}</div> : <div className="empty-state"><Search size={24} /><h3>No lessons found</h3><p>Try a different search term.</p></div>}
    {selectedLesson && <section className="psychology-study panel">
      <div className="section-title-row"><div><span className="section-kicker">{selectedLesson.category}</span><h2>{selectedLesson.title}</h2></div><button className="skip-button" type="button" onClick={() => { setSelectedLesson(null); setAnswer(""); setAnswerIsOffline(false); setNotice(""); }}>Close topic</button></div>
      <p>{selectedLesson.overview}</p>
      <div className="ai-disclaimer"><span className="mini-icon lavender"><BookOpen size={17} /></span><p><strong>Educational Q&amp;A only</strong><br />Ask about concepts, research, or terminology in this topic. For personal concerns, talk with a trusted person or qualified professional; this tutor cannot assess individual situations.</p></div>
      {apiReady === false && <p className="inline-notice">Psychology Q&amp;A is offline. The saved topic overviews are still available.</p>}
      {answer && <div className="psychology-answer" aria-live="polite"><strong>{answerIsOffline ? "Saved topic overview (offline)" : "Educational explanation"}</strong><p>{answer}</p></div>}
      {notice && <p className="inline-notice" role="alert">{notice}</p>}
      <form className="chat-composer" onSubmit={askQuestion}><input value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={1000} placeholder="Ask a general question about this topic..." aria-label={`Ask an educational question about ${selectedLesson.title}`} /><button type="submit" disabled={!question.trim() || loading || apiReady === null} aria-label="Ask about this psychology topic">{loading ? "…" : <Send size={17} />}</button></form>
    </section>}
  </section>;
}

function MySpacePage({ openPage, completed, goalsCount, journalCount }: { openPage: (page: Page) => void; completed: number; goalsCount: number; journalCount: number }) {
  const today = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(new Date());

  return <section className="page-content my-space-page">
    <header className="my-space-header">
      <div>
        <span className="section-kicker">MY PERSONAL HUB</span>
        <h1>Welcome back.</h1>
        <p>{today}. Take your time and choose what feels right.</p>
      </div>
      <button type="button" className="my-space-primary" onClick={() => openPage("Journal")}><PenLine size={16} /> Write today</button>
    </header>

    <div className="my-space-stats" aria-label="My Space summary">
      <button type="button" onClick={() => openPage("Journal")}><strong>{journalCount}</strong><span>{journalCount === 1 ? "journal entry" : "journal entries"}</span></button>
      <button type="button" onClick={() => openPage("Growth")}><strong>{goalsCount}</strong><span>{goalsCount === 1 ? "intentional goal" : "intentions"}</span></button>
      <button type="button" onClick={() => openPage("Growth")}><strong>{completed}</strong><span>small steps today</span></button>
    </div>

    <div className="resume-heading">
      <div><span className="section-kicker">PICK UP WHERE YOU LEFT OFF</span><h2>Your next gentle step</h2></div>
    </div>

    <div className="my-space-grid">
      <button className="my-space-card journal-space-card" onClick={() => openPage("Journal")}>
        <span className="my-space-card-icon"><PenLine size={22} /></span>
        <span className="my-space-card-copy"><span className="section-kicker">MY JOURNAL</span><strong>Write about your day</strong><small>{journalCount ? `${journalCount} ${journalCount === 1 ? "page" : "pages"} saved` : "Begin your first page"}</small></span>
        <span className="my-space-card-action">Open <ArrowRight size={16} /></span>
      </button>

      <button className="my-space-card growth-space-card" onClick={() => openPage("Growth")}>
        <span className="my-space-card-icon"><Target size={22} /></span>
        <span className="my-space-card-copy"><span className="section-kicker">MY GROWTH</span><strong>Continue a small step</strong><small>{completed ? `${completed} completed today` : "Choose one gentle action"}</small></span>
        <span className="my-space-card-action">Open <ArrowRight size={16} /></span>
      </button>

      <button className="my-space-card support-space-card" onClick={() => openPage("Support")}>
        <span className="my-space-card-icon"><HeartHandshake size={22} /></span>
        <span className="my-space-card-copy"><span className="section-kicker">SUPPORT & SAFETY</span><strong>Find support</strong><small>Read safety resources and next steps</small></span>
        <span className="my-space-card-action">Open <ArrowRight size={16} /></span>
      </button>
    </div>

    <button className="my-space-psychology" type="button" onClick={() => openPage("Psychology")}>
      <span className="my-space-card-icon"><Brain size={22} /></span>
      <span><span className="section-kicker">WELLBEING JOURNEY</span><strong>Explore psychology and growth</strong><small>Activities, learning, and personal reflections</small></span>
      <ArrowRight size={18} />
    </button>
  </section>;
}

function ProfilePage({
  profile,
  setProfile,
  profileNotice,
  onPhotoSelected,
}: {
  profile: UserProfile;
  setProfile: (update: (profile: UserProfile) => UserProfile) => void;
  profileNotice: string;
  onPhotoSelected: (file: File) => void;
}) {
  const photoInput = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio);
  const [savedNotice, setSavedNotice] = useState("");

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setSavedNotice("Enter a name before saving your profile.");
      return;
    }
    try {
      const nextProfile = { ...profile, name: cleanName, bio: bio.trim() };
      await api("/profile", "PUT", nextProfile);
      setProfile(() => nextProfile);
      setSavedNotice("Your profile details were saved to your account.");
    } catch (error) {
      setSavedNotice((error as Error).message);
    }
  }

  return <section className="page-content profile-page">
    <PageHeader kicker="YOUR SPACE" title="Your profile" description="Update your name, photo, and short introduction. Your profile is saved to your account." />
    <section className="profile-cover">
      <div className="profile-cover-art"><span>✦</span><span>✿</span><span>✧</span></div>
      <div className="profile-details">
        <ProfileAvatar name={profile.name} photo={profile.photo} className="profile-avatar" />
        <div><h2>{profile.name}</h2><p>{profile.bio || "Add a short introduction below."}</p></div>
        <button className="small-primary" type="button" onClick={() => photoInput.current?.click()}><Image size={15} /> Change photo</button>
      </div>
    </section>
    <form className="profile-edit-form" onSubmit={saveProfile}>
      <input ref={photoInput} className="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp,image/gif" aria-label="Choose profile photo from this device" onChange={(event) => { const file = event.target.files?.[0]; if (file) onPhotoSelected(file); event.target.value = ""; }} />
      <div className="profile-edit-heading"><span className="section-kicker">PROFILE DETAILS</span><span>Saved to your account</span></div>
      <label>Display name<input value={name} onChange={(event) => setName(event.target.value)} maxLength={60} required placeholder="Your name" /></label>
      <label>About you<textarea value={bio} onChange={(event) => setBio(event.target.value)} maxLength={160} rows={2} placeholder="A short introduction..." /></label>
      <div className="profile-edit-actions">
        {profile.photo && <button className="skip-button" type="button" onClick={async () => { const nextProfile = { ...profile, photo: null }; try { await api("/profile", "PUT", nextProfile); setProfile(() => nextProfile); setSavedNotice("Your profile photo was removed."); } catch (error) { setSavedNotice((error as Error).message); } }}>Remove photo</button>}
        <button className="small-primary" type="submit"><Check size={15} /> Save profile</button>
      </div>
      {(profileNotice || savedNotice) && <p className="inline-notice" role="status">{profileNotice || savedNotice}</p>}
    </form>
    <div className="privacy-note"><LockKeyhole size={15} /><span>Your profile is stored in the app database for this account.</span></div>
  </section>;
}

function JournalPage({ value, onChange, onSave, entries }: { value: string; onChange: (value: string) => void; onSave: (event: FormEvent<HTMLFormElement>) => void; entries: JournalEntry[] }) {
  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;
  const today = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(new Date());
  const prompts = [
    "What happened today, and how did it make me feel?",
    "One moment I want to remember is…",
    "Something I learned about myself today is…",
  ];

  return <section className="page-content journal-page">
    <PageHeader kicker="MY JOURNAL" title="Tell your story" description="Write about your day, your feelings, or a moment you want to remember. This space belongs only to you." />
    <div className="journal-layout">
      <form className="journal-composer" onSubmit={onSave}>
        <div className="journal-date"><span className="mini-icon blush"><PenLine size={17} /></span><div><strong>{today}</strong><small>A new page in your story</small></div></div>
        <textarea value={value} onChange={(event) => onChange(event.target.value)} placeholder="Today, I want to remember…" maxLength={4000} rows={11} />
        <div className="journal-composer-footer"><span>{wordCount} {wordCount === 1 ? "word" : "words"}</span><button className="primary-button" type="submit" disabled={!value.trim()}><PenLine size={16} /> Save to journal</button></div>
      </form>
      <aside className="journal-prompts">
        <span className="section-kicker">NEED A STARTING POINT?</span>
        <h2>Try a prompt</h2>
        {prompts.map((prompt) => <button type="button" key={prompt} onClick={() => onChange(value ? `${value.trim()}\n\n${prompt}` : `${prompt} `)}>{prompt}<ArrowRight size={15} /></button>)}
        <div className="privacy-note"><LockKeyhole size={15} /><span>Saved privately to your account.</span></div>
      </aside>
    </div>
    <div className="journal-entries">
      <div className="section-title-row"><div><span className="section-kicker">YOUR PAGES</span><h2>My Journal</h2></div><span className="count-badge">{entries.length} {entries.length === 1 ? "entry" : "entries"}</span></div>
      {entries.length ? entries.map((entry, index) => {
        const date = new Date(entry.created);
        const dateLabel = Number.isNaN(date.getTime()) ? "SAVED ENTRY" : new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(date);
        return <article className="journal-entry" key={`${entry.created}-${index}`}><span className="entry-date">{dateLabel}</span><p>{entry.body}</p></article>;
      }) : <div className="empty-state"><PenLine size={23} /><h3>Your first page is ready</h3><p>Write about one moment from today, even if it seems small.</p></div>}
    </div>
  </section>;
}

function GrowthPage({ goals, value, onChange, onAdd, completed }: { goals: string[]; value: string; onChange: (value: string) => void; onAdd: (event: FormEvent<HTMLFormElement>) => void; completed: number }) {
  return <section className="page-content">
    <PageHeader kicker="YOUR OWN PATH" title="Growth looks different for everyone" description="Notice the little things you’re trying. This isn’t a score, and there’s no schedule you need to keep." />
    <div className="growth-overview"><div className="growth-stat"><span className="mini-icon lavender"><CheckCircle2 size={18} /></span><strong>{completed}</strong><small>small steps today</small></div><div className="growth-stat"><span className="mini-icon blush"><Target size={18} /></span><strong>{goals.length}</strong><small>intentions you’re exploring</small></div><div className="growth-stat"><span className="mini-icon mint"><Leaf size={18} /></span><strong>At your pace</strong><small>no streaks, no pressure</small></div></div>
    <div className="goal-section"><div className="section-title-row"><div><span className="section-kicker">THINGS YOU’RE WORKING TOWARD</span><h2>Your intentions</h2></div></div><form className="goal-form" onSubmit={onAdd}><input value={value} onChange={(event) => onChange(event.target.value)} placeholder="Add a small goal or intention..." aria-label="New personal intention" /><button className="small-primary" type="submit" disabled={!value.trim()}><Plus size={16} /> Add intention</button></form><div className="goal-list">{goals.map((item, index) => <div className="goal-row" key={`${item}-${index}`}><span className="goal-icon"><Target size={17} /></span><span>{item}</span><span className="goal-status">IN PROGRESS</span></div>)}</div></div>
    <div className="gentle-card"><Sparkles size={18} /><p><strong>A gentle reminder</strong><br />Growth isn’t always visible from day to day. You get to define what progress means for you.</p></div>
  </section>;
}

function AIPage() {
  const [notice, setNotice] = useState("");
  const [value, setValue] = useState("");
  const [chat, setChat] = useState<{ from: "you" | "guide"; text: string }[]>([]);
  const [companionStyle, setCompanionStyle] = useState<CompanionStyle>("sister");
  const promptIdeas = ["Help me organize my thoughts", "Teach me about healthy boundaries", "Help me choose a small goal"];
  const selectedStyle = companionStyles.find((style) => style.id === companionStyle) ?? companionStyles[0];

  function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = value.trim();
    if (!text) return;
    const reply = isCrisisMessage(text)
      ? "I’m sorry you’re facing something this difficult. This chat can’t provide crisis support. Please contact local emergency services or a trusted person nearby now, and tell them clearly that you may not be safe. If you can, stay with someone you trust. I can’t contact help for you."
      : getOfflineCompanionReply(text, companionStyle);
    setChat((messages) => [
      ...messages,
      { from: "you", text },
      { from: "guide", text: reply },
    ]);
    setValue("");
    setNotice("");
  }

  return <section className="page-content">
    <PageHeader kicker="SUPPORTIVE CONVERSATION" title="Your companion" description="Use this space to reflect, organize your thoughts, or consider a small next step. It is not a therapist, clinician, or emergency service." />
    <div className="companion-picker">
      <div className="companion-picker-heading"><span className="section-kicker">CHOOSE A CONVERSATION STYLE</span><p>These styles shape the tone of the guided replies; they are not real people or replacements for people you trust.</p></div>
      <div className="companion-options">{companionStyles.map((style) => <button key={style.id} className={`companion-option ${companionStyle === style.id ? "active" : ""}`} onClick={() => setCompanionStyle(style.id)} aria-pressed={companionStyle === style.id}><span>{style.emoji}</span><strong>{style.name}</strong><small>{style.description}</small></button>)}</div>
    </div>
    <div className="ai-disclaimer"><span className="mini-icon lavender"><Sparkles size={17} /></span><p><strong>Guided reflection, not professional or crisis care.</strong><br />Replies are provided locally from simple reflection prompts; your messages are not sent to an AI service. For immediate danger, contact local emergency services or a trusted adult nearby.</p></div>
    <div className="chat-window" aria-live="polite">
      <div className="chat-companion-label"><span className="chat-avatar">{selectedStyle.emoji}</span><div><strong>{selectedStyle.name} style</strong><small>Guided replies · works offline</small></div></div>
      {!chat.length && <div className="chat-message guide-message"><span className="chat-avatar"><Sparkles size={17} /></span><p>Hi. I can listen and help you reflect. What would feel helpful to talk about?</p></div>}
      {chat.map((message, index) => <div className={`chat-message ${message.from === "you" ? "user-message" : "guide-message"}`} key={index}>{message.from === "guide" && <span className="chat-avatar"><Sparkles size={17} /></span>}<p>{message.text}</p></div>)}
      {!chat.length && <div className="suggested-prompts"><span>TRY A PROMPT</span>{promptIdeas.map((prompt) => <button key={prompt} onClick={() => setValue(prompt)}>{prompt} <ArrowRight size={13} /></button>)}</div>}
    </div>
    <form className="chat-composer" onSubmit={sendMessage}><input value={value} onChange={(event) => setValue(event.target.value)} maxLength={1200} placeholder="Share only what you’re comfortable sharing..." aria-label="Message your companion" /><button type="submit" disabled={!value.trim()} aria-label="Send message"><Send size={17} /></button></form>
    <button className="clear-chat" onClick={() => { setChat([]); setNotice("Conversation cleared from this page."); }}>Clear conversation</button>{notice && <span className="inline-notice" role="alert">{notice}</span>}
  </section>;
}

function SupportPage() {
  return <section className="page-content">
    <PageHeader kicker="YOU DESERVE SUPPORT" title="Find the kind of support that feels right" description="Reaching out can take many forms. Start with someone you trust, or explore locally verified options." />
    <div className="safety-banner"><ShieldCheck size={23} /><div><strong>If you or someone else may be in immediate danger</strong><p>Contact your local emergency services or a trusted person nearby now. This demo cannot contact anyone or provide crisis response.</p></div></div>
    <div className="support-options">
      <article className="support-option"><span className="support-option-icon blush"><HeartHandshake size={21} /></span><div><span className="section-kicker">SOMEONE YOU TRUST</span><h3>Talk with a trusted person</h3><p>A friend, family member, teacher, or another trusted adult may be a helpful first step.</p><button className="plain-link" onClick={() => navigator.clipboard?.writeText("I could use someone to talk to. Are you available?")}>Copy a message to share <ArrowRight size={14} /></button></div></article>
      <article className="support-option"><span className="support-option-icon lavender"><Compass size={21} /></span><div><span className="section-kicker">LOCAL SUPPORT</span><h3>Explore verified resources</h3><p>Support contacts depend on where you are. Add location-specific, reviewed contacts before this platform goes live.</p><span className="not-configured"><CircleHelp size={14} /> Resources not configured in this demo</span></div></article>
      <article className="support-option"><span className="support-option-icon mint"><ShieldCheck size={21} /></span><div><span className="section-kicker">SAFETY & PRIVACY</span><h3>Know what this demo can do</h3><p>No clinician directory, appointments, message delivery, or secure account is connected here.</p><span className="not-configured"><LockKeyhole size={14} /> Avoid entering sensitive information</span></div></article>
    </div>
  </section>;
}

function PageHeader({ kicker, title, description }: { kicker: string; title: string; description: string }) {
  return <div className="page-header"><span className="section-kicker">{kicker}</span><h1>{title}</h1><p>{description}</p></div>;
}

export default App;
