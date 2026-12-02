import { useEffect, useState, type FormEvent } from "react";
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
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  ThumbsUp,
  X,
  UserRound,
  Video,
} from "lucide-react";

type Page = "Home" | "Video" | "AI Assistant" | "Psychology" | "Profile" | "Journal" | "Growth" | "Support";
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
};

type CompanionStyle = "sister" | "mother" | "friend";

function isCrisisMessage(message: string) {
  return /\b(?:suicid(?:e|al)|kill myself|end my life|want to die|hurt myself|self[-\s]?harm|harm myself|can't stay safe|cannot stay safe|going to hurt someone)\b/i.test(message);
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

const initialPosts: FeedPost[] = [
  {
    id: 1,
    author: "Maya Chen",
    initials: "M",
    time: "2 hours ago",
    text: "A reminder I needed today: progress can be quiet. Sometimes showing up for yourself in one small way is more than enough. 🌱",
    category: "GENTLE REMINDER",
    tone: "post-art-mint",
    likes: 18,
    comments: ["This is exactly what I needed to hear today."],
    liked: false,
  },
  {
    id: 2,
    author: "Jordan Lee",
    initials: "J",
    time: "Yesterday",
    text: "Taking a few minutes to write down what I can control helped me feel a little more grounded. Sharing in case it helps someone else, too.",
    category: "COMMUNITY CHECK-IN",
    tone: "post-art-lavender",
    likes: 12,
    comments: [],
    liked: false,
  },
];

const feedStorageKey = "my-comeback-community-feed-v1";

function isFeedPost(value: unknown): value is FeedPost {
  if (typeof value !== "object" || value === null) return false;
  const post = value as Record<string, unknown>;
  return typeof post.id === "number"
    && typeof post.author === "string"
    && typeof post.initials === "string"
    && typeof post.time === "string"
    && typeof post.text === "string"
    && typeof post.category === "string"
    && typeof post.tone === "string"
    && typeof post.likes === "number"
    && Array.isArray(post.comments)
    && post.comments.every((comment) => typeof comment === "string")
    && typeof post.liked === "boolean";
}

function loadFeedPosts(): { posts: FeedPost[]; notice: string } {
  try {
    const saved = window.localStorage.getItem(feedStorageKey);
    if (!saved) return { posts: initialPosts, notice: "" };
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed) || !parsed.every(isFeedPost)) {
      throw new Error("Saved community posts have an invalid format.");
    }
    return { posts: parsed, notice: "" };
  } catch (error) {
    console.error("Unable to load saved community posts.", error);
    return { posts: initialPosts, notice: "Saved posts couldn’t be loaded. New posts may not be saved on this device." };
  }
}

const navigation: { name: Page; icon: typeof Home }[] = [
  { name: "Home", icon: Home },
  { name: "Video", icon: Video },
  { name: "AI Assistant", icon: Sparkles },
  { name: "Psychology", icon: Brain },
  { name: "Profile", icon: UserRound },
];

function App() {
  const [page, setPage] = useState<Page>("Home");
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [moodNote, setMoodNote] = useState("");
  const [moodSaved, setMoodSaved] = useState(false);
  const [activities, setActivities] = useState(initialActivities);
  const [quoteSaved, setQuoteSaved] = useState(false);
  const [journalText, setJournalText] = useState("");
  const [journalEntries, setJournalEntries] = useState<string[]>([]);
  const [goal, setGoal] = useState("");
  const [goals, setGoals] = useState<string[]>(["Make time to learn something new"]);
  const [search, setSearch] = useState("");
  const [savedFeedState] = useState(loadFeedPosts);
  const [feedPosts, setFeedPosts] = useState(savedFeedState.posts);
  const [postText, setPostText] = useState("");
  const [activeCommentPost, setActiveCommentPost] = useState<number | null>(null);
  const [commentText, setCommentText] = useState("");
  const [feedNotice, setFeedNotice] = useState(savedFeedState.notice);

  const completed = activities.filter((activity) => activity.done).length;

  useEffect(() => {
    try {
      window.localStorage.setItem(feedStorageKey, JSON.stringify(feedPosts));
    } catch (error) {
      console.error("Unable to save community posts on this device.", error);
      setFeedNotice("Your post couldn’t be saved on this device. Check your browser storage settings.");
    }
  }, [feedPosts]);

  function choosePage(nextPage: Page) {
    setPage(nextPage);
  }

  function saveMood(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedMood) return;
    setMoodSaved(true);
    setMoodNote("");
  }

  function resetMood() {
    setMoodSaved(false);
    setSelectedMood(null);
    setMoodNote("");
  }

  function saveJournal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!journalText.trim()) return;
    setJournalEntries((entries) => [journalText.trim(), ...entries]);
    setJournalText("");
  }

  function addGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!goal.trim()) return;
    setGoals((items) => [...items, goal.trim()]);
    setGoal("");
  }

  function addPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = postText.trim();
    if (!text) return;
    setFeedPosts((posts) => [{
      id: Date.now(),
      author: "Sarah Morgan",
      initials: "S",
      time: "Just now",
      text,
      category: "YOUR UPDATE",
      tone: "post-art-peach",
      likes: 0,
      comments: [],
      liked: false,
    }, ...posts]);
    setPostText("");
  }

  function addComment(event: FormEvent<HTMLFormElement>, postId: number) {
    event.preventDefault();
    const text = commentText.trim();
    if (!text) return;
    setFeedPosts((posts) => posts.map((post) => post.id === postId
      ? { ...post, comments: [...post.comments, text] }
      : post));
    setCommentText("");
  }

  function toggleLike(postId: number) {
    setFeedPosts((posts) => posts.map((post) => post.id === postId
      ? { ...post, liked: !post.liked, likes: post.likes + (post.liked ? -1 : 1) }
      : post));
  }

  const filteredLessons = lessons.filter((lesson) =>
    `${lesson.title} ${lesson.category}`.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => choosePage("Home")} aria-label="MY COMEBACK home">
          <span className="brand-mark"><Flower2 size={23} strokeWidth={1.8} /></span>
          <span className="brand-copy"><strong>my comeback</strong><small>YOUR STORY. YOUR GROWTH.</small></span>
        </button>
        <label className="global-search">
          <Search size={17} />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search..." aria-label="Search lessons and topics" />
          {search && <button className="clear-search" onClick={() => setSearch("")} aria-label="Clear search"><X size={14} /></button>}
        </label>
        <nav className="top-navigation" aria-label="Main navigation">
          {navigation.map(({ name, icon: Icon }) => (
            <button key={name} className={`top-nav-item ${page === name ? "active" : ""}`} onClick={() => choosePage(name)} aria-current={page === name ? "page" : undefined}>
              <Icon size={21} strokeWidth={1.9} /><span>{name}</span>
            </button>
          ))}
        </nav>
        <div className="topbar-actions">
          <button className="icon-button notification-button" aria-label="Notifications" onClick={() => choosePage("Support")}><Heart size={19} /><span /></button>
          <button className="profile-chip" onClick={() => choosePage("Profile")}><span className="avatar">S</span><span>Sarah</span><ChevronDown size={14} /></button>
        </div>
      </header>

      <div className="workspace">
        <aside className="left-rail">
          <button className="rail-profile" onClick={() => choosePage("Profile")}>
            <div className="avatar avatar-large">S</div>
            <span><strong>Sarah Morgan</strong><small>View your profile</small></span>
            <ChevronDown size={15} />
          </button>
          <div className="left-shortcuts">
            <button className={`nav-item ${page === "Journal" ? "active" : ""}`} onClick={() => choosePage("Journal")}><PenLine size={19} /><span>My reflections</span></button>
            <button className={`nav-item ${page === "Growth" ? "active" : ""}`} onClick={() => choosePage("Growth")}><Target size={19} /><span>My growth</span></button>
            <button className={`nav-item ${page === "Support" ? "active" : ""}`} onClick={() => choosePage("Support")}><HeartHandshake size={19} /><span>Support & safety</span></button>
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
              posts={feedPosts}
              postText={postText}
              setPostText={setPostText}
              addPost={addPost}
              toggleLike={toggleLike}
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
          {page === "Psychology" && <PsychologyPage lessons={filteredLessons} search={search} />}
          {page === "Journal" && <JournalPage value={journalText} onChange={setJournalText} onSave={saveJournal} entries={journalEntries} />}
          {page === "Growth" && <GrowthPage goals={goals} value={goal} onChange={setGoal} onAdd={addGoal} completed={completed} />}
          {page === "AI Assistant" && <AIPage />}
          {page === "Profile" && <ProfilePage openPage={choosePage} completed={completed} />}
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
  postText: string;
  setPostText: (text: string) => void;
  addPost: (event: FormEvent<HTMLFormElement>) => void;
  toggleLike: (postId: number) => void;
  activeCommentPost: number | null;
  setActiveCommentPost: (postId: number | null) => void;
  commentText: string;
  setCommentText: (text: string) => void;
  addComment: (event: FormEvent<HTMLFormElement>, postId: number) => void;
  feedNotice: string;
  setFeedNotice: (notice: string) => void;
};

function HomePage(props: HomePageProps) {
  const {
    selectedMood, setSelectedMood, moodNote, setMoodNote, moodSaved, resetMood, saveMood,
    activities, toggleActivity, completed, openPage, posts, postText, setPostText, addPost,
    toggleLike, activeCommentPost, setActiveCommentPost, commentText, setCommentText,
    addComment, feedNotice, setFeedNotice,
  } = props;
  return (
    <>
      <div className="feed-heading"><div><span className="section-kicker">YOUR COMMUNITY</span><h1>Home</h1></div><button className="icon-button feed-menu-button" aria-label="More home options"><MoreHorizontal size={22} /></button></div>
      <p className="feed-visibility-note"><LockKeyhole size={13} /> Demo feed: posts are saved only in this browser, not shared with other people.</p>

      <section className="stories-row" aria-label="Community stories">
        <button className="story-card create-story" onClick={() => openPage("Profile")}><span className="story-avatar"><Plus size={21} /></span><strong>Your story</strong><small>Share a small win</small></button>
        <button className="story-card story-one" onClick={() => openPage("Psychology")}><span className="story-avatar">M</span><strong>Maya</strong></button>
        <button className="story-card story-two" onClick={() => openPage("Video")}><span className="story-avatar">J</span><strong>Jordan</strong></button>
        <button className="story-card story-three" onClick={() => openPage("AI Assistant")}><span className="story-avatar">A</span><strong>Alex</strong></button>
      </section>

      <form className="feed-composer" onSubmit={addPost}>
        <div className="composer-topline"><span className="avatar">S</span><input value={postText} onChange={(event) => setPostText(event.target.value)} placeholder="What’s on your mind, Sarah?" aria-label="Write a community post" /></div>
        <div className="composer-actions"><button type="button" className="composer-action" onClick={() => setFeedNotice("Photo sharing isn’t available in this demo.")}><Image size={19} /><span>Photo</span></button><button type="button" className="composer-action" onClick={() => openPage("Video")}><Video size={19} /><span>Video</span></button><button className="post-button" type="submit" disabled={!postText.trim()}>Post</button></div>
        {feedNotice && <span className="inline-notice">{feedNotice}</span>}
      </form>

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

      {posts.map((post) => (
        <article className="feed-post" key={post.id}>
          <div className="post-header"><span className="avatar post-avatar">{post.initials}</span><div className="post-author"><strong>{post.author}</strong><span>{post.time} · <LockKeyhole size={11} /></span></div><button className="icon-button post-more" aria-label={`More options for ${post.author}'s post`}><MoreHorizontal size={20} /></button></div>
          <p className="post-copy">{post.text}</p>
          <div className={`post-art ${post.tone}`}><span className="post-category">{post.category}</span><span className="post-art-title">{post.category === "GENTLE REMINDER" ? "One small step is still a step." : post.category === "COMMUNITY CHECK-IN" ? "Make room for what you can control." : "A little progress, shared with care."}</span><span className="post-art-flower">✳</span></div>
          <div className="post-counts"><span><span className="like-dot"><Heart size={11} fill="currentColor" /></span>{post.likes} reactions</span><button onClick={() => setActiveCommentPost(activeCommentPost === post.id ? null : post.id)}>{post.comments.length} {post.comments.length === 1 ? "comment" : "comments"}</button></div>
          <div className="post-actions"><button className={post.liked ? "is-liked" : ""} onClick={() => toggleLike(post.id)} aria-pressed={post.liked}><ThumbsUp size={17} /> Like</button><button onClick={() => setActiveCommentPost(activeCommentPost === post.id ? null : post.id)}><MessageCircle size={17} /> Comment</button><button onClick={() => setFeedNotice("Sharing is not connected in this demo.")}><ArrowRight size={17} /> Share</button></div>
          {activeCommentPost === post.id && <div className="comments-area">{post.comments.map((comment, index) => <p className="comment-bubble" key={`${post.id}-${index}`}><strong>Community member</strong>{comment}</p>)}<form className="comment-form" onSubmit={(event) => addComment(event, post.id)}><span className="avatar">S</span><input value={commentText} onChange={(event) => setCommentText(event.target.value)} placeholder="Write a supportive comment..." aria-label="Write a comment" /><button type="submit" disabled={!commentText.trim()} aria-label="Post comment"><Send size={16} /></button></form></div>}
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

function PsychologyPage({ lessons: items, search }: { lessons: typeof lessons; search: string }) {
  const [selectedLesson, setSelectedLesson] = useState<(typeof lessons)[number] | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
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
    setQuestion("");
    try {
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
    <div className="library-banner"><div className="library-icon"><BookOpen size={23} /></div><div><strong>Learning theory, not assessing people.</strong><p>Choose a topic to read a short overview and ask general educational questions. Keep this separate from personal support; responses are AI-generated and should be checked against reliable sources.</p></div></div>
    {search && <p className="search-result-label">{items.length} {items.length === 1 ? "resource" : "resources"} match “{search}”</p>}
    {items.length ? <div className="library-grid">{items.map((lesson) => <article className="library-card" key={lesson.title}><div className={`library-art ${lesson.tint}`}><span>{lesson.icon}</span><span className="lesson-duration">{lesson.duration}</span></div><div className="library-card-body"><span className="section-kicker">{lesson.category}</span><h3>{lesson.title}</h3><p>{lesson.overview}</p><button className="plain-link" onClick={() => { setSelectedLesson(lesson); setAnswer(""); setNotice(""); setQuestion(""); }}>Study this topic <ArrowRight size={14} /></button></div></article>)}</div> : <div className="empty-state"><Search size={24} /><h3>No lessons found</h3><p>Try a different search term.</p></div>}
    {selectedLesson && <section className="psychology-study panel">
      <div className="section-title-row"><div><span className="section-kicker">{selectedLesson.category}</span><h2>{selectedLesson.title}</h2></div><button className="skip-button" type="button" onClick={() => { setSelectedLesson(null); setAnswer(""); setNotice(""); }}>Close topic</button></div>
      <p>{selectedLesson.overview}</p>
      <div className="ai-disclaimer"><span className="mini-icon lavender"><BookOpen size={17} /></span><p><strong>Educational Q&amp;A only</strong><br />Ask about concepts, research, or terminology in this topic. For personal concerns, talk with a trusted person or qualified professional; this tutor cannot assess individual situations.</p></div>
      {apiReady === false && <p className="inline-notice">Psychology Q&amp;A is offline until the backend is running and an OpenAI API key is configured privately.</p>}
      {answer && <div className="psychology-answer" aria-live="polite"><strong>Educational explanation</strong><p>{answer}</p></div>}
      {notice && <p className="inline-notice" role="alert">{notice}</p>}
      <form className="chat-composer" onSubmit={askQuestion}><input value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={1000} placeholder="Ask a general question about this topic..." aria-label={`Ask an educational question about ${selectedLesson.title}`} /><button type="submit" disabled={!question.trim() || loading || apiReady === false} aria-label="Ask about this psychology topic">{loading ? "…" : <Send size={17} />}</button></form>
    </section>}
  </section>;
}

function ProfilePage({ openPage, completed }: { openPage: (page: Page) => void; completed: number }) {
  return <section className="page-content profile-page">
    <PageHeader kicker="YOUR SPACE" title="Profile" description="A little overview of your journey, your way." />
    <section className="profile-cover">
      <div className="profile-cover-art"><span>✦</span><span>✿</span><span>✧</span></div>
      <div className="profile-details"><span className="avatar profile-avatar">S</span><div><h2>Sarah Morgan</h2><p>Taking things one step at a time.</p></div><button className="small-primary" onClick={() => openPage("Growth")}><PenLine size={15} /> Edit profile</button></div>
    </section>
    <div className="profile-stats"><div><strong>{completed}</strong><span>small steps today</span></div><div><strong>At your pace</strong><span>your journey, your rules</span></div><div><strong>Just for you</strong><span>private reflections</span></div></div>
    <section className="profile-shortcuts"><div className="section-title-row"><div><span className="section-kicker">YOUR TOOLS</span><h2>Pick up where you left off</h2></div></div>
      <button onClick={() => openPage("Journal")}><span className="shortcut-icon blush"><PenLine size={18} /></span><span><strong>My reflections</strong><small>Write something for yourself</small></span><ArrowRight size={17} /></button>
      <button onClick={() => openPage("Growth")}><span className="shortcut-icon lavender"><Target size={18} /></span><span><strong>My growth</strong><small>See your intentions and small steps</small></span><ArrowRight size={17} /></button>
      <button onClick={() => openPage("Support")}><span className="shortcut-icon mint"><HeartHandshake size={18} /></span><span><strong>Support & safety</strong><small>Find support that feels right</small></span><ArrowRight size={17} /></button>
    </section>
    <div className="privacy-note"><LockKeyhole size={15} /><span>This profile is a demo. It is not connected to an account or secure storage.</span></div>
  </section>;
}

function JournalPage({ value, onChange, onSave, entries }: { value: string; onChange: (value: string) => void; onSave: (event: FormEvent<HTMLFormElement>) => void; entries: string[] }) {
  return <section className="page-content">
    <PageHeader kicker="JUST FOR YOU" title="A little space to reflect" description="Write freely, or use a prompt to get started. Your entries stay in this browser session and are cleared when you refresh." />
    <div className="privacy-note prominent"><LockKeyhole size={16} /><span>Private demo only: this journal has no secure storage. Please don’t write anything sensitive or identifying.</span></div>
    <form className="journal-composer" onSubmit={onSave}><div className="composer-title"><span className="mini-icon blush"><PenLine size={17} /></span><div><strong>What’s on your mind?</strong><small>There’s no need to make it perfect.</small></div></div><textarea value={value} onChange={(event) => onChange(event.target.value)} placeholder="Start wherever you are..." rows={6} /><div className="prompt-chips"><span>Need a prompt?</span><button type="button" onClick={() => onChange("What made me feel supported today? ")}>What made me feel supported?</button><button type="button" onClick={() => onChange("One thing I appreciate about myself is… ")}>What do I appreciate about myself?</button></div><button className="primary-button" type="submit" disabled={!value.trim()}><PenLine size={16} /> Save reflection in this session</button></form>
    <div className="journal-entries"><h2>Your reflections <span>{entries.length}</span></h2>{entries.length ? entries.map((entry, index) => <article className="journal-entry" key={`${index}-${entry.slice(0, 12)}`}><span className="entry-date">JUST NOW · DEMO</span><p>{entry}</p></article>) : <div className="empty-state"><PenLine size={23} /><h3>Your page is open</h3><p>When you’re ready, you can leave a reflection here.</p></div>}</div>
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
  const [loading, setLoading] = useState(false);
  const [apiStatus, setApiStatus] = useState<"checking" | "ready" | "unconfigured" | "offline">("checking");
  const promptIdeas = ["Help me organize my thoughts", "Teach me about healthy boundaries", "Help me choose a small goal"];
  const selectedStyle = companionStyles.find((style) => style.id === companionStyle) ?? companionStyles[0];

  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then(async (response) => {
        if (!response.ok) throw new Error("The AI service is unavailable.");
        const status: unknown = await response.json();
        if (typeof status !== "object" || status === null || !("configured" in status)) {
          throw new Error("The AI service returned an invalid status.");
        }
        if (active) setApiStatus(status.configured === true ? "ready" : "unconfigured");
      })
      .catch(() => {
        if (active) setApiStatus("offline");
      });
    return () => { active = false; };
  }, []);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = value.trim();
    if (!text || loading) return;
    if (isCrisisMessage(text)) {
      setChat((messages) => [
        ...messages,
        { from: "you", text },
        { from: "guide", text: "I’m sorry you’re facing something this difficult. I’m an AI and can’t provide crisis support. Please contact local emergency services or a trusted adult/person nearby now, and tell them clearly that you may not be safe. If you can, stay with someone you trust. I can’t contact help for you." },
      ]);
      setValue("");
      setNotice("");
      return;
    }
    if (apiStatus !== "ready") return;
    const conversation = [...chat, { from: "you" as const, text }];
    setChat(conversation);
    setValue("");
    setNotice("");
    setLoading(true);
    try {
      const response = await fetch("/api/companion/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          style: companionStyle,
          messages: conversation.slice(-8).map((message) => ({
            role: message.from === "you" ? "user" : "assistant",
            content: message.text,
          })),
        }),
      });
      const result: unknown = await response.json();
      const reply = getApiReply(result);
      if (!response.ok || !reply) {
        const message = getApiError(result) ?? "The companion couldn’t respond. Please try again.";
        throw new Error(message);
      }
      setChat((messages) => [...messages, { from: "guide", text: reply }]);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The companion couldn’t respond. Please try again.");
      setValue(text);
      setChat((messages) => messages.slice(0, -1));
    } finally {
      setLoading(false);
    }
  }

  const availabilityMessage = apiStatus === "checking"
    ? "Checking the private AI service..."
    : apiStatus === "ready"
      ? "Messages are sent to OpenAI through this app’s server. They are not saved by this app. Don’t share sensitive details."
      : apiStatus === "unconfigured"
        ? "ChatGPT is not configured yet. Add an OpenAI API key to the server environment to enable replies."
        : "The AI backend is offline. Start the server and configure its private OpenAI API key to enable replies.";

  return <section className="page-content">
    <PageHeader kicker="SUPPORTIVE CONVERSATION" title="Your AI companion" description="Use this space to reflect, organize your thoughts, or consider a small next step. It is not a therapist, clinician, or emergency service." />
    <div className="companion-picker">
      <div className="companion-picker-heading"><span className="section-kicker">CHOOSE A CONVERSATION STYLE</span><p>These are AI styles, not real people or replacements for people you trust.</p></div>
      <div className="companion-options">{companionStyles.map((style) => <button key={style.id} className={`companion-option ${companionStyle === style.id ? "active" : ""}`} onClick={() => setCompanionStyle(style.id)} aria-pressed={companionStyle === style.id}><span>{style.emoji}</span><strong>{style.name}</strong><small>{style.description}</small></button>)}</div>
    </div>
    <div className="ai-disclaimer"><span className="mini-icon lavender"><Sparkles size={17} /></span><p><strong>AI companion, not professional or crisis care.</strong><br />{availabilityMessage} OpenAI processes requests under your API account’s data terms. For immediate danger, contact local emergency services or a trusted adult nearby.</p></div>
    <div className="chat-window" aria-live="polite">
      <div className="chat-companion-label"><span className="chat-avatar">{selectedStyle.emoji}</span><div><strong>{selectedStyle.name} style</strong><small>AI-generated supportive conversation</small></div></div>
      {!chat.length && <div className="chat-message guide-message"><span className="chat-avatar"><Sparkles size={17} /></span><p>Hi. I can listen and help you reflect. What would feel helpful to talk about?</p></div>}
      {chat.map((message, index) => <div className={`chat-message ${message.from === "you" ? "user-message" : "guide-message"}`} key={index}>{message.from === "guide" && <span className="chat-avatar"><Sparkles size={17} /></span>}<p>{message.text}</p></div>)}
      {loading && <div className="chat-message guide-message"><span className="chat-avatar"><Sparkles size={17} /></span><p>Thinking…</p></div>}
      {!chat.length && <div className="suggested-prompts"><span>TRY A PROMPT</span>{promptIdeas.map((prompt) => <button key={prompt} onClick={() => setValue(prompt)}>{prompt} <ArrowRight size={13} /></button>)}</div>}
    </div>
    <form className="chat-composer" onSubmit={sendMessage}><input value={value} onChange={(event) => setValue(event.target.value)} maxLength={1200} placeholder="Share only what you’re comfortable sending..." aria-label="Message the AI companion" /><button type="submit" disabled={!value.trim() || loading || (apiStatus !== "ready" && !isCrisisMessage(value))} aria-label="Send message">{loading ? "…" : <Send size={17} />}</button></form>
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
