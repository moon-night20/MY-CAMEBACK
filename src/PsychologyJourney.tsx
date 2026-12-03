import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  Brain,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Compass,
  Heart,
  HeartHandshake,
  Leaf,
  Lightbulb,
  LockKeyhole,
  Palette,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Users,
} from "lucide-react";

type PsychologyTab =
  | "overview"
  | "psychologists"
  | "plan"
  | "journey"
  | "learning"
  | "practice"
  | "reflections"
  | "safety";

type JourneyStatus = "in-progress" | "completed" | "skipped";

type JourneyActivity = {
  id: string;
  title: string;
  duration: string;
  description: string;
  why: string;
  instructions: string[];
  prompt: string;
};

type JourneyCategory = {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  icon: typeof Brain;
  color: string;
  interestTags: string[];
  activities: JourneyActivity[];
};

type ActivityRecord = {
  status: JourneyStatus;
  exploredAt: string;
  reflection?: string;
  feedback?: string;
};

type PersonalWin = {
  id: string;
  title: string;
  note: string;
  date: string;
  favorite: boolean;
};

type JourneyData = {
  savedIds: string[];
  records: Record<string, ActivityRecord>;
  wins: PersonalWin[];
  supportGoals: string[];
  weeklyReflection: Record<string, string>;
  interests: string[];
  personalizationEnabled: boolean;
};

const storageKey = (userId: string) => `my-comeback-psychology-journey-v1:${userId}`;

const interestOptions = [
  "Confidence",
  "Emotional education",
  "Communication",
  "Healthy friendships",
  "Relaxation",
  "Creativity",
  "Study skills",
  "Personal development",
];

const categories: JourneyCategory[] = [
  {
    id: "understand",
    title: "Understand Myself",
    shortTitle: "Self-understanding",
    description: "Explore emotions, needs, experiences, and strengths with curiosity—not as a test.",
    icon: Brain,
    color: "lavender",
    interestTags: ["Emotional education", "Personal development"],
    activities: [
      { id: "understand-feeling", title: "Name what I am feeling", duration: "2 minutes", description: "Pause and find a word for what is present for you right now.", why: "Naming a feeling can give you a little space to notice it without judging yourself.", instructions: ["Take a moment to notice what is happening in your body or thoughts.", "Choose one word that seems close, or use your own words.", "There is no right answer, and you can stop whenever you like."], prompt: "What might this feeling be asking me to notice?" },
      { id: "understand-need", title: "Notice what I need", duration: "3 minutes", description: "Consider what kind of support or care could help in this moment.", why: "Recognizing a need can help you choose a small next step or ask someone safe for support.", instructions: ["Think about what has been taking your attention.", "Ask yourself whether you might need rest, space, help, connection, or something else.", "Choose one gentle way to respond, if you want to."], prompt: "What would feel supportive for me right now?" },
      { id: "understand-strength", title: "Recognize my strengths", duration: "3 minutes", description: "Notice qualities and abilities that make you who you are.", why: "Everyday strengths count; they do not need to be extraordinary to matter.", instructions: ["Think of a recent moment when you kept going, helped someone, or tried something new.", "Name one quality you brought to that moment.", "If nothing comes to mind, consider a quality someone you trust appreciates in you."], prompt: "What is one quality I appreciate in myself?" },
      { id: "understand-stress", title: "Learn about everyday stress", duration: "4 minutes", description: "Explore how stress can affect thoughts, feelings, and the body.", why: "Understanding common stress responses can help you notice when you may need a pause or support.", instructions: ["Notice one way stress sometimes shows up for you.", "Remember that people respond to stress differently.", "Consider what usually helps you feel a little more supported."], prompt: "What is one early sign that I could use a break?" },
    ],
  },
  {
    id: "calm",
    title: "Find My Calm",
    shortTitle: "Calm",
    description: "Try flexible everyday ways to pause and settle. Skip anything that does not feel comfortable.",
    icon: Sun,
    color: "mint",
    interestTags: ["Relaxation", "Personal development"],
    activities: [
      { id: "calm-grounding", title: "Notice what is around me", duration: "2 minutes", description: "Gently bring attention to your surroundings in a way that feels comfortable.", why: "A brief sensory check-in may offer a moment to pause during an ordinary stressful day.", instructions: ["Look around and name a few things you can see.", "Notice a sound or a surface that feels comfortable.", "Keep your eyes open, breathe normally, and stop if this feels uncomfortable."], prompt: "What did I notice in my surroundings?" },
      { id: "calm-break", title: "Take a gentle pause", duration: "5 minutes", description: "Make a little room between yourself and a busy task.", why: "A flexible pause can help you check what you need before choosing what to do next.", instructions: ["Choose a comfortable place or a simple activity that feels restful.", "Step away from the task for a few minutes if you can.", "Return when you feel ready—or choose a different next step."], prompt: "What kind of pause felt right for me?" },
      { id: "calm-routine", title: "Imagine a restful evening", duration: "4 minutes", description: "Think about one small change that might make winding down more comfortable.", why: "Gentle routines can help create a transition into rest, but there is no one routine that works for everyone.", instructions: ["Think about what helps you feel comfortable in the evening.", "Choose one small, realistic idea to try when it suits you.", "Adapt or skip it based on your needs."], prompt: "What is one restful thing I might like to try?" },
    ],
  },
  {
    id: "connect",
    title: "Reconnect with People",
    shortTitle: "Connection",
    description: "Explore communication and supportive relationships without pressure to contact anyone.",
    icon: Users,
    color: "peach",
    interestTags: ["Communication", "Healthy friendships"],
    activities: [
      { id: "connect-support", title: "Think about asking for support", duration: "3 minutes", description: "Consider what you might want a trusted, safe person to know.", why: "A simple, clear request can make it easier to explain the kind of support you want.", instructions: ["Choose someone you currently consider safe and supportive—or skip this step.", "Try completing: “I’ve been feeling ___. Could you ___?”", "You can keep this as a private practice and do not need to send it."], prompt: "What kind of support would I like to ask for?" },
      { id: "connect-friendship", title: "Explore healthy friendship", duration: "4 minutes", description: "Reflect on what respect and care can look like between friends.", why: "Thinking about your values can help you recognize the qualities you want in relationships.", instructions: ["Consider what helps you feel listened to and respected.", "Think of one quality you value in a friendship.", "You never need to reconnect with someone who has made you feel unsafe."], prompt: "What quality helps me feel respected in a friendship?" },
      { id: "connect-needs", title: "Practice expressing a need", duration: "3 minutes", description: "Try putting a need into a clear sentence, just for yourself.", why: "Practicing words privately may help you decide how you want to communicate.", instructions: ["Pick a low-pressure example or imagine a situation.", "Try: “I feel ___. It would help me if ___.”", "You choose whether, when, or with whom to share it."], prompt: "What would I like someone to understand?" },
    ],
  },
  {
    id: "confidence",
    title: "Build My Confidence",
    shortTitle: "Confidence",
    description: "Explore self-respect, personal strengths, boundaries, and everyday decisions at your own pace.",
    icon: Heart,
    color: "rose",
    interestTags: ["Confidence", "Personal development"],
    activities: [
      { id: "confidence-strengths", title: "Recognize my personal strengths", duration: "3 minutes", description: "Take a little time to recognize qualities and abilities that make you who you are.", why: "Your strengths do not need to be extraordinary to matter.", instructions: ["Think of one small thing you handled recently.", "Name a quality or effort that helped you through it.", "If this feels difficult, you can skip it or return another time."], prompt: "What is one strength I would like to remember?" },
      { id: "confidence-boundary", title: "Learn about healthy boundaries", duration: "5 minutes", description: "Explore how boundaries communicate personal needs, limits, and choices.", why: "Understanding boundaries can help you think about what feels respectful and comfortable for you.", instructions: ["A boundary describes what you need or what you will choose to do.", "Try a sentence such as: “I’m not comfortable with that.”", "If setting a boundary could put you at risk, prioritize safety and seek trusted support."], prompt: "What is one boundary that helps me feel respected?" },
      { id: "confidence-decision", title: "Make one small decision", duration: "3 minutes", description: "Practice choosing between a couple of low-pressure options.", why: "Small choices can be a gentle way to notice your preferences.", instructions: ["Choose a simple decision that has no major consequences.", "Notice which option feels more suitable for you today.", "It is okay to change your mind when new information comes along."], prompt: "What helped me choose?" },
    ],
  },
  {
    id: "interests",
    title: "Rediscover My Interests",
    shortTitle: "Interests",
    description: "Make room for curiosity, creativity, and enjoyable activities beyond any one part of life.",
    icon: Palette,
    color: "yellow",
    interestTags: ["Creativity", "Personal development"],
    activities: [
      { id: "interests-create", title: "Make something just for fun", duration: "10 minutes", description: "Try a small creative activity without needing a finished result.", why: "Play and curiosity can be worthwhile even when you are simply exploring.", instructions: ["Pick something nearby: doodling, writing, music, or a simple craft.", "Give yourself a few minutes to experiment.", "There is no grade, audience, or need to finish."], prompt: "What part of making this did I enjoy, if any?" },
      { id: "interests-curiosity", title: "Follow a small curiosity", duration: "5 minutes", description: "Choose a topic or hobby you would enjoy learning a little about.", why: "Curiosity can be a gentle way to discover what interests you now.", instructions: ["Think of something you have wondered about recently.", "Find one safe, accessible way to explore it.", "Let yourself stop when you have had enough."], prompt: "What would I be curious to explore next?" },
      { id: "interests-nature", title: "Notice something in nature", duration: "5 minutes", description: "If it is safe and accessible, take a moment to notice something outdoors or nearby.", why: "A small change of scene can offer a pleasant moment of attention.", instructions: ["Choose a safe place, or look through a window or at a picture.", "Notice one color, shape, or sound.", "Skip this activity if going outside is not safe or comfortable."], prompt: "What small detail caught my attention?" },
    ],
  },
  {
    id: "skills",
    title: "Grow My Skills",
    shortTitle: "Skills",
    description: "Explore practical skills for learning, communication, problem-solving, and personal development.",
    icon: Compass,
    color: "blue",
    interestTags: ["Study skills", "Communication", "Personal development"],
    activities: [
      { id: "skills-study", title: "Choose a gentle study step", duration: "5 minutes", description: "Pick one small action that could make a learning task feel more manageable.", why: "Breaking a task into a first step can make it easier to begin.", instructions: ["Write down one thing you need to work on.", "Choose a first step small enough to try for five minutes.", "Rest or ask for help if you need to; this is not a test."], prompt: "What is my first small learning step?" },
      { id: "skills-problem", title: "Think through a small problem", duration: "4 minutes", description: "Practice looking at a low-stakes challenge one step at a time.", why: "A simple structure can help you see possible choices more clearly.", instructions: ["Describe the situation in one sentence.", "List one or two options available to you.", "Choose a next step, or decide to ask someone for support."], prompt: "What options did I notice?" },
      { id: "skills-goal", title: "Set a small personal goal", duration: "3 minutes", description: "Choose a flexible goal that matters to you.", why: "A goal can help you focus on one thing you want to explore, without needing a deadline.", instructions: ["Name something you would like to learn or try.", "Choose one action that feels realistic for you.", "You can adjust or drop the goal whenever you want."], prompt: "What is one small step I may want to try?" },
    ],
  },
  {
    id: "self-care",
    title: "Take Care of Myself",
    shortTitle: "Self-care",
    description: "Explore flexible routines for rest and everyday care—without rules about bodies, food, or appearance.",
    icon: Leaf,
    color: "mint",
    interestTags: ["Relaxation", "Personal development"],
    activities: [
      { id: "selfcare-rest", title: "Make room for rest", duration: "3 minutes", description: "Think of one small way you could allow yourself a comfortable pause.", why: "Rest is a human need; it does not have to be earned by completing everything.", instructions: ["Notice whether you have been doing a lot lately.", "If possible, choose a comfortable pause that fits your situation.", "Rest in whatever way feels accessible and safe for you."], prompt: "What would a kind pause look like today?" },
      { id: "selfcare-sleep", title: "Explore a comfortable bedtime routine", duration: "4 minutes", description: "Consider one gentle habit that may make your evening feel more settled.", why: "Simple, flexible routines can create a sense of transition toward rest.", instructions: ["Think about one thing that usually feels calming or comfortable.", "Choose a small version that fits your life right now.", "If it does not help, you can change it or leave it out."], prompt: "What might help me wind down in a way that feels right?" },
      { id: "selfcare-kindness", title: "Practice a kinder thought", duration: "2 minutes", description: "Try speaking to yourself with the patience you might offer someone you care about.", why: "A kind inner voice can make a difficult moment feel less isolating.", instructions: ["Notice a thought that feels harsh or pressuring.", "Ask what you might say to a friend in the same situation.", "Try offering yourself those words, even if they do not feel natural yet."], prompt: "What is one kind thing I can remind myself?" },
    ],
  },
];

const reflectionQuestions = [
  "What did I explore this week?",
  "Which activity felt useful, if any?",
  "What did I learn about myself?",
  "What would I like to explore next?",
  "What support would feel helpful?",
];

const tabItems: { id: PsychologyTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "psychologists", label: "Find a Psychologist" },
  { id: "plan", label: "My Support Plan" },
  { id: "journey", label: "Growth Journey" },
  { id: "learning", label: "My Learning" },
  { id: "practice", label: "Between-Session Practice" },
  { id: "reflections", label: "Reflections & Progress" },
  { id: "safety", label: "Support & Safety" },
];

const initialJourneyData: JourneyData = {
  savedIds: [],
  records: {},
  wins: [],
  supportGoals: [],
  weeklyReflection: {},
  interests: [],
  personalizationEnabled: false,
};

type PersistedJourneyData = Omit<JourneyData, "supportGoals"> & { supportGoals?: string[] };

function isJourneyData(value: unknown): value is PersistedJourneyData {
  if (typeof value !== "object" || value === null) return false;
  const data = value as Partial<JourneyData>;
  if (!Array.isArray(data.savedIds) || !data.savedIds.every((id) => typeof id === "string")) return false;
  if (typeof data.records !== "object" || data.records === null || Array.isArray(data.records)) return false;
  const validStatuses: JourneyStatus[] = ["in-progress", "completed", "skipped"];
  if (!Object.values(data.records).every((record) => typeof record === "object" && record !== null
    && validStatuses.includes(record.status)
    && typeof record.exploredAt === "string"
    && (record.reflection === undefined || typeof record.reflection === "string")
    && (record.feedback === undefined || typeof record.feedback === "string"))) return false;
  if (!Array.isArray(data.wins) || !data.wins.every((win) => typeof win === "object" && win !== null
    && typeof win.id === "string" && typeof win.title === "string" && typeof win.note === "string"
    && typeof win.date === "string" && Number.isFinite(Date.parse(win.date)) && typeof win.favorite === "boolean")) return false;
  if (data.supportGoals !== undefined && (!Array.isArray(data.supportGoals) || !data.supportGoals.every((goal) => typeof goal === "string"))) return false;
  if (typeof data.weeklyReflection !== "object" || data.weeklyReflection === null || Array.isArray(data.weeklyReflection)
    || !Object.values(data.weeklyReflection).every((answer) => typeof answer === "string")) return false;
  return Array.isArray(data.interests)
    && data.interests.every((interest) => typeof interest === "string")
    && typeof data.personalizationEnabled === "boolean";
}

function loadJourneyData(userId: string): { data: JourneyData; notice: string } {
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return { data: initialJourneyData, notice: "" };
    const parsed: unknown = JSON.parse(raw);
    if (!isJourneyData(parsed)) throw new Error("Saved journey data has an unexpected format.");
    return { data: { ...initialJourneyData, ...parsed, supportGoals: parsed.supportGoals ?? [] }, notice: "" };
  } catch (error) {
    console.error("Unable to load your saved Psychology journey on this device.", error);
    return {
      data: initialJourneyData,
      notice: "Saved journey data could not be loaded from this browser. You can continue, but older entries may not be available.",
    };
  }
}

function getActivity(activityId: string): { category: JourneyCategory; activity: JourneyActivity } | null {
  for (const category of categories) {
    const activity = category.activities.find((item) => item.id === activityId);
    if (activity) return { category, activity };
  }
  return null;
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(date));
}

export default function PsychologyJourney({ userId, learning, onOpenCompanion }: { userId: string; learning: ReactNode; onOpenCompanion: () => void }) {
  const [tab, setTab] = useState<PsychologyTab>("overview");
  const [loadedState] = useState(() => loadJourneyData(userId));
  const [data, setData] = useState(loadedState.data);
  const [notice, setNotice] = useState(loadedState.notice);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [activityReflection, setActivityReflection] = useState("");
  const [winTitle, setWinTitle] = useState("");
  const [winNote, setWinNote] = useState("");
  const [supportGoal, setSupportGoal] = useState("");
  const weekStart = new Date();
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey(userId), JSON.stringify(data));
    } catch (error) {
      console.error("Unable to save your Psychology journey on this device.", error);
      setNotice("Your changes could not be saved in this browser. Check available storage and avoid entering sensitive information.");
    }
  }, [data, userId]);

  const allActivities = useMemo(() => categories.flatMap((category) => category.activities.map((activity) => ({ category, activity }))), []);
  const selectedActivity = selectedActivityId ? getActivity(selectedActivityId) : null;
  const selectedCategoryData = categories.find((category) => category.id === selectedCategory) ?? null;
  const completedCount = Object.values(data.records).filter((record) => record.status === "completed").length;
  const savedActivities = data.savedIds.map(getActivity).filter((item): item is NonNullable<typeof item> => item !== null);
  const recentlyExplored = Object.entries(data.records)
    .sort(([, first], [, second]) => second.exploredAt.localeCompare(first.exploredAt))
    .slice(0, 3)
    .map(([id]) => getActivity(id))
    .filter((item): item is NonNullable<typeof item> => item !== null);
  const thisWeeksWins = data.wins.filter((win) => Date.parse(win.date) >= weekStart.getTime());
  const earlierWins = data.wins.filter((win) => Date.parse(win.date) < weekStart.getTime());
  const suggestedActivities = data.personalizationEnabled && data.interests.length
    ? allActivities.filter(({ category }) => data.interests.some((interest) => category.interestTags.includes(interest))).slice(0, 3)
    : allActivities.slice(0, 3);

  function updateRecord(id: string, update: Partial<ActivityRecord>, status?: JourneyStatus) {
    setData((current) => ({
      ...current,
      records: {
        ...current.records,
        [id]: {
          ...current.records[id],
          ...update,
          status: status ?? update.status ?? current.records[id]?.status ?? "in-progress",
          exploredAt: new Date().toISOString(),
        },
      },
    }));
  }

  function openActivity(id: string) {
    const found = getActivity(id);
    if (!found) return;
    setSelectedCategory(found.category.id);
    setSelectedActivityId(id);
    setActivityReflection(data.records[id]?.reflection ?? "");
    setTab("journey");
  }

  function toggleSaved(id: string) {
    setData((current) => ({
      ...current,
      savedIds: current.savedIds.includes(id)
        ? current.savedIds.filter((savedId) => savedId !== id)
        : [...current.savedIds, id],
    }));
  }

  function saveWin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = winTitle.trim();
    if (!title) return;
    setData((current) => ({
      ...current,
      wins: [{ id: `${Date.now()}-${Math.random()}`, title, note: winNote.trim(), date: new Date().toISOString(), favorite: false }, ...current.wins],
    }));
    setWinTitle("");
    setWinNote("");
    setNotice("Your little win was saved in this browser.");
  }

  function saveWeeklyReflection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("Your reflection was saved in this browser only. It has not been shared.");
  }

  function addSupportGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const goal = supportGoal.trim();
    if (!goal) return;
    setData((current) => ({ ...current, supportGoals: [goal, ...current.supportGoals] }));
    setSupportGoal("");
    setNotice("Personal note added. It is not a clinical recommendation.");
  }

  function resetJourney() {
    setData(initialJourneyData);
    setSelectedActivityId(null);
    setSelectedCategory(null);
    setActivityReflection("");
    setNotice("Your saved journey data was cleared from this browser.");
  }

  function renderWinCards(wins: PersonalWin[]) {
    return wins.map((win) => <article className="journey-win-card" key={win.id}><div><span className="activity-duration"><CalendarDays size={13} /> {formatDate(win.date)}</span><h3>{win.title}</h3>{win.note && <p>{win.note}</p>}</div><div><button type="button" className={`journey-save-icon ${win.favorite ? "saved" : ""}`} aria-label={win.favorite ? "Remove favorite" : "Favorite win"} aria-pressed={win.favorite} onClick={() => setData((current) => ({ ...current, wins: current.wins.map((item) => item.id === win.id ? { ...item, favorite: !item.favorite } : item) }))}><Star size={16} /></button><button type="button" className="journey-save-icon" aria-label="Delete win" onClick={() => setData((current) => ({ ...current, wins: current.wins.filter((item) => item.id !== win.id) }))}><Trash2 size={16} /></button></div></article>);
  }

  const pageHeading = tabItems.find((item) => item.id === tab)?.label ?? "Psychology";

  return (
    <section className="page-content psychology-hub">
      <header className="journey-page-header">
        <div>
          <span className="section-kicker">PSYCHOLOGY & PERSONAL GROWTH</span>
          <h1>{tab === "overview" ? "Your well-being matters." : pageHeading}</h1>
          <p>{tab === "overview"
            ? "Explore professional support, learn about yourself, and discover small steps that can support your personal growth."
            : "Small steps. Meaningful changes. Your own journey."}</p>
        </div>
        <span className="journey-header-icon"><HeartHandshake size={26} /></span>
      </header>

      <nav className="psychology-tabs" aria-label="Psychology sections" role="tablist">
        {tabItems.map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} className={tab === item.id ? "active" : ""} onClick={() => { setTab(item.id); setSelectedActivityId(null); }}>
            {item.label}
          </button>
        ))}
      </nav>

      <div className="journey-local-notice"><LockKeyhole size={15} /><span>This is a local demo, not a clinical service. Saved entries stay in this browser and are not encrypted; avoid sensitive details. They are not shared with a psychologist.</span></div>
      {notice && <p className="journey-notice" role="status">{notice}</p>}

      {tab === "overview" && (
        <div className="psychology-overview">
          <div className="journey-welcome-card">
            <div className="journey-welcome-icon"><Sparkles size={22} /></div>
            <div><span className="section-kicker">YOUR JOURNEY, YOUR CHOICE</span><h2>Small steps. Meaningful changes. Your own journey.</h2><p>Your journey belongs to you. Choose what you would like to explore. You can take a break, change direction, or skip any activity.</p></div>
            <button type="button" className="journey-primary-button" onClick={() => setTab("journey")}>Explore the journey <ArrowRight size={16} /></button>
          </div>
          <p className="journey-overview-copy">Everyone’s experience is different. You can explore resources that interest you, work with a qualified professional, and take things at your own pace.</p>
          <div className="psychology-overview-grid">
            {[
              { id: "psychologists" as const, title: "Find a Psychologist", text: "Learn what to consider when looking for qualified support.", icon: HeartHandshake, color: "rose" },
              { id: "plan" as const, title: "My Support Plan", text: "Keep personal goals and activities you may want to discuss.", icon: CheckCircle2, color: "lavender" },
              { id: "journey" as const, title: "My Healing & Growth Journey", text: "Explore optional activities in seven areas of everyday growth.", icon: Compass, color: "mint" },
              { id: "learning" as const, title: "My Learning", text: "Browse the existing psychology topics and learning materials.", icon: BookOpen, color: "yellow" },
              { id: "practice" as const, title: "Between-Session Practice", text: "Revisit saved activities at your own pace.", icon: Lightbulb, color: "peach" },
              { id: "reflections" as const, title: "My Reflections & Progress", text: "Record optional reflections and small wins without scores.", icon: Star, color: "blue" },
            ].map((card) => {
              const Icon = card.icon;
              return <button type="button" className="psychology-overview-card" key={card.id} onClick={() => { setTab(card.id); setSelectedActivityId(null); }}>
                <span className={`overview-card-icon ${card.color}`}><Icon size={20} /></span>
                <span><strong>{card.title}</strong><small>{card.text}</small></span>
                <ArrowRight size={16} />
              </button>;
            })}
          </div>
          <div className="journey-safety-note"><ShieldCheck size={18} /><p>Activities here are optional general-wellbeing ideas—not diagnosis or treatment. They have not been professionally reviewed for this demo.</p></div>
        </div>
      )}

      {tab === "journey" && (
        <div className="journey-section">
          {selectedActivity ? (
            <div className="activity-detail panel">
              <button type="button" className="journey-back-button" onClick={() => setSelectedActivityId(null)}><ArrowLeft size={15} /> Back to {selectedActivity.category.title}</button>
              <div className="activity-detail-heading"><span className={`overview-card-icon ${selectedActivity.category.color}`}><selectedActivity.category.icon size={22} /></span><div><span className="section-kicker">{selectedActivity.category.title.toUpperCase()}</span><h2>{selectedActivity.activity.title}</h2><span className="activity-duration"><Clock3 size={14} /> About {selectedActivity.activity.duration}</span></div></div>
              <div className="activity-detail-block"><h3>About this activity</h3><p>{selectedActivity.activity.description}</p></div>
              <div className="activity-detail-block"><h3>Why explore it?</h3><p>{selectedActivity.activity.why}</p></div>
              <div className="activity-detail-block"><h3>Try it if it feels right</h3><ol>{selectedActivity.activity.instructions.map((instruction) => <li key={instruction}>{instruction}</li>)}</ol></div>
              <label className="journey-field-label" htmlFor="activity-reflection">Optional reflection <span>Saved only in this browser; you can leave this blank.</span></label>
              <textarea id="activity-reflection" value={activityReflection} maxLength={500} onChange={(event) => setActivityReflection(event.target.value)} placeholder={selectedActivity.activity.prompt} rows={3} />
              <div className="activity-detail-actions">
                {!data.records[selectedActivity.activity.id] || data.records[selectedActivity.activity.id]?.status !== "in-progress"
                  ? <button type="button" className="journey-secondary-button" onClick={() => { updateRecord(selectedActivity.activity.id, { reflection: activityReflection.trim() || undefined }, "in-progress"); setNotice("Activity started. Pause or stop whenever you like."); }}>Start activity <ArrowRight size={15} /></button>
                  : <span className="activity-status in-progress">In progress · your pace</span>}
                <button type="button" className="journey-primary-button" onClick={() => { updateRecord(selectedActivity.activity.id, { reflection: activityReflection.trim() || undefined }, "completed"); setNotice("Activity marked complete. This is just a record of what you explored—not a measure of recovery."); }}>Mark as explored <Check size={15} /></button>
                <button type="button" className="journey-secondary-button" onClick={() => toggleSaved(selectedActivity.activity.id)}><Bookmark size={15} /> {data.savedIds.includes(selectedActivity.activity.id) ? "Saved" : "Save for later"}</button>
                <button type="button" className="journey-text-button" onClick={() => { updateRecord(selectedActivity.activity.id, {}, "skipped"); setSelectedActivityId(null); setNotice("Skipped—choose something else whenever you like."); }}>Skip this activity</button>
              </div>
              {data.records[selectedActivity.activity.id]?.status === "completed" && (
                <fieldset className="activity-feedback"><legend>How did you find this activity? (optional)</legend>
                  {["Helpful", "Okay", "Not useful today", "I would like to try something else"].map((feedback) => <button key={feedback} type="button" className={data.records[selectedActivity.activity.id]?.feedback === feedback ? "selected" : ""} onClick={() => updateRecord(selectedActivity.activity.id, { feedback })}>{feedback}</button>)}
                </fieldset>
              )}
            </div>
          ) : selectedCategoryData ? (
            <div className="journey-category-view">
              <button type="button" className="journey-back-button" onClick={() => setSelectedCategory(null)}><ArrowLeft size={15} /> All categories</button>
              <div className="journey-section-heading"><span className={`overview-card-icon ${selectedCategoryData.color}`}><selectedCategoryData.icon size={23} /></span><div><span className="section-kicker">EXPLORE AT YOUR OWN PACE</span><h2>{selectedCategoryData.title}</h2><p>{selectedCategoryData.description}</p></div></div>
              <div className="journey-activity-list">{selectedCategoryData.activities.map((activity) => {
                const status = data.records[activity.id]?.status;
                return <article className="journey-activity-card" key={activity.id}>
                  <div className="journey-activity-card-top"><span className="activity-duration"><Clock3 size={13} /> {activity.duration}</span>{status && <span className={`activity-status ${status}`}>{status === "in-progress" ? "In progress" : status === "completed" ? "Explored" : "Skipped"}</span>}</div>
                  <h3>{activity.title}</h3><p>{activity.description}</p>
                  <div><button type="button" className="plain-link" onClick={() => openActivity(activity.id)}>View activity <ArrowRight size={14} /></button>
                    <button type="button" className={`journey-save-icon ${data.savedIds.includes(activity.id) ? "saved" : ""}`} aria-label={data.savedIds.includes(activity.id) ? "Remove saved activity" : "Save activity"} aria-pressed={data.savedIds.includes(activity.id)} onClick={() => toggleSaved(activity.id)}><Bookmark size={16} /></button>
                  </div>
                </article>;
              })}</div>
            </div>
          ) : (
            <>
              <div className="journey-intro-card"><div><span className="section-kicker">MY HEALING & GROWTH JOURNEY</span><h2>There’s no need to figure everything out today.</h2><p>Explore one small step that feels right for you. You can take a break, change direction, or skip any activity.</p></div><div className="journey-progress-count"><strong>{completedCount}</strong><span>activities explored</span><small>No scores or streaks</small></div></div>
              <div className="journey-subsection-heading"><div><span className="section-kicker">CHOOSE WHAT YOU’D LIKE TO EXPLORE</span><h2>Seven paths, your pace</h2></div><button type="button" className="plain-link" onClick={() => setTab("reflections")}>My little wins <ArrowRight size={14} /></button></div>
              <div className="journey-category-grid">{categories.map((category) => {
                const Icon = category.icon;
                const categoryDone = category.activities.filter((activity) => data.records[activity.id]?.status === "completed").length;
                return <button type="button" className="journey-category-card" key={category.id} onClick={() => { setSelectedCategory(category.id); setSelectedActivityId(null); }}>
                  <span className={`overview-card-icon ${category.color}`}><Icon size={21} /></span><span className="category-card-copy"><strong>{category.title}</strong><small>{category.description}</small></span><span className="category-progress">{categoryDone}/{category.activities.length}</span><ArrowRight size={15} />
                </button>;
              })}</div>
              <section className="journey-panel panel">
                <div className="journey-subsection-heading"><div><span className="section-kicker">A GENTLE SUGGESTION</span><h2>{data.personalizationEnabled && data.interests.length ? "Picked from your interests" : "Try a small first step"}</h2></div></div>
                {data.personalizationEnabled && data.interests.length > 0 && <p className="journey-muted">Suggestions use only the interests you selected here. You can change or reset them below.</p>}
                <div className="journey-suggestions">{(suggestedActivities.length ? suggestedActivities : allActivities.slice(0, 3)).map(({ category, activity }) => <button type="button" key={activity.id} className="journey-suggestion-card" onClick={() => openActivity(activity.id)}><span className={`overview-card-icon ${category.color}`}><category.icon size={18} /></span><span><strong>{activity.title}</strong><small>{category.title} · {activity.duration}</small></span><ArrowRight size={15} /></button>)}</div>
                <div className="journey-companion-link"><p>Want to talk through a general goal? The companion opens separately; your saved activities and reflections are not sent with you.</p><button type="button" className="journey-secondary-button" onClick={onOpenCompanion}>Open the companion <ArrowRight size={15} /></button></div>
              </section>
              <section className="journey-panel panel"><div className="journey-subsection-heading"><div><span className="section-kicker">MAKE IT YOURS</span><h2>Choose interests for suggestions</h2></div></div>
                <p className="journey-muted">Optional. These selections stay in this browser and are only used to suggest activities. We do not infer conditions or use journal/chat content.</p>
                <div className="journey-interest-list">{interestOptions.map((interest) => <label key={interest}><input type="checkbox" checked={data.interests.includes(interest)} onChange={(event) => setData((current) => ({ ...current, interests: event.target.checked ? [...current.interests, interest] : current.interests.filter((item) => item !== interest) }))} />{interest}</label>)}</div>
                <div className="journey-personalization-actions"><label><input type="checkbox" checked={data.personalizationEnabled} onChange={(event) => setData((current) => ({ ...current, personalizationEnabled: event.target.checked }))} /> Use my interests for activity suggestions</label><button type="button" className="journey-text-button" onClick={() => setData((current) => ({ ...current, interests: [], personalizationEnabled: false }))}>Reset interests</button></div>
              </section>
              <div className="journey-two-column">
                <section className="journey-panel panel"><div className="journey-subsection-heading"><div><span className="section-kicker">RECENTLY EXPLORED</span><h2>Your recent activities</h2></div></div>
                  {recentlyExplored.length ? recentlyExplored.map((item) => item && <button type="button" className="journey-compact-row" key={item.activity.id} onClick={() => openActivity(item.activity.id)}><span><strong>{item.activity.title}</strong><small>{item.category.title}</small></span><ArrowRight size={14} /></button>) : <p className="journey-empty-copy">When you explore an activity, you can find it here again. No rush.</p>}
                </section>
                <section className="journey-panel panel"><div className="journey-subsection-heading"><div><span className="section-kicker">SAVED FOR LATER</span><h2>Activities you saved</h2></div></div>
                  {savedActivities.length ? savedActivities.slice(0, 3).map((item) => item && <button type="button" className="journey-compact-row" key={item.activity.id} onClick={() => openActivity(item.activity.id)}><span><strong>{item.activity.title}</strong><small>{item.category.title}</small></span><ArrowRight size={14} /></button>) : <p className="journey-empty-copy">Save an activity to keep it handy for another time.</p>}
                </section>
              </div>
              <button type="button" className="journey-text-button" onClick={() => setTab("reflections")}>Add a little win or weekly reflection <ArrowRight size={14} /></button>
            </>
          )}
        </div>
      )}

      {tab === "psychologists" && <section className="journey-panel panel"><div className="journey-section-heading"><span className="overview-card-icon rose"><HeartHandshake size={22} /></span><div><span className="section-kicker">PROFESSIONAL SUPPORT</span><h2>Finding a psychologist</h2><p>This demo does not connect to a directory, verify credentials, or book appointments.</p></div></div><div className="journey-safety-note"><ShieldCheck size={18} /><p>When exploring support, consider a qualified, licensed professional in your area. You can ask about their qualifications, approach, confidentiality, fees, and experience working with your concerns. If you are under 18, involve a trusted adult when safe and follow local consent and safeguarding requirements.</p></div><p className="journey-muted">If you may be in immediate danger, contact local emergency services or a trusted person nearby. Location-specific services are not configured here.</p></section>}

      {tab === "plan" && <section className="journey-panel panel"><div className="journey-section-heading"><span className="overview-card-icon lavender"><CheckCircle2 size={22} /></span><div><span className="section-kicker">PERSONAL NOTES ONLY</span><h2>My Support Plan</h2><p>This demo has no psychologist accounts or assigned professional. Keep general goals you may want to discuss with a qualified professional.</p></div></div><div className="journey-safety-note"><ShieldCheck size={18} /><p>These are your personal notes—not clinical recommendations or a treatment plan. A professional recommendation cannot be created or verified in this app.</p></div><form className="support-goal-form" onSubmit={addSupportGoal}><label htmlFor="support-goal">A personal goal or topic I may want to discuss</label><div><input id="support-goal" value={supportGoal} maxLength={140} onChange={(event) => setSupportGoal(event.target.value)} placeholder="For example, communicating my needs" /><button type="submit" className="journey-primary-button" disabled={!supportGoal.trim()}><Plus size={15} /> Add note</button></div></form>{data.supportGoals.length > 0 && <div className="journey-goal-list">{data.supportGoals.map((goal, index) => <div key={`${goal}-${index}`}><span>{goal}</span><button type="button" className="journey-save-icon" aria-label={`Delete ${goal}`} onClick={() => setData((current) => ({ ...current, supportGoals: current.supportGoals.filter((_, itemIndex) => itemIndex !== index) }))}><Trash2 size={15} /></button></div>)}</div>}<div className="support-plan-actions"><button type="button" className="journey-primary-button" onClick={() => setTab("journey")}>Explore general activities <ArrowRight size={15} /></button><button type="button" className="journey-secondary-button" onClick={() => setTab("reflections")}>Write a weekly reflection <ArrowRight size={15} /></button></div></section>}

      {tab === "learning" && <div className="journey-learning">{learning}</div>}

      {tab === "practice" && <section className="journey-panel panel"><div className="journey-section-heading"><span className="overview-card-icon peach"><Lightbulb size={22} /></span><div><span className="section-kicker">OPTIONAL GENERAL WELLNESS</span><h2>Between-Session Practice</h2><p>Revisit activities you saved or explored. Nothing here is labeled as recommended by a psychologist because this demo has no professional accounts.</p></div></div><div className="journey-practice-list">{savedActivities.length || recentlyExplored.length ? [...savedActivities, ...recentlyExplored.filter((recent) => recent && !data.savedIds.includes(recent.activity.id))].map((item) => item && <article className="journey-activity-card" key={item.activity.id}><span className="section-kicker">{data.savedIds.includes(item.activity.id) ? "SAVED FOR LATER" : "PREVIOUSLY EXPLORED"} · NOT A CLINICAL RECOMMENDATION</span><h3>{item.activity.title}</h3><p>{item.category.title} · {item.activity.duration}</p><button type="button" className="plain-link" onClick={() => openActivity(item.activity.id)}>Open activity <ArrowRight size={14} /></button></article>) : <div className="journey-empty-state"><Bookmark size={22} /><h3>No activities saved yet</h3><p>Browse the growth journey and save or explore anything you might like to revisit. It is always optional.</p><button type="button" className="journey-primary-button" onClick={() => setTab("journey")}>Browse activities <ArrowRight size={15} /></button></div>}</div></section>}

      {tab === "reflections" && <div className="journey-reflections">
        <section className="journey-panel panel"><div className="journey-section-heading"><span className="overview-card-icon yellow"><Star size={22} /></span><div><span className="section-kicker">MY LITTLE WINS</span><h2>Every small step deserves recognition.</h2><p>Look at the little things you explored. No scores, comparisons, or expectations.</p></div></div>
          <form className="journey-win-form" onSubmit={saveWin}><label htmlFor="journey-win-title">Add a personal win</label><input id="journey-win-title" value={winTitle} maxLength={100} onChange={(event) => setWinTitle(event.target.value)} placeholder="I made time for something I enjoy..." required /><textarea value={winNote} maxLength={300} onChange={(event) => setWinNote(event.target.value)} placeholder="Optional note (saved in this browser)" rows={2} /><button type="submit" className="journey-primary-button" disabled={!winTitle.trim()}><Plus size={15} /> Save my little win</button></form>
          {data.wins.length ? <div className="journey-wins-list"><h3 className="journey-list-heading">This week</h3>{thisWeeksWins.length ? renderWinCards(thisWeeksWins) : <p className="journey-empty-copy">No wins saved for this week. You can add one if you want—there is no expectation to do so.</p>}{earlierWins.length > 0 && <><h3 className="journey-list-heading">Earlier wins</h3>{renderWinCards(earlierWins)}</>}</div> : <p className="journey-empty-copy">There is nothing you need to add. If you want, you can record a small moment that mattered to you.</p>}
          <p className="journey-reminder">“You don’t have to do everything today. Your efforts matter, even when they are small.”</p>
        </section>
        <section className="journey-panel panel"><div className="journey-section-heading"><span className="overview-card-icon lavender"><BookOpen size={22} /></span><div><span className="section-kicker">MY WEEKLY REFLECTION</span><h2>A moment to check in</h2><p>Answer any question you like, or skip them all. Your answers are only saved in this browser and are not shared.</p></div></div>
          <form className="journey-reflection-form" onSubmit={saveWeeklyReflection}>{reflectionQuestions.map((question) => <label key={question}>{question}<textarea rows={2} value={data.weeklyReflection[question] ?? ""} maxLength={400} onChange={(event) => setData((current) => ({ ...current, weeklyReflection: { ...current.weeklyReflection, [question]: event.target.value } }))} placeholder="Optional—leave blank to skip" /></label>)}<button type="submit" className="journey-primary-button"><Check size={15} /> Save reflection</button></form>
        </section>
        <section className="journey-panel panel journey-data-controls"><h3>Manage saved journey data</h3><p>Clear locally saved activities, interests, wins, and weekly reflections from this browser.</p><button type="button" className="journey-text-button" onClick={resetJourney}>Clear all journey data</button></section>
      </div>}

      {tab === "safety" && <section className="journey-panel panel"><div className="journey-section-heading"><span className="overview-card-icon rose"><ShieldCheck size={22} /></span><div><span className="section-kicker">SUPPORT & SAFETY</span><h2>You deserve support that feels safe.</h2><p>These optional activities are not therapy, diagnosis, medical advice, or crisis support.</p></div></div><div className="journey-safety-list"><article><h3>For immediate danger</h3><p>Contact local emergency services or a trusted person nearby now. This app cannot contact help or monitor your safety.</p></article><article><h3>For personal support</h3><p>Consider speaking with a qualified professional or a trusted person. No provider directory or appointment service is connected here.</p></article><article><h3>For your privacy</h3><p>Journey information is saved in this browser’s local storage and is not encrypted. Anyone with access to this browser profile may be able to view it. Avoid entering sensitive details and clear saved data when needed.</p></article><article><h3>For younger users</h3><p>This demo does not provide age verification, guardian consent, professional oversight, or safeguarding workflows. It is not ready for public use by minors.</p></article></div></section>}

      <footer className="journey-footer"><span><LockKeyhole size={14} /> Saved only on this device—not shared or encrypted</span><button type="button" onClick={() => setTab("safety")}>Privacy & safety details <ArrowRight size={13} /></button></footer>
    </section>
  );
}
