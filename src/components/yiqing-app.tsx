"use client";

/* eslint-disable @next/next/no-img-element */

import {
  Bookmark,
  Camera,
  ChevronLeft,
  ChevronRight,
  Gift,
  Heart,
  LogIn,
  LogOut,
  MessageCircle,
  Package,
  PenLine,
  PlusCircle,
  RefreshCw,
  Repeat2,
  Send,
  Sparkles,
  Store,
  Upload,
  User,
  Wand2,
  X,
} from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  buildDemoMe,
  defaultDemoUser,
  demoRecommendations,
  initialDemoNotes,
} from "@/lib/demo-data";
import type {
  MeResponse,
  MemoryNote,
  NoteComment,
  RecommendationItem,
  UserSummary,
} from "@/lib/types";

type Tab = "market" | "publish" | "me";
type AiState = "idle" | "loading" | "ready" | "blocked";
type PublishMode = "manual" | "ai";
type AuthMode = "login" | "register";
type DemoAccount = UserSummary & { password: string };

const categories = ["胶片相机", "腕表", "茶器", "旧书", "饰品", "玩具", "未分类"];
const demoStorageKey = "yiqingji-demo-notes-v1";
const authUsersKey = "yiqingji-auth-users-v1";
const authSessionKey = "yiqingji-auth-session-v1";

const emptyPublish = {
  itemName: "",
  category: "未分类",
  condition: "",
  title: "",
  story: "",
  copy: "",
  imageUrl: "",
};

export function YiqingApp() {
  const [activeTab, setActiveTab] = useState<Tab>("market");
  const [demoMode, setDemoMode] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [currentUser, setCurrentUser] = useState<UserSummary | null>(null);
  const [authForm, setAuthForm] = useState({
    handle: "",
    name: "",
    password: "",
  });
  const [notes, setNotes] = useState<MemoryNote[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedNote, setSelectedNote] = useState<MemoryNote | null>(null);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const [commentText, setCommentText] = useState("");
  const [replyTarget, setReplyTarget] = useState<NoteComment | null>(null);
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [showRecommendations, setShowRecommendations] = useState(false);
  const [aiState, setAiState] = useState<AiState>("idle");
  const [aiMessage, setAiMessage] = useState("");
  const [publishMode, setPublishMode] = useState<PublishMode>("manual");
  const [publishing, setPublishing] = useState(false);
  const [publishForm, setPublishForm] = useState(emptyPublish);
  const [uploadPreview, setUploadPreview] = useState("");
  const [uploading, setUploading] = useState(false);
  const dwellTimer = useRef<number | null>(null);

  const activeNote = selectedNote ?? notes[activeIndex] ?? null;

  async function loadMe() {
    if (demoMode) {
      setMe(buildDemoMe(notes, currentUser ?? defaultDemoUser));
      return;
    }

    const response = await fetch("/api/me");
    if (response.ok) {
      setMe((await response.json()) as MeResponse);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      const publicDemo = isPublicDemoHost();
      const sessionUser = readSessionUser();
      if (publicDemo) {
        await Promise.resolve();
        const saved = window.localStorage.getItem(demoStorageKey);
        const demoNotes = saved
          ? (JSON.parse(saved) as MemoryNote[])
          : initialDemoNotes;

        if (!cancelled) {
          setDemoMode(true);
          setCurrentUser(sessionUser);
          setNotes(demoNotes);
          setMe(sessionUser ? buildDemoMe(demoNotes, sessionUser) : null);
          setLoading(false);
        }
        return;
      }

      const [notesResponse, meResponse] = await Promise.all([
        fetch("/api/notes"),
        fetch("/api/me"),
      ]);
      const notesData = (await notesResponse.json()) as { notes: MemoryNote[] };
      const meData = meResponse.ok ? ((await meResponse.json()) as MeResponse) : null;

      if (!cancelled) {
        setCurrentUser(sessionUser);
        setNotes(notesData.notes);
        setMe(meData);
        setLoading(false);
      }
    }

    boot();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!demoMode || loading) {
      return;
    }

    window.localStorage.setItem(demoStorageKey, JSON.stringify(notes));
  }, [demoMode, loading, notes]);

  useEffect(() => {
    if (!activeNote) {
      return;
    }

    if (dwellTimer.current) {
      window.clearTimeout(dwellTimer.current);
    }

    dwellTimer.current = window.setTimeout(async () => {
      if (demoMode) {
        const matches = demoRecommendations.filter(
          (item) => item.category === activeNote.item.category,
        );
        if (matches.length > 0) {
          setRecommendations(matches);
          setShowRecommendations(true);
        }
        return;
      }

      const response = await fetch("/api/events/dwell", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          noteId: activeNote.id,
          itemCategory: activeNote.item.category,
          durationMs: 8000,
        }),
      });
      const data = (await response.json()) as {
        triggeredRecommendation: boolean;
        recommendations: RecommendationItem[];
      };
      if (data.triggeredRecommendation && data.recommendations.length > 0) {
        setRecommendations(data.recommendations);
        setShowRecommendations(true);
      }
    }, 8000);

    return () => {
      if (dwellTimer.current) {
        window.clearTimeout(dwellTimer.current);
      }
    };
  }, [activeNote, demoMode]);

  function flash(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2200);
  }

  function updateNote(id: string, updater: (note: MemoryNote) => MemoryNote) {
    setNotes((current) => current.map((note) => (note.id === id ? updater(note) : note)));
    setSelectedNote((current) => (current?.id === id ? updater(current) : current));
  }

  function commitDemoNotes(nextNotes: MemoryNote[], selectedId?: string) {
    setNotes(nextNotes);
    setMe(buildDemoMe(nextNotes, currentUser ?? defaultDemoUser));
    if (selectedId) {
      setSelectedNote(nextNotes.find((note) => note.id === selectedId) ?? null);
    }
  }

  function handleAuth(event: FormEvent) {
    event.preventDefault();
    const handle = normalizeHandle(authForm.handle);
    const password = authForm.password.trim();
    const name = authForm.name.trim();

    if (!handle || !password || (authMode === "register" && !name)) {
      flash("请填写完整账号信息");
      return;
    }

    const accounts = readAccounts();
    if (authMode === "login") {
      const account = accounts.find(
        (candidate) =>
          candidate.handle === handle && candidate.password === password,
      );
      if (!account) {
        flash("账号或密码不正确");
        return;
      }
      signIn(account);
      return;
    }

    if (accounts.some((account) => account.handle === handle)) {
      flash("这个账号名已被使用");
      return;
    }

    const account: DemoAccount = {
      id: `user-${handle}`,
      name,
      handle,
      password,
      bio: "刚来到忆青集，正在整理自己的旧物故事。",
      avatarUrl: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(name)}`,
    };
    writeAccounts([...accounts, account]);
    signIn(account);
  }

  function signIn(account: DemoAccount | UserSummary) {
    const user = stripPassword(account);
    writeSessionUser(user);
    setCurrentUser(user);
    setMe(demoMode ? buildDemoMe(notes, user) : me);
    setAuthForm({ handle: "", name: "", password: "" });
    flash(`欢迎回来，${user.name}`);
  }

  function signOut() {
    window.localStorage.removeItem(authSessionKey);
    setCurrentUser(null);
    setMe(null);
    setSelectedNote(null);
    setActiveTab("market");
    flash("已退出登录");
  }

  async function openNoteById(noteId: string) {
    setReplyTarget(null);
    const cached = notes.find((note) => note.id === noteId);
    if (cached) {
      setSelectedNote(cached);
      return;
    }

    const response = await fetch(`/api/notes/${noteId}`);
    if (!response.ok) {
      flash("这条笔记暂时无法打开");
      return;
    }

    const data = (await response.json()) as { note: MemoryNote };
    setSelectedNote(data.note);
  }

  async function toggleLike(note: MemoryNote) {
    if (demoMode) {
      const nextNotes = notes.map((current) => {
        if (current.id !== note.id) {
          return current;
        }
        const likedByMe = !current.likedByMe;
        return {
          ...current,
          likedByMe,
          likeCount: Math.max(0, current.likeCount + (likedByMe ? 1 : -1)),
        };
      });
      commitDemoNotes(nextNotes, selectedNote?.id);
      return;
    }

    const response = await fetch(`/api/notes/${note.id}/like`, { method: "POST" });
    const data = (await response.json()) as { liked: boolean; likeCount: number };
    updateNote(note.id, (current) => ({
      ...current,
      likedByMe: data.liked,
      likeCount: data.likeCount,
    }));
    loadMe();
  }

  async function toggleFavorite(note: MemoryNote) {
    if (demoMode) {
      const nextNotes = notes.map((current) => {
        if (current.id !== note.id) {
          return current;
        }
        const favoritedByMe = !current.favoritedByMe;
        return {
          ...current,
          favoritedByMe,
          favoriteCount: Math.max(
            0,
            current.favoriteCount + (favoritedByMe ? 1 : -1),
          ),
        };
      });
      commitDemoNotes(nextNotes, selectedNote?.id);
      return;
    }

    const response = await fetch(`/api/notes/${note.id}/favorite`, { method: "POST" });
    const data = (await response.json()) as { favorited: boolean; favoriteCount: number };
    updateNote(note.id, (current) => ({
      ...current,
      favoritedByMe: data.favorited,
      favoriteCount: data.favoriteCount,
    }));
    loadMe();
  }

  async function submitComment(event: FormEvent) {
    event.preventDefault();
    if (!selectedNote || !commentText.trim()) {
      return;
    }

    if (demoMode) {
      if (!currentUser) {
        flash("请先登录");
        return;
      }
      const comment: NoteComment = {
        id: `comment-${Date.now()}`,
        parentId: replyTarget?.id ?? null,
        body: commentText.trim(),
        createdAt: new Date().toISOString(),
        author: currentUser,
      };
      const nextNotes = notes.map((note) =>
        note.id === selectedNote.id
          ? { ...note, comments: [...note.comments, comment] }
          : note,
      );
      commitDemoNotes(nextNotes, selectedNote.id);
      setCommentText("");
      setReplyTarget(null);
      return;
    }

    const response = await fetch(`/api/notes/${selectedNote.id}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: commentText, parentId: replyTarget?.id }),
    });
    const data = (await response.json()) as { comment: NoteComment };
    updateNote(selectedNote.id, (note) => ({
      ...note,
      comments: [data.comment, ...note.comments],
    }));
    setCommentText("");
    setReplyTarget(null);
  }

  async function uploadFile(file: File) {
    setUploading(true);
    const localPreview = URL.createObjectURL(file);
    setUploadPreview(localPreview);
    if (demoMode) {
      const dataUrl = await fileToDataUrl(file);
      setPublishForm((form) => ({ ...form, imageUrl: dataUrl }));
      setUploading(false);
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    const response = await fetch("/api/upload", { method: "POST", body: formData });
    const data = (await response.json()) as { url?: string; error?: string };
    setUploading(false);
    if (data.url) {
      setPublishForm((form) => ({ ...form, imageUrl: data.url! }));
    } else {
      flash(data.error ?? "图片上传失败");
    }
  }

  async function requestAiDraft() {
    setAiState("loading");
    if (demoMode) {
      if (!publishForm.imageUrl) {
        setAiState("blocked");
        setAiMessage("请先上传物件图片，再让 AI 生成初稿。");
        return;
      }
      const draft = makeClientAiDraft(publishForm);
      setPublishForm((form) => ({ ...form, ...draft }));
      setAiState("ready");
      setAiMessage("AI 已根据图片和已填写信息生成初稿，可继续手动修改。");
      return;
    }

    const response = await fetch("/api/ai/draft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(publishForm),
    });
    const data = (await response.json()) as { message?: string };
    if (!response.ok) {
      setAiState("blocked");
      setAiMessage(data.message ?? "请先上传图片，再生成笔记。");
      return;
    }

    const draft = data as Partial<typeof emptyPublish> & { message?: string };
    setPublishForm((form) => ({
      ...form,
      itemName: draft.itemName || form.itemName,
      category: draft.category || form.category,
      condition: draft.condition || form.condition,
      title: draft.title || form.title,
      story: draft.story || form.story,
      copy: draft.copy || form.copy,
    }));
    setAiState("ready");
    setAiMessage(draft.message ?? "AI 已生成初稿，可继续修改。");
  }

  async function publishNote(event: FormEvent) {
    event.preventDefault();
    setPublishing(true);
    if (demoMode) {
      if (!currentUser) {
        flash("请先登录");
        setPublishing(false);
        return;
      }
      if (
        !publishForm.title ||
        !publishForm.story ||
        !publishForm.copy ||
        !publishForm.itemName ||
        !publishForm.imageUrl
      ) {
        flash("请补全图片、物件、故事和文案");
        setPublishing(false);
        return;
      }

      const now = new Date().toISOString();
      const note: MemoryNote = {
        id: `note-${Date.now()}`,
        title: publishForm.title,
        story: publishForm.story,
        copy: publishForm.copy,
        status: "PUBLISHED",
        createdAt: now,
        updatedAt: now,
        item: {
          id: `item-${Date.now()}`,
          name: publishForm.itemName,
          category: publishForm.category,
          imageUrl: publishForm.imageUrl,
          condition: publishForm.condition || null,
        },
        author: currentUser,
        comments: [],
        likeCount: 0,
        favoriteCount: 0,
        likedByMe: false,
        favoritedByMe: false,
      };
      commitDemoNotes([note, ...notes]);
      setActiveIndex(0);
      setPublishForm(emptyPublish);
      setUploadPreview("");
      setAiState("idle");
      setAiMessage("");
      setPublishMode("manual");
      setActiveTab("market");
      setPublishing(false);
      flash("笔记已发表到市集");
      return;
    }

    const response = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(publishForm),
    });
    setPublishing(false);

    if (!response.ok) {
      flash("请补全图片、物件、故事和文案");
      return;
    }

    const data = (await response.json()) as { note: MemoryNote };
    setNotes((current) => [data.note, ...current]);
    setActiveIndex(0);
    setPublishForm(emptyPublish);
    setUploadPreview("");
    setAiState("idle");
    setAiMessage("");
    setPublishMode("manual");
    setActiveTab("market");
    flash("笔记已发表到市集");
    loadMe();
  }

  function renderContent() {
    if (loading) {
      return <LoadingView />;
    }

    if (!currentUser) {
      return (
        <AuthView
          form={authForm}
          mode={authMode}
          onChange={(key, value) =>
            setAuthForm((form) => ({ ...form, [key]: value }))
          }
          onModeChange={setAuthMode}
          onSubmit={handleAuth}
        />
      );
    }

    if (selectedNote) {
      return (
        <DetailView
          note={selectedNote}
          commentText={commentText}
          replyTarget={replyTarget}
          backLabel={activeTab === "me" ? "返回我的" : "返回市集"}
          onBack={() => {
            setReplyTarget(null);
            setSelectedNote(null);
          }}
          onCancelReply={() => setReplyTarget(null)}
          onCommentText={setCommentText}
          onReply={setReplyTarget}
          onSubmitComment={submitComment}
          onToggleFavorite={() => toggleFavorite(selectedNote)}
          onToggleLike={() => toggleLike(selectedNote)}
          onToast={flash}
        />
      );
    }

    if (activeTab === "publish") {
      return (
        <PublishView
          aiMessage={aiMessage}
          aiState={aiState}
          form={publishForm}
          mode={publishMode}
          preview={uploadPreview || publishForm.imageUrl}
          publishing={publishing}
          uploading={uploading}
          onAiDraft={requestAiDraft}
          onChange={(key, value) =>
            setPublishForm((form) => ({ ...form, [key]: value }))
          }
          onModeChange={setPublishMode}
          onPublish={publishNote}
          onUpload={uploadFile}
        />
      );
    }

    if (activeTab === "me") {
      return (
        <MeView
          me={me}
          onLogout={signOut}
          onOpenNote={openNoteById}
          onRefresh={loadMe}
        />
      );
    }

    return (
      <MarketView
        activeIndex={activeIndex}
        note={activeNote}
        total={notes.length}
        onNext={() => setActiveIndex((index) => Math.min(index + 1, notes.length - 1))}
        onOpen={() => activeNote && setSelectedNote(activeNote)}
        onPrevious={() => setActiveIndex((index) => Math.max(index - 1, 0))}
        onToggleFavorite={() => activeNote && toggleFavorite(activeNote)}
        onToggleLike={() => activeNote && toggleLike(activeNote)}
      />
    );
  }

  return (
    <main className="min-h-screen bg-[var(--paper)] text-[var(--ink)]">
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col overflow-hidden border-x border-black/10 bg-[var(--paper)] shadow-2xl shadow-teal-950/10">
        <AppHeader />
        <section
          className={`relative flex-1 overflow-y-auto px-4 pb-28 pt-4 ${
            activeTab === "market" && !selectedNote ? "bg-[#f2e3c3]" : ""
          }`}
        >
          {renderContent()}
        </section>
        <BottomNav activeTab={activeTab} onChange={(tab) => {
          setSelectedNote(null);
          setActiveTab(tab);
        }} />
      </div>

      {toast ? <div className="fixed left-1/2 top-5 z-50 -translate-x-1/2 rounded-full border border-teal-900/20 bg-[#173d36] px-4 py-2 text-sm text-white shadow-xl">{toast}</div> : null}

      {showRecommendations ? (
        <RecommendationDrawer
          items={recommendations}
          onClose={() => setShowRecommendations(false)}
        />
      ) : null}
    </main>
  );
}

function AppHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-black/10 bg-[var(--paper)]/95 px-4 py-4 backdrop-blur">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs tracking-[0.28em] text-[var(--muted)]">YIQING MARKET</p>
          <h1 className="text-3xl font-semibold leading-none text-[var(--green)]">忆青集</h1>
        </div>
        <div className="grid h-11 w-11 place-items-center rounded-full border border-black/10 bg-white/60">
          <Sparkles size={20} />
        </div>
      </div>
    </header>
  );
}

function BottomNav({
  activeTab,
  onChange,
}: {
  activeTab: Tab;
  onChange: (tab: Tab) => void;
}) {
  const tabs = [
    { id: "market" as const, label: "市集", icon: Store },
    { id: "publish" as const, label: "发布", icon: PlusCircle },
    { id: "me" as const, label: "我的", icon: User },
  ];

  return (
    <nav className="fixed bottom-0 left-1/2 z-30 grid w-full max-w-md -translate-x-1/2 grid-cols-3 border-t border-black/10 bg-[var(--paper)]/95 px-3 pb-4 pt-2 backdrop-blur">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            className={`flex flex-col items-center gap-1 rounded-md px-3 py-2 text-xs font-medium transition ${
              active ? "bg-[var(--green)] text-white" : "text-[var(--muted)]"
            }`}
            onClick={() => onChange(tab.id)}
            title={tab.label}
            type="button"
          >
            <Icon size={20} />
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}

function AuthView({
  form,
  mode,
  onChange,
  onModeChange,
  onSubmit,
}: {
  form: { handle: string; name: string; password: string };
  mode: AuthMode;
  onChange: (key: "handle" | "name" | "password", value: string) => void;
  onModeChange: (mode: AuthMode) => void;
  onSubmit: (event: FormEvent) => void;
}) {
  const registering = mode === "register";

  return (
    <div className="flex min-h-[68vh] items-center">
      <form
        className="w-full space-y-4 rounded-md border border-black/10 bg-[#fffaf0] p-4 shadow-xl shadow-teal-950/10"
        onSubmit={onSubmit}
      >
        <div>
          <p className="text-sm text-[var(--muted)]">登录后再发布、点赞和评论</p>
          <h2 className="mt-1 text-3xl font-semibold">
            {registering ? "创建账号" : "欢迎回来"}
          </h2>
        </div>

        <div className="grid grid-cols-2 rounded-md border border-black/10 bg-white/55 p-1">
          <button
            className={`rounded px-3 py-2 text-sm font-medium ${!registering ? "bg-[var(--green)] text-white" : "text-[var(--muted)]"}`}
            onClick={() => onModeChange("login")}
            type="button"
          >
            登录
          </button>
          <button
            className={`rounded px-3 py-2 text-sm font-medium ${registering ? "bg-[var(--green)] text-white" : "text-[var(--muted)]"}`}
            onClick={() => onModeChange("register")}
            type="button"
          >
            注册
          </button>
        </div>

        {registering ? (
          <input
            className="field"
            onChange={(event) => onChange("name", event.target.value)}
            placeholder="昵称"
            value={form.name}
          />
        ) : null}
        <input
          className="field"
          onChange={(event) => onChange("handle", event.target.value)}
          placeholder="账号名，例如 qing.memory"
          value={form.handle}
        />
        <input
          className="field"
          onChange={(event) => onChange("password", event.target.value)}
          placeholder="密码"
          type="password"
          value={form.password}
        />

        {!registering ? (
          <p className="rounded-md bg-white/60 p-3 text-sm leading-6 text-[var(--muted)]">
            演示账号：`qing.memory` / `123456`。也可以注册自己的账号。
          </p>
        ) : null}

        <button className="primary-button" type="submit">
          <LogIn size={18} />
          {registering ? "注册并进入" : "登录"}
        </button>
      </form>
    </div>
  );
}

function MarketView({
  activeIndex,
  note,
  total,
  onNext,
  onOpen,
  onPrevious,
  onToggleFavorite,
  onToggleLike,
}: {
  activeIndex: number;
  note: MemoryNote | null;
  total: number;
  onNext: () => void;
  onOpen: () => void;
  onPrevious: () => void;
  onToggleFavorite: () => void;
  onToggleLike: () => void;
}) {
  if (!note) {
    return <EmptyState title="市集还没有笔记" text="去发布第一件有故事的物件。" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm text-[var(--muted)]">翻页看看别人留下的旧物</p>
          <h2 className="text-2xl font-semibold">今日市集</h2>
        </div>
        <p className="rounded-full border border-black/10 px-3 py-1 text-sm text-[var(--muted)]">
          {activeIndex + 1} / {total}
        </p>
      </div>

      <article className="overflow-hidden rounded-md border border-black/10 bg-[#fffaf0] shadow-xl shadow-teal-950/10">
        <button className="block w-full text-left" onClick={onOpen} type="button">
          <div className="relative aspect-[4/5] overflow-hidden">
            <img
              alt={note.item.name}
              className="h-full w-full object-cover"
              src={note.item.imageUrl}
            />
            <div className="absolute left-3 top-3 rounded-full bg-[#fffaf0]/90 px-3 py-1 text-sm font-medium text-[var(--green)]">
              {note.item.category}
            </div>
          </div>
          <div className="space-y-3 p-4">
            <div className="flex items-center gap-3">
              <img
                alt={note.author.name}
                className="h-10 w-10 rounded-full object-cover"
                src={note.author.avatarUrl}
              />
              <div>
                <p className="font-medium">{note.author.name}</p>
                <p className="text-xs text-[var(--muted)]">@{note.author.handle}</p>
              </div>
            </div>
            <div>
              <p className="text-sm text-[var(--muted)]">{note.item.name}</p>
              <h3 className="text-2xl font-semibold leading-tight">{note.title}</h3>
            </div>
            <p className="line-clamp-3 text-[15px] leading-7 text-[var(--ink-soft)]">
              {note.copy}
            </p>
          </div>
        </button>

        <div className="flex items-center justify-between border-t border-black/10 p-3">
          <button
            className={`icon-button ${note.likedByMe ? "is-active" : ""}`}
            onClick={onToggleLike}
            title="点赞"
            type="button"
          >
            <Heart size={19} />
            <span>{note.likeCount}</span>
          </button>
          <button
            className={`icon-button ${note.favoritedByMe ? "is-active" : ""}`}
            onClick={onToggleFavorite}
            title="收藏"
            type="button"
          >
            <Bookmark size={19} />
            <span>{note.favoriteCount}</span>
          </button>
          <button className="icon-button" onClick={onOpen} title="评论" type="button">
            <MessageCircle size={19} />
            <span>{note.comments.length}</span>
          </button>
        </div>
      </article>

      <div className="grid grid-cols-2 gap-3">
        <button className="pager-button" disabled={activeIndex === 0} onClick={onPrevious} type="button">
          <ChevronLeft size={18} />
          上一页
        </button>
        <button className="pager-button" disabled={activeIndex === total - 1} onClick={onNext} type="button">
          下一页
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}

function DetailView({
  note,
  commentText,
  replyTarget,
  backLabel,
  onBack,
  onCancelReply,
  onCommentText,
  onReply,
  onSubmitComment,
  onToggleFavorite,
  onToggleLike,
  onToast,
}: {
  note: MemoryNote;
  commentText: string;
  replyTarget: NoteComment | null;
  backLabel: string;
  onBack: () => void;
  onCancelReply: () => void;
  onCommentText: (value: string) => void;
  onReply: (comment: NoteComment) => void;
  onSubmitComment: (event: FormEvent) => void;
  onToggleFavorite: () => void;
  onToggleLike: () => void;
  onToast: (message: string) => void;
}) {
  return (
    <div className="space-y-4">
      <button className="text-sm font-medium text-[var(--green)]" onClick={onBack} type="button">
        {backLabel}
      </button>
      <div className="overflow-hidden rounded-md border border-black/10 bg-[#fffaf0]">
        <img alt={note.item.name} className="aspect-[4/3] w-full object-cover" src={note.item.imageUrl} />
        <div className="border-b border-black/10 p-4">
          <p className="text-[15px] leading-7 text-[var(--ink-soft)]">{note.copy}</p>
        </div>
        <div className="space-y-5 p-4">
          <div>
            <p className="text-sm text-[var(--muted)]">{note.item.category} / {note.item.condition ?? "状态待补充"}</p>
            <h2 className="mt-1 text-3xl font-semibold leading-tight">{note.title}</h2>
          </div>
          <section className="notebook-block">
            <p className="section-label">物件故事</p>
            <p className="leading-7">{note.story}</p>
          </section>
          <div className="grid grid-cols-2 gap-3">
            <button className="action-button" onClick={() => onToast("交换请求入口已预留，第一版不保存请求")} type="button">
              <Repeat2 size={18} />
              交换
            </button>
            <button className="action-button" onClick={() => onToast("赠送入口已预留，第一版不保存请求")} type="button">
              <Gift size={18} />
              赠送
            </button>
          </div>
          <div className="flex gap-2">
            <button className={`icon-button ${note.likedByMe ? "is-active" : ""}`} onClick={onToggleLike} type="button">
              <Heart size={18} />
              {note.likeCount}
            </button>
            <button className={`icon-button ${note.favoritedByMe ? "is-active" : ""}`} onClick={onToggleFavorite} type="button">
              <Bookmark size={18} />
              {note.favoriteCount}
            </button>
          </div>
        </div>
      </div>

      <section className="space-y-3">
        <h3 className="text-xl font-semibold">点评</h3>
        {replyTarget ? (
          <div className="flex items-center justify-between rounded-md border border-teal-900/15 bg-white/55 px-3 py-2 text-sm">
            <span className="text-[var(--muted)]">回复 {replyTarget.author.name}</span>
            <button className="font-medium text-[var(--green)]" onClick={onCancelReply} type="button">
              取消
            </button>
          </div>
        ) : null}
        <form className="flex gap-2" onSubmit={onSubmitComment}>
          <input
            className="field flex-1"
            onChange={(event) => onCommentText(event.target.value)}
            placeholder={replyTarget ? `回复 ${replyTarget.author.name}` : "写一句点评"}
            value={commentText}
          />
          <button className="round-button" title="发送点评" type="submit">
            <Send size={18} />
          </button>
        </form>
        <CommentList comments={note.comments} onReply={onReply} />
      </section>
    </div>
  );
}

function CommentList({
  comments,
  onReply,
}: {
  comments: NoteComment[];
  onReply: (comment: NoteComment) => void;
}) {
  const topLevel = comments.filter((comment) => !comment.parentId);
  const repliesFor = (commentId: string) =>
    comments.filter((comment) => comment.parentId === commentId);

  return (
    <div className="space-y-3">
      {topLevel.map((comment) => (
        <div className="rounded-md border border-black/10 bg-white/55 p-3" key={comment.id}>
          <CommentBody comment={comment} onReply={onReply} />
          <div className="mt-3 space-y-2 border-l border-teal-900/15 pl-3">
            {repliesFor(comment.id).map((reply) => (
              <div className="rounded-md bg-[#f7edd7] p-3" key={reply.id}>
                <CommentBody comment={reply} onReply={onReply} compact />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function CommentBody({
  comment,
  compact = false,
  onReply,
}: {
  comment: NoteComment;
  compact?: boolean;
  onReply: (comment: NoteComment) => void;
}) {
  return (
    <div>
      <div className="flex items-center gap-2">
        <img alt={comment.author.name} className="h-7 w-7 rounded-full object-cover" src={comment.author.avatarUrl} />
        <p className="text-sm font-medium">{comment.author.name}</p>
      </div>
      <p className={`${compact ? "mt-1" : "mt-2"} text-sm leading-6 text-[var(--ink-soft)]`}>
        {comment.body}
      </p>
      {!compact ? (
        <button className="mt-2 text-xs font-medium text-[var(--green)]" onClick={() => onReply(comment)} type="button">
          回复
        </button>
      ) : null}
    </div>
  );
}

function PublishView({
  aiMessage,
  aiState,
  form,
  mode,
  preview,
  publishing,
  uploading,
  onAiDraft,
  onChange,
  onModeChange,
  onPublish,
  onUpload,
}: {
  aiMessage: string;
  aiState: AiState;
  form: typeof emptyPublish;
  mode: PublishMode;
  preview: string;
  publishing: boolean;
  uploading: boolean;
  onAiDraft: () => void;
  onChange: (key: keyof typeof emptyPublish, value: string) => void;
  onModeChange: (mode: PublishMode) => void;
  onPublish: (event: FormEvent) => void;
  onUpload: (file: File) => void;
}) {
  return (
    <form className="space-y-4" onSubmit={onPublish}>
      <div>
        <p className="text-sm text-[var(--muted)]">拍下物件，写下它从哪里来</p>
        <h2 className="text-2xl font-semibold">发布笔记</h2>
      </div>

      <div className="grid grid-cols-2 rounded-md border border-black/10 bg-white/45 p-1">
        <button
          className={`rounded px-3 py-2 text-sm font-medium ${mode === "manual" ? "bg-[var(--green)] text-white" : "text-[var(--muted)]"}`}
          onClick={() => onModeChange("manual")}
          type="button"
        >
          手工输入
        </button>
        <button
          className={`rounded px-3 py-2 text-sm font-medium ${mode === "ai" ? "bg-[var(--green)] text-white" : "text-[var(--muted)]"}`}
          onClick={() => onModeChange("ai")}
          type="button"
        >
          AI生成
        </button>
      </div>

      <label className="grid aspect-[4/3] place-items-center overflow-hidden rounded-md border border-dashed border-teal-900/35 bg-white/45">
        {preview ? (
          <img alt="上传预览" className="h-full w-full object-cover" src={preview} />
        ) : (
          <span className="flex flex-col items-center gap-2 text-[var(--muted)]">
            <Camera size={28} />
            上传或拍摄物件图片
          </span>
        )}
        <input
          accept="image/*"
          capture="environment"
          className="hidden"
          disabled={uploading}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) {
              onUpload(file);
            }
          }}
          type="file"
        />
      </label>
      {uploading ? <p className="text-sm text-[var(--muted)]">图片上传中...</p> : null}

      <div className="grid grid-cols-2 gap-3">
        <input className="field" onChange={(event) => onChange("itemName", event.target.value)} placeholder="物件名称" value={form.itemName} />
        <select className="field" onChange={(event) => onChange("category", event.target.value)} value={form.category}>
          {categories.map((category) => <option key={category}>{category}</option>)}
        </select>
      </div>
      <input className="field" onChange={(event) => onChange("condition", event.target.value)} placeholder="状态，例如：轻微磨痕、可使用" value={form.condition} />
      <input className="field" onChange={(event) => onChange("title", event.target.value)} placeholder="笔记标题" value={form.title} />
      <textarea className="field min-h-28 resize-none" onChange={(event) => onChange("story", event.target.value)} placeholder="写下和这个物件有关的故事" value={form.story} />

      {mode === "ai" ? (
        <div className="rounded-md border border-black/10 bg-[#fffaf0] p-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="section-label">AI 图片理解</p>
              <p className="text-sm leading-6 text-[var(--muted)]">
                上传图片后，可让 AI 生成物件名称、标题、故事和文案初稿。
              </p>
            </div>
            <button className="mini-button shrink-0" disabled={aiState === "loading" || uploading} onClick={onAiDraft} type="button">
              <Wand2 size={16} />
              {aiState === "loading" ? "生成中" : "生成"}
            </button>
          </div>
          {aiMessage ? (
            <p className={`mt-3 rounded-md border p-3 text-sm leading-6 ${
              aiState === "blocked"
                ? "border-amber-800/20 bg-amber-100/70 text-amber-900"
                : "border-teal-900/15 bg-white/65 text-[var(--green)]"
            }`}>
              {aiMessage}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="rounded-md border border-black/10 bg-[#fffaf0] p-3">
        <div className="mb-3 flex items-center justify-between">
          <p className="section-label">笔记文案</p>
        </div>
        <textarea
          className="field min-h-32 resize-none bg-white/75"
          onChange={(event) => onChange("copy", event.target.value)}
          placeholder={mode === "ai" ? "AI 生成后仍可继续修改最终文案" : "手工输入最终呈现在图片下方的文案"}
          value={form.copy}
        />
      </div>

      <button className="primary-button" disabled={publishing || uploading} type="submit">
        <Upload size={18} />
        {publishing ? "发表中..." : "发表到市集"}
      </button>
    </form>
  );
}

function MeView({
  me,
  onLogout,
  onOpenNote,
  onRefresh,
}: {
  me: MeResponse | null;
  onLogout: () => void;
  onOpenNote: (noteId: string) => void;
  onRefresh: () => void;
}) {
  if (!me) {
    return <EmptyState title="还没有账户数据" text="刷新或先发布一条笔记。" />;
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 rounded-md border border-black/10 bg-[#fffaf0] p-4">
        <img alt={me.user.name} className="h-16 w-16 rounded-full object-cover" src={me.user.avatarUrl} />
        <div className="min-w-0 flex-1">
          <p className="text-xl font-semibold">{me.user.name}</p>
          <p className="text-sm text-[var(--muted)]">@{me.user.handle}</p>
          <p className="mt-1 text-sm leading-5 text-[var(--ink-soft)]">{me.user.bio}</p>
        </div>
        <div className="flex flex-col gap-2">
          <button className="round-button" onClick={onRefresh} title="刷新" type="button">
            <RefreshCw size={17} />
          </button>
          <button className="round-button" onClick={onLogout} title="退出登录" type="button">
            <LogOut size={17} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Stat label="笔记" value={me.stats.noteCount} />
        <Stat label="点赞" value={me.stats.likeCount} />
        <Stat label="收藏" value={me.stats.favoriteCount} />
      </div>

      <ProfileSection icon={<PenLine size={18} />} title="我发布的">
        {me.user.notes.map((note) => (
          <MiniNote
            imageUrl={note.item.imageUrl}
            key={note.id}
            onOpen={() => onOpenNote(note.id)}
            subtitle={note.item.name}
            title={note.title}
          />
        ))}
      </ProfileSection>

      <ProfileSection icon={<Heart size={18} />} title="历史点赞">
        {me.user.likes.map((like) => (
          <MiniNote
            imageUrl={like.note.item.imageUrl}
            key={like.id}
            onOpen={() => onOpenNote(like.note.id)}
            subtitle={like.note.author.name}
            title={like.note.title}
          />
        ))}
      </ProfileSection>

      <ProfileSection icon={<Bookmark size={18} />} title="我喜欢的">
        {me.user.favorites.map((favorite) => (
          <MiniNote
            imageUrl={favorite.note.item.imageUrl}
            key={favorite.id}
            onOpen={() => onOpenNote(favorite.note.id)}
            subtitle={favorite.note.item.category}
            title={favorite.note.title}
          />
        ))}
      </ProfileSection>

    </div>
  );
}

function RecommendationDrawer({
  items,
  onClose,
}: {
  items: RecommendationItem[];
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 bg-black/25">
      <aside className="absolute bottom-0 left-1/2 w-full max-w-md -translate-x-1/2 rounded-t-md border border-black/10 bg-[var(--paper)] p-4 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <p className="text-sm text-[var(--muted)]">你在同类物件上停留了一会儿</p>
            <h3 className="text-xl font-semibold">可能也喜欢</h3>
          </div>
          <button className="round-button" onClick={onClose} title="关闭推荐" type="button">
            <X size={18} />
          </button>
        </div>
        <div className="grid gap-3">
          {items.map((item) => (
            <a className="flex gap-3 rounded-md border border-black/10 bg-[#fffaf0] p-2" href={item.sourceUrl} key={item.id} rel="noreferrer" target="_blank">
              <img alt={item.title} className="h-20 w-20 rounded object-cover" src={item.imageUrl} />
              <div className="min-w-0">
                <p className="font-medium">{item.title}</p>
                <p className="text-sm font-semibold text-[var(--green)]">{item.price}</p>
                <p className="line-clamp-2 text-xs leading-5 text-[var(--muted)]">{item.reason}</p>
              </div>
            </a>
          ))}
        </div>
      </aside>
    </div>
  );
}

function ProfileSection({
  children,
  icon,
  title,
}: {
  children: ReactNode;
  icon: ReactNode;
  title: string;
}) {
  return (
    <section className="space-y-3">
      <h3 className="flex items-center gap-2 text-lg font-semibold">{icon}{title}</h3>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

function MiniNote({
  imageUrl,
  onOpen,
  subtitle,
  title,
}: {
  imageUrl: string;
  onOpen: () => void;
  subtitle: string;
  title: string;
}) {
  return (
    <button className="flex w-full items-center gap-3 rounded-md border border-black/10 bg-white/55 p-2 text-left transition hover:-translate-y-0.5 hover:bg-[#fffaf0]" onClick={onOpen} type="button">
      <img alt={title} className="h-14 w-14 rounded object-cover" src={imageUrl} />
      <div className="min-w-0">
        <p className="truncate font-medium">{title}</p>
        <p className="truncate text-sm text-[var(--muted)]">{subtitle}</p>
      </div>
    </button>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-black/10 bg-white/55 p-3 text-center">
      <p className="text-xl font-semibold">{value}</p>
      <p className="text-xs text-[var(--muted)]">{label}</p>
    </div>
  );
}

function LoadingView() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="flex flex-col items-center gap-3 text-[var(--muted)]">
        <Package className="animate-pulse" size={30} />
        正在整理市集...
      </div>
    </div>
  );
}

function EmptyState({ text, title }: { text: string; title: string }) {
  return (
    <div className="grid min-h-[50vh] place-items-center rounded-md border border-dashed border-black/15 bg-white/35 p-6 text-center">
      <div>
        <Package className="mx-auto mb-3 text-[var(--muted)]" size={30} />
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">{text}</p>
      </div>
    </div>
  );
}

function isPublicDemoHost() {
  if (typeof window === "undefined") {
    return false;
  }

  const hostname = window.location.hostname;
  return (
    hostname !== "localhost" &&
    hostname !== "127.0.0.1" &&
    !hostname.startsWith("192.168.") &&
    !hostname.startsWith("10.") &&
    !hostname.endsWith(".local")
  );
}

function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function makeClientAiDraft(form: typeof emptyPublish) {
  const itemName = form.itemName || inferClientItemName(form.category);
  const story =
    form.story ||
    `这件${itemName}被重新拍下时，像从抽屉深处醒了一次。它可能并不昂贵，却带着被人使用、保存和惦记过的痕迹。`;
  const title = form.title || makeClientTitle(itemName, form.category, story);
  const copy =
    form.copy ||
    `${itemName}有一种旧物才有的安静感。${story.slice(0, 42)}${
      story.length > 42 ? "..." : ""
    } 如果它继续流转，希望下一位拥有者也能把这段记忆温柔接住。`;

  return {
    itemName,
    category: form.category || "未分类",
    condition: form.condition || "保存完整，细节待补充",
    title,
    story,
    copy,
  };
}

function inferClientItemName(category: string) {
  const names: Record<string, string> = {
    胶片相机: "一台旧胶片相机",
    腕表: "一块旧腕表",
    茶器: "一只旧茶器",
    旧书: "一本旧书",
    饰品: "一件旧饰品",
    玩具: "一个旧玩具",
    未分类: "一件旧物",
  };
  return names[category] ?? "一件旧物";
}

function makeClientTitle(itemName: string, category: string, story: string) {
  if (story.includes("雨")) {
    return `${itemName}把雨声留了下来`;
  }
  if (story.includes("外公") || story.includes("奶奶")) {
    return `${itemName}里的旧日家人`;
  }
  const titles: Record<string, string> = {
    胶片相机: `${itemName}还在等下一次快门`,
    腕表: `${itemName}比日子慢一点`,
    茶器: `${itemName}盛着安静的光`,
    旧书: `${itemName}替某个下午折了页`,
    饰品: `${itemName}有被佩戴过的温度`,
    玩具: `${itemName}还记得小时候`,
  };
  return titles[category] ?? `${itemName}的下一段故事`;
}

function readAccounts(): DemoAccount[] {
  const fallback: DemoAccount[] = [
    {
      ...defaultDemoUser,
      password: "123456",
    },
  ];

  if (typeof window === "undefined") {
    return fallback;
  }

  const saved = window.localStorage.getItem(authUsersKey);
  if (!saved) {
    window.localStorage.setItem(authUsersKey, JSON.stringify(fallback));
    return fallback;
  }

  try {
    const parsed = JSON.parse(saved) as DemoAccount[];
    const hasDefault = parsed.some(
      (account) => account.handle === defaultDemoUser.handle,
    );
    return hasDefault ? parsed : [...fallback, ...parsed];
  } catch {
    window.localStorage.setItem(authUsersKey, JSON.stringify(fallback));
    return fallback;
  }
}

function writeAccounts(accounts: DemoAccount[]) {
  window.localStorage.setItem(authUsersKey, JSON.stringify(accounts));
}

function readSessionUser() {
  if (typeof window === "undefined") {
    return null;
  }

  const saved = window.localStorage.getItem(authSessionKey);
  if (!saved) {
    return null;
  }

  try {
    return JSON.parse(saved) as UserSummary;
  } catch {
    window.localStorage.removeItem(authSessionKey);
    return null;
  }
}

function writeSessionUser(user: UserSummary) {
  window.localStorage.setItem(authSessionKey, JSON.stringify(user));
}

function stripPassword(account: DemoAccount | UserSummary): UserSummary {
  return {
    id: account.id,
    name: account.name,
    handle: account.handle,
    bio: account.bio,
    avatarUrl: account.avatarUrl,
  };
}

function normalizeHandle(handle: string) {
  return handle.trim().replace(/^@/, "").toLowerCase();
}
