"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  IconArrowUpRight,
  IconBrandWhatsapp,
  IconHeadset,
  IconMessageDots,
  IconRefresh,
  IconX,
} from "@tabler/icons-react";
import {
  DEFAULT_QUICK_PROMPTS,
  type AssistantLink,
  type AssistantReply,
} from "@/lib/assistant";
import { CS_TEMPLATES } from "@/lib/cs-templates";
import { normalizePhone } from "@/lib/phone";
import { TrackedWaLink } from "@/components/seo/tracked-wa-link";

type ChatMode = "BOT" | "LIVE_CS";

interface UnifiedChatItem {
  id: string;
  sender: "USER" | "BOT" | "CS" | "SYSTEM";
  text: string;
  time?: string;
  createdAt?: string;
  links?: AssistantLink[];
  whatsappUrl?: string;
  whatsappLabel?: string;
  offerLiveCs?: boolean;
  sourceUserText?: string;
  pending?: boolean;
  failed?: boolean;
}

interface ServerLiveMessage {
  id: string;
  sender: "CUSTOMER" | "CS" | "BOT" | "SYSTEM";
  text: string;
  createdAt: string;
}

const LIVE_TOKEN_KEY = "tfs_live_chat_token";
const CS_AVATAR_SRC = "/images/cs-avatar.jpg";
const CS_DISPLAY_NAME = "Dimas · CS TechFixSoftware";
const CS_GREETING_TEXT = CS_TEMPLATES[0].text;
const IDLE_EXPIRE_MS = 5 * 60 * 1000; // 5 menit

function formatTimeLabel(iso?: string) {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function createInitialBotMessages(time = ""): UnifiedChatItem[] {
  return [
    {
      id: "welcome-1",
      sender: "BOT",
      text: "Halo, selamat datang di TechFixSoftware.",
      time,
    },
    {
      id: "welcome-2",
      sender: "BOT",
      text: "Apa yang ingin Anda konsultasikan seputar servis software Android?",
    },
  ];
}

function wait(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function CsAvatar({ size = "sm" }: { size?: "sm" | "md" }) {
  const dim = size === "md" ? "h-10 w-10" : "h-7 w-7";
  return (
    <div className={`relative shrink-0 ${dim}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={CS_AVATAR_SRC}
        alt="Dimas, CS TechFixSoftware"
        className={`${dim} rounded-full border border-white/20 object-cover shadow-xs`}
      />
      {size === "md" && (
        <span
          aria-hidden="true"
          className="absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full bg-[#34d399] ring-2 ring-[#0B1220]"
        />
      )}
    </div>
  );
}

export function ChatAssistant({ whatsappNumber }: { whatsappNumber?: string | null }) {
  const cleanWa = whatsappNumber?.trim() ? normalizePhone(whatsappNumber) : "";
  const directWhatsappUrl =
    cleanWa.length >= 10
      ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(
          "Halo TechFixSoftware, saya ingin konsultasi servis software Android."
        )}`
      : null;

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<ChatMode>("BOT");
  const [input, setInput] = useState("");
  const [botTyping, setBotTyping] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>(DEFAULT_QUICK_PROMPTS);
  const [messages, setMessages] = useState<UnifiedChatItem[]>(() =>
    createInitialBotMessages()
  );

  // Pre-Chat Form wajib sebelum masuk Live CS
  const [showPreChatForm, setShowPreChatForm] = useState(false);
  const [preName, setPreName] = useState("");
  const [prePhone, setPrePhone] = useState("");
  const [preComplaint, setPreComplaint] = useState("");
  const [preHoneypot, setPreHoneypot] = useState("");
  const [preFormError, setPreFormError] = useState<string | null>(null);

  // State sesi Live CS
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [sessionShortCode, setSessionShortCode] = useState<string | null>(null);
  const [sessionCustomerName, setSessionCustomerName] = useState<string>("");
  const [connectingCs, setConnectingCs] = useState(false);
  const [sendingLive, setSendingLive] = useState(false);
  const [adminTyping, setAdminTyping] = useState(false);
  const [csEscalated, setCsEscalated] = useState(false);
  const [waFallback, setWaFallback] = useState(false);
  const [localCsTyping, setLocalCsTyping] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [unreadCsCount, setUnreadCsCount] = useState(0);
  const [lastActivityAt, setLastActivityAt] = useState<number>(() => Date.now());

  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const mountedRef = useRef(true);
  const lastSyncedIsoRef = useRef<string | null>(null);
  const openRef = useRef(open);
  const initialSyncDoneRef = useRef(false);

  useEffect(() => {
    openRef.current = open;
    if (open) setUnreadCsCount(0);
  }, [open]);

  const botContextSummary = useMemo(() => {
    const userMsgs = messages
      .filter((m) => m.sender === "USER")
      .slice(-2)
      .map((m) => m.text);
    if (userMsgs.length === 0) return "";
    return userMsgs.join(" | ").slice(0, 350);
  }, [messages]);

  const waFallbackUrl = useMemo(() => {
    if (cleanWa.length < 10) return null;
    const customerLabel = (sessionCustomerName || preName).trim();
    const lastUserMsg = [...messages].reverse().find((m) => m.sender === "USER")?.text?.trim();
    const parts = [
      "Halo TechFixSoftware,",
      customerLabel ? `saya ${customerLabel}` : "saya pengunjung website",
      sessionShortCode ? `(Live Chat #${sessionShortCode}).` : "(dari Live Chat).",
      lastUserMsg ? `Keluhan: ${lastUserMsg.slice(0, 220)}` : null,
    ].filter(Boolean);
    return `https://wa.me/${cleanWa}?text=${encodeURIComponent(parts.join(" "))}`;
  }, [cleanWa, messages, preName, sessionCustomerName, sessionShortCode]);

  const mapServerMsg = useCallback((m: ServerLiveMessage): UnifiedChatItem => {
    return {
      id: `live-${m.id}`,
      sender: m.sender === "CUSTOMER" ? "USER" : m.sender,
      text: m.text,
      time: formatTimeLabel(m.createdAt),
      createdAt: m.createdAt,
    };
  }, []);

  /**
   * Menghapus sesi Live CS & riwayatnya dari UI customer (dipakai saat 5 menit idle / expired / ditutup).
   */
  const resetLiveSession = useCallback((wipeMessages: boolean, noticeText?: string) => {
    try {
      window.sessionStorage.removeItem(LIVE_TOKEN_KEY);
      window.localStorage.removeItem(LIVE_TOKEN_KEY);
    } catch {
      // Abaikan jika storage diblokir
    }
    lastSyncedIsoRef.current = null;
    initialSyncDoneRef.current = false;
    setSessionToken(null);
    setSessionShortCode(null);
    setSessionCustomerName("");
    setAdminTyping(false);
    setCsEscalated(false);
    setWaFallback(false);
    setLocalCsTyping(false);
    setShowPreChatForm(false);
    setLiveError(null);
    setMode("BOT");
    setSuggestions(DEFAULT_QUICK_PROMPTS);

    if (wipeMessages) {
      const fresh = createInitialBotMessages(formatTimeLabel());
      if (noticeText) {
        fresh.push({
          id: `sys-reset-${Date.now()}`,
          sender: "SYSTEM",
          text: noticeText,
        });
      }
      setMessages(fresh);
    } else if (noticeText) {
      setMessages((prev) => [
        ...prev,
        {
          id: `sys-reset-${Date.now()}`,
          sender: "SYSTEM",
          text: noticeText,
        },
      ]);
    }
  }, []);

  const syncLiveMessages = useCallback(
    async (token: string, incremental: boolean) => {
      try {
        const params = new URLSearchParams({ token });
        if (incremental && lastSyncedIsoRef.current) {
          params.set("after", lastSyncedIsoRef.current);
        }

        const res = await fetch(`/api/v1/chat/messages?${params.toString()}`, {
          cache: "no-store",
        });

        if (res.status === 404 || res.status === 410) {
          // Sesi sudah terhapus otomatis (5 menit tanpa balasan / expired)
          if (mountedRef.current) {
            resetLiveSession(
              true,
              res.status === 410
                ? "Sesi chat berakhir otomatis setelah 5 menit tanpa aktivitas."
                : undefined
            );
          }
          return;
        }

        if (!res.ok) return;

        const payload = (await res.json()) as {
          success?: boolean;
          data?: {
            shortCode: string;
            customerName?: string;
            status: "OPEN" | "CLOSED";
            adminTyping?: boolean;
            escalated?: boolean;
            waFallback?: boolean;
            lastMessageAt?: string;
            messages: ServerLiveMessage[];
          };
        };

        if (!payload.success || !payload.data || !mountedRef.current) return;

        const {
          shortCode,
          customerName: serverCustomerName,
          status,
          adminTyping: isAdminTyping,
          escalated: isEscalated,
          waFallback: isWaFallback,
          lastMessageAt,
          messages: incoming,
        } = payload.data;

        setAdminTyping(Boolean(isAdminTyping));
        setCsEscalated(Boolean(isEscalated));
        setWaFallback(Boolean(isWaFallback));
        if (serverCustomerName) {
          setSessionCustomerName(serverCustomerName);
        }

        if (lastMessageAt) {
          const parsedActivity = new Date(lastMessageAt).getTime();
          if (!Number.isNaN(parsedActivity)) {
            setLastActivityAt(parsedActivity);
          }
        }

        if (incoming.length > 0) {
          lastSyncedIsoRef.current = incoming[incoming.length - 1].createdAt;
          setLastActivityAt(Date.now());

          const mappedIncoming = incoming.map(mapServerMsg);
          const hasFreshCsReply =
            incremental &&
            initialSyncDoneRef.current &&
            mappedIncoming.some((m) => m.sender === "CS");

          // Jika balasan baru datang (mis. dari Telegram) saat panel terbuka, mainkan transisi singkat mengetik
          if (hasFreshCsReply && openRef.current && !isAdminTyping) {
            setLocalCsTyping(true);
            await wait(500);
            if (!mountedRef.current) return;
            setLocalCsTyping(false);
          }

          setMessages((prev) => {
            const existingIds = new Set(prev.map((m) => m.id));
            const fresh = mappedIncoming.filter((m) => !existingIds.has(m.id));
            if (fresh.length === 0) return prev;

            const newCsCount = fresh.filter((m) => m.sender === "CS").length;
            if (newCsCount > 0 && !openRef.current) {
              setUnreadCsCount((c) => c + newCsCount);
            }

            const withoutPending = prev.filter((m) => !m.pending);
            return [...withoutPending, ...fresh];
          });
        }

        initialSyncDoneRef.current = true;

        if (status === "CLOSED") {
          resetLiveSession(false);
        } else {
          setSessionShortCode(shortCode);
          setMode("LIVE_CS");
          setSuggestions([]);
          setShowPreChatForm(false);
        }
      } catch {
        // Abaikan error jaringan sementara saat polling
      }
    },
    [mapServerMsg, resetLiveSession]
  );

  // Restore sesi saat mount hanya jika masih aktif (<5 menit & OPEN)
  useEffect(() => {
    mountedRef.current = true;
    setMessages((prev) =>
      prev.map((m) =>
        m.id === "welcome-1" && !m.time ? { ...m, time: formatTimeLabel() } : m
      )
    );

    try {
      window.localStorage.removeItem(LIVE_TOKEN_KEY);
      const savedToken = window.sessionStorage.getItem(LIVE_TOKEN_KEY);
      if (savedToken && savedToken.length >= 16) {
        setSessionToken(savedToken);
        void syncLiveMessages(savedToken, false);
      }
    } catch {
      // Abaikan jika sessionStorage diblokir
    }

    return () => {
      mountedRef.current = false;
    };
  }, [syncLiveMessages]);

  // Adaptive polling cepat (1.5 dtk saat aktif, 4 dtk saat idle) + auto-expire 5 menit di sisi client
  useEffect(() => {
    if (mode !== "LIVE_CS" || !sessionToken) return;

    let timerId: number | null = null;

    const scheduleNext = () => {
      if (timerId !== null) window.clearTimeout(timerId);

      const idleMs = Date.now() - lastActivityAt;
      if (idleMs >= IDLE_EXPIRE_MS) {
        resetLiveSession(
          true,
          "Sesi chat berakhir otomatis setelah 5 menit tanpa aktivitas."
        );
        return;
      }

      if (document.visibilityState === "hidden") return;

      let delayMs = 4000;
      if (open) {
        delayMs = idleMs < 90_000 ? 1500 : 4000;
      } else {
        delayMs = 10_000;
      }

      timerId = window.setTimeout(async () => {
        if (!mountedRef.current) return;
        if (Date.now() - lastActivityAt >= IDLE_EXPIRE_MS) {
          resetLiveSession(
            true,
            "Sesi chat berakhir otomatis setelah 5 menit tanpa aktivitas."
          );
          return;
        }
        if (document.visibilityState === "hidden") return;
        await syncLiveMessages(sessionToken, true);
        if (mountedRef.current) scheduleNext();
      }, delayMs);
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void syncLiveMessages(sessionToken, true).then(() => {
          if (mountedRef.current) scheduleNext();
        });
      } else if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    };

    scheduleNext();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [lastActivityAt, mode, open, resetLiveSession, sessionToken, syncLiveMessages]);

  const showCsTypingBubble = localCsTyping || adminTyping;

  useEffect(() => {
    if (!open) return;
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, botTyping, connectingCs, showCsTypingBubble, open, showPreChatForm]);

  useEffect(() => {
    if (!open || showPreChatForm) return;
    inputRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        launcherRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, showPreChatForm]);

  function openPreChatForm(prefillComplaint?: string) {
    if (sessionToken) {
      setMode("LIVE_CS");
      void syncLiveMessages(sessionToken, true);
      return;
    }
    setPreFormError(null);
    if (prefillComplaint?.trim()) {
      setPreComplaint(prefillComplaint.trim());
    }
    setShowPreChatForm(true);
    setSuggestions([]);
  }

  async function handlePreChatSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (connectingCs) return;

    const cleanName = preName.trim();
    const cleanPhoneRaw = prePhone.trim();
    const cleanComplaint = preComplaint.trim();

    if (cleanName.length < 2) {
      setPreFormError("Nama wajib diisi (minimal 2 karakter).");
      return;
    }
    if (normalizePhone(cleanPhoneRaw).length < 9) {
      setPreFormError("Nomor WhatsApp tidak valid (minimal 9 digit).");
      return;
    }
    if (cleanComplaint.length < 5) {
      setPreFormError("Tuliskan tipe HP & keluhan Anda (minimal 5 karakter).");
      return;
    }

    setPreFormError(null);
    setConnectingCs(true);

    try {
      const res = await fetch("/api/v1/chat/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: cleanName,
          customerPhone: cleanPhoneRaw,
          pagePath: typeof window !== "undefined" ? window.location.pathname : undefined,
          botContext: botContextSummary || undefined,
          initialMessage: cleanComplaint,
          website: preHoneypot || undefined,
        }),
      });

      const payload = (await res.json()) as {
        success?: boolean;
        data?: {
          token: string;
          shortCode: string;
          messages: ServerLiveMessage[];
        };
        error?: { message?: string };
      };

      if (!res.ok || !payload.success || !payload.data) {
        throw new Error(payload.error?.message || "Gagal menyambungkan ke CS.");
      }

      const { token, shortCode, messages: serverMsgs } = payload.data;
      try {
        window.sessionStorage.setItem(LIVE_TOKEN_KEY, token);
      } catch {
        // Abaikan jika storage diblokir
      }

      setShowPreChatForm(false);
      setPreComplaint("");
      setMode("LIVE_CS");
      setSessionToken(token);
      setSessionShortCode(shortCode);
      setLastActivityAt(Date.now());
      initialSyncDoneRef.current = true;

      if (serverMsgs.length > 0) {
        lastSyncedIsoRef.current = serverMsgs[serverMsgs.length - 1].createdAt;
      }

      const mappedAll = serverMsgs.map(mapServerMsg);
      const csGreeting = mappedAll.find(
        (m) => m.sender === "CS" && m.text === CS_GREETING_TEXT
      );
      const initialBatch = csGreeting
        ? mappedAll.filter((m) => m.id !== csGreeting.id)
        : mappedAll;

      setMessages((prev) => {
        const existingIds = new Set(prev.map((m) => m.id));
        const fresh = initialBatch.filter((m) => !existingIds.has(m.id));
        return [...prev, ...fresh];
      });

      if (csGreeting && mountedRef.current) {
        setLocalCsTyping(true);
        await wait(900);
        if (!mountedRef.current) return;
        setLocalCsTyping(false);
        setMessages((prev) =>
          prev.some((m) => m.id === csGreeting.id) ? prev : [...prev, csGreeting]
        );
      }
    } catch (error) {
      setPreFormError(
        error instanceof Error ? error.message : "Gagal terhubung ke CS. Coba lagi."
      );
    } finally {
      if (mountedRef.current) {
        setConnectingCs(false);
        setLocalCsTyping(false);
      }
    }
  }

  async function sendLiveMessage(rawText: string, retryTempId?: string) {
    const text = rawText.trim();
    if (!text || !sessionToken || sendingLive) return;

    const tempId = retryTempId ?? `temp-${Date.now()}`;
    const optimisticItem: UnifiedChatItem = {
      id: tempId,
      sender: "USER",
      text,
      createdAt: new Date().toISOString(),
      pending: true,
      failed: false,
    };

    if (retryTempId) {
      setMessages((prev) => prev.map((m) => (m.id === retryTempId ? optimisticItem : m)));
    } else {
      setMessages((prev) => [...prev, optimisticItem]);
      setInput("");
    }

    setSendingLive(true);
    setLiveError(null);

    try {
      const res = await fetch("/api/v1/chat/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: sessionToken, text }),
      });

      const payload = (await res.json()) as {
        success?: boolean;
        data?: {
          message: ServerLiveMessage;
        };
        error?: { code?: string; message?: string };
      };

      if (
        (res.status === 410 && payload.error?.code === "SESSION_EXPIRED") ||
        (res.status === 409 && payload.error?.code === "SESSION_CLOSED")
      ) {
        resetLiveSession(
          true,
          res.status === 410
            ? "Sesi chat sebelumnya telah berakhir setelah 5 menit. Silakan isi data untuk mulai sesi baru."
            : "Sesi Live Chat telah ditutup oleh CS."
        );
        openPreChatForm(text);
        return;
      }

      if (!res.ok || !payload.success || !payload.data) {
        throw new Error(payload.error?.message || "Gagal mengirim pesan.");
      }

      const saved = mapServerMsg(payload.data.message);
      lastSyncedIsoRef.current = payload.data.message.createdAt;
      setLastActivityAt(Date.now());

      setMessages((prev) => prev.map((m) => (m.id === tempId ? saved : m)));
    } catch (error) {
      setLiveError(
        error instanceof Error ? error.message : "Pesan gagal terkirim. Coba lagi."
      );
      setMessages((prev) =>
        prev.map((m) =>
          m.id === tempId ? { ...m, pending: false, failed: true } : m
        )
      );
    } finally {
      if (mountedRef.current) setSendingLive(false);
    }
  }

  async function sendBotMessage(rawText: string) {
    const text = rawText.trim();
    if (!text || botTyping) return;

    const userMsg: UnifiedChatItem = {
      id: `u-${Date.now()}`,
      sender: "USER",
      text,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSuggestions([]);
    setBotTyping(true);

    const startedAt = Date.now();

    try {
      const res = await fetch("/api/v1/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });

      const payload = (await res.json()) as {
        success?: boolean;
        data?: AssistantReply;
        error?: { message?: string };
      };

      if (!res.ok || !payload.success || !payload.data) {
        throw new Error(payload.error?.message || "Gagal memproses pesan.");
      }

      const reply = payload.data;
      const firstLen = reply.messages[0]?.length ?? 60;
      const targetFirstDelay = Math.min(800, Math.max(450, 350 + firstLen * 2));
      const remaining = targetFirstDelay - (Date.now() - startedAt);
      if (remaining > 0) await wait(remaining);
      if (!mountedRef.current) return;

      const stamp = formatTimeLabel();

      for (let idx = 0; idx < reply.messages.length; idx += 1) {
        if (idx > 0) {
          await wait(380);
          if (!mountedRef.current) return;
        }
        const isLast = idx === reply.messages.length - 1;
        const nextItem: UnifiedChatItem = {
          id: `b-${Date.now()}-${idx}`,
          sender: "BOT",
          text: reply.messages[idx],
          time: idx === 0 ? stamp : undefined,
          links: isLast ? reply.links : undefined,
          whatsappUrl: isLast ? reply.whatsappUrl : undefined,
          whatsappLabel: isLast ? reply.whatsappLabel : undefined,
          offerLiveCs: isLast ? reply.offerLiveCs : undefined,
          sourceUserText: isLast && reply.offerLiveCs ? text : undefined,
        };
        setMessages((prev) => [...prev, nextItem]);
      }

      if (reply.suggestions?.length && mountedRef.current) {
        setSuggestions(reply.suggestions);
      }
    } catch (error) {
      const remaining = 400 - (Date.now() - startedAt);
      if (remaining > 0) await wait(remaining);
      if (!mountedRef.current) return;

      const errMsg =
        error instanceof Error
          ? error.message
          : "Maaf, koneksi sedang terganggu. Silakan coba lagi atau chat langsung dengan CS.";
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          sender: "BOT",
          text: errMsg,
          offerLiveCs: true,
          sourceUserText: text,
          links: [{ label: "Buka Form Konsultasi", href: "/#konsultasi" }],
        },
      ]);
    } finally {
      if (mountedRef.current) setBotTyping(false);
    }
  }

  function handleFormSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (mode === "LIVE_CS") {
      void sendLiveMessage(input);
    } else {
      void sendBotMessage(input);
    }
  }

  const isBusy = botTyping || connectingCs || sendingLive;

  return (
    <div className="fixed bottom-3 right-3 z-40 sm:bottom-5 sm:right-5">
      {open && (
        <section
          id="tfs-chat-panel"
          role="dialog"
          aria-label="Asisten TechFixSoftware"
          className="animate-tab-in mb-3 flex w-[calc(100vw-1.5rem)] max-w-[392px] flex-col overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white shadow-[0_28px_70px_-12px_rgba(11,18,32,0.38)]"
        >
          {/* Header tunggal: avatar Dimas saat mode LIVE_CS atau pre-chat CS */}
          <header className="relative flex items-center justify-between gap-3 bg-[#0B1220] px-5 py-4 text-white">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse 65% 120% at 0% 100%, rgba(13,148,136,0.32), transparent 70%)",
              }}
            />
            <div className="relative flex items-center gap-3">
              {mode === "LIVE_CS" || showPreChatForm ? (
                <CsAvatar size="md" />
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 font-heading text-sm font-bold tracking-tight text-white">
                  T
                  <span
                    aria-hidden="true"
                    className="ml-0.5 inline-block h-2 w-2 rounded-[2px] bg-[#2DD4BF]"
                  />
                </div>
              )}

              <div>
                <p className="font-heading text-sm font-bold leading-tight text-white">
                  {mode === "LIVE_CS" || showPreChatForm
                    ? CS_DISPLAY_NAME
                    : "TechFixSoftware"}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-white/75">
                  {mode !== "LIVE_CS" && !showPreChatForm && (
                    <span
                      aria-hidden="true"
                      className={`inline-block h-2 w-2 rounded-full bg-[#2DD4BF] ${
                        botTyping ? "animate-ping" : ""
                      }`}
                    />
                  )}
                  {connectingCs ? (
                    <span className="font-medium text-[#2DD4BF]">Menghubungkan ke Dimas...</span>
                  ) : showCsTypingBubble ? (
                    <span className="font-medium text-[#2DD4BF]">Sedang mengetik...</span>
                  ) : botTyping ? (
                    <span className="font-medium text-[#2DD4BF]">Sedang mengetik...</span>
                  ) : mode === "LIVE_CS" ? (
                    sessionShortCode ? (
                      <span className="font-medium text-[#2DD4BF]">
                        Online &middot; #{sessionShortCode}
                      </span>
                    ) : (
                      <span className="font-medium text-[#2DD4BF]">Online &middot; Siap membantu</span>
                    )
                  ) : showPreChatForm ? (
                    <span className="font-medium text-[#2DD4BF]">Isi data sebelum chat CS</span>
                  ) : (
                    <span>Online &middot; siap membantu</span>
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                launcherRef.current?.focus();
              }}
              aria-label="Tutup jendela chat"
              className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white/85 transition-colors hover:bg-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2DD4BF]"
            >
              <IconX className="h-4 w-4" />
            </button>
          </header>

          {/* Area percakapan tunggal */}
          <div
            ref={listRef}
            className="flex max-h-[min(430px,calc(100dvh-13.5rem))] min-h-[250px] flex-col gap-2.5 overflow-y-auto bg-[#f4f7f6] px-3.5 py-3.5 sm:px-4 sm:py-4"
          >
            {messages.map((item) => {
              if (item.sender === "SYSTEM") {
                return (
                  <div key={item.id} className="my-1 flex justify-center">
                    <span className="rounded-full border border-[var(--color-border)] bg-white/90 px-3 py-1 text-center text-[11px] leading-snug text-[var(--color-muted)]">
                      {item.text}
                    </span>
                  </div>
                );
              }

              if (item.sender === "USER") {
                return (
                  <div key={item.id} className="flex flex-col items-end gap-1">
                    <div
                      className={`max-w-[82%] rounded-2xl rounded-br-sm bg-[#0F766E] px-3.5 py-2.5 text-sm font-medium leading-relaxed text-white shadow-xs ${
                        item.pending ? "opacity-75" : ""
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{item.text}</p>
                      {(item.pending || item.failed || (mode === "LIVE_CS" && item.time)) && (
                        <span className="mt-1 block text-right text-[10px] text-white/75">
                          {item.pending
                            ? "Mengirim..."
                            : item.failed
                              ? "Gagal terkirim"
                              : item.time}
                        </span>
                      )}
                    </div>
                    {item.failed && (
                      <button
                        type="button"
                        onClick={() => void sendLiveMessage(item.text, item.id)}
                        className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[var(--color-danger)] hover:underline"
                      >
                        <IconRefresh className="h-3 w-3" />
                        Coba kirim lagi
                      </button>
                    )}
                  </div>
                );
              }

              if (item.sender === "CS") {
                return (
                  <div key={item.id} className="flex items-end justify-start gap-2">
                    <CsAvatar size="sm" />
                    <div className="max-w-[82%] rounded-2xl rounded-bl-sm border border-[#0F766E]/25 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[var(--color-fg)] shadow-xs">
                      <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-[#eaf2ef] px-2 py-0.5 text-[10px] font-semibold text-[var(--color-secondary)]">
                        {CS_DISPLAY_NAME}
                      </span>
                      <p className="whitespace-pre-wrap break-words">{item.text}</p>
                      {item.time && (
                        <span className="mt-1 block text-[10px] text-[var(--color-muted)]">
                          {item.time}
                        </span>
                      )}
                    </div>
                  </div>
                );
              }

              return (
                <div key={item.id} className="flex justify-start">
                  <div className="max-w-[88%] space-y-2 rounded-2xl rounded-bl-sm border border-[var(--color-border)] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[var(--color-fg)] shadow-xs">
                    <p>{item.text}</p>

                    {item.links && item.links.length > 0 && (
                      <div className="flex flex-col gap-1 pt-0.5">
                        {item.links.map((link) => (
                          <Link
                            key={link.href}
                            href={link.href}
                            onClick={() => setOpen(false)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-secondary)] underline decoration-[var(--color-secondary)]/40 underline-offset-2 hover:text-[var(--color-accent)]"
                          >
                            {link.label}
                            <IconArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                          </Link>
                        ))}
                      </div>
                    )}

                    {(item.offerLiveCs || item.whatsappUrl) && !showPreChatForm && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {item.offerLiveCs && mode === "BOT" && (
                          <button
                            type="button"
                            disabled={connectingCs}
                            onClick={() => openPreChatForm(item.sourceUserText)}
                            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#0B1220] px-3.5 text-xs font-semibold text-white transition-all hover:bg-[#0F766E] active:scale-[0.98] disabled:opacity-50"
                          >
                            <IconHeadset className="h-4 w-4 shrink-0 text-[#2DD4BF]" />
                            Chat dengan CS
                          </button>
                        )}
                        {item.whatsappUrl && (
                          <TrackedWaLink
                            href={item.whatsappUrl}
                            source="bot_faq_wa"
                            captureSource="BOT_WA"
                            label={item.whatsappLabel || "bot_whatsapp"}
                            complaintHint={
                              item.sourceUserText
                                ? `Tanya via Bot FAQ lalu klik WA: "${item.sourceUserText}"`
                                : `Klik "${item.whatsappLabel || "Lanjut ke WhatsApp"}" dari Bot FAQ`
                            }
                            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0F766E] px-3.5 text-xs font-semibold text-white transition-all hover:bg-[#0D9488] active:scale-[0.98]"
                          >
                            <IconBrandWhatsapp className="h-4 w-4 shrink-0" />
                            {item.whatsappLabel || "Lanjut ke WhatsApp"}
                          </TrackedWaLink>
                        )}
                      </div>
                    )}

                    {item.time && (
                      <span className="block text-[11px] text-[var(--color-muted)]">
                        {item.time}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Form Pre-Chat Wajib (Nama, WhatsApp, Keluhan) di dalam UI chat */}
            {showPreChatForm && mode === "BOT" && (
              <form
                onSubmit={handlePreChatSubmit}
                className="animate-tab-in rounded-2xl border border-[#0F766E]/25 bg-white p-4 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-heading text-xs font-bold uppercase tracking-[0.04em] text-[var(--color-primary)]">
                    Data Sebelum Chat CS
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPreChatForm(false);
                      setSuggestions(DEFAULT_QUICK_PROMPTS);
                    }}
                    className="cursor-pointer text-[11px] font-medium text-[var(--color-muted)] hover:text-[var(--color-primary)]"
                  >
                    Batal
                  </button>
                </div>

                <div className="mt-2.5 space-y-2">
                  <div>
                    <label
                      htmlFor="tfs-pre-name"
                      className="mb-1 block text-[11px] font-semibold text-[var(--color-fg)]"
                    >
                      Nama <span className="text-[var(--color-danger)]">*</span>
                    </label>
                    <input
                      id="tfs-pre-name"
                      type="text"
                      required
                      value={preName}
                      onChange={(e) => setPreName(e.target.value)}
                      placeholder="Nama Anda"
                      maxLength={60}
                      className="h-9 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs text-[var(--color-fg)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="tfs-pre-phone"
                      className="mb-1 block text-[11px] font-semibold text-[var(--color-fg)]"
                    >
                      No. WhatsApp <span className="text-[var(--color-danger)]">*</span>
                    </label>
                    <input
                      id="tfs-pre-phone"
                      type="tel"
                      required
                      inputMode="tel"
                      value={prePhone}
                      onChange={(e) => setPrePhone(e.target.value)}
                      placeholder="0812xxxxxxxx"
                      maxLength={24}
                      className="h-9 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs text-[var(--color-fg)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="tfs-pre-complaint"
                      className="mb-1 block text-[11px] font-semibold text-[var(--color-fg)]"
                    >
                      Tipe HP & Keluhan <span className="text-[var(--color-danger)]">*</span>
                    </label>
                    <textarea
                      id="tfs-pre-complaint"
                      rows={2}
                      required
                      value={preComplaint}
                      onChange={(e) => setPreComplaint(e.target.value)}
                      placeholder="Contoh: Poco X3 Pro bootloop setelah update"
                      maxLength={600}
                      className="w-full resize-none rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 text-xs text-[var(--color-fg)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none"
                    />
                  </div>
                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    value={preHoneypot}
                    onChange={(e) => setPreHoneypot(e.target.value)}
                    className="hidden"
                  />
                </div>

                {preFormError && (
                  <p className="mt-2 text-[11px] font-medium text-[var(--color-danger)]">
                    {preFormError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={connectingCs}
                  className="mt-3 flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#0F766E] text-xs font-semibold text-white transition-all hover:bg-[#0D9488] active:scale-[0.98] disabled:opacity-50"
                >
                  <IconHeadset className="h-4 w-4 text-[#2DD4BF]" />
                  {connectingCs ? "Menghubungkan ke Dimas..." : "Mulai Chat dengan Dimas"}
                </button>
              </form>
            )}

            {/* Indikator Dimas (CS) sedang mengetik dengan avatar */}
            {showCsTypingBubble && (
              <div className="flex items-end justify-start gap-2" role="status" aria-live="polite">
                <CsAvatar size="sm" />
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-[#0F766E]/25 bg-white px-3.5 py-2.5 text-xs text-[var(--color-secondary)] shadow-xs">
                  <span className="font-medium">Dimas sedang mengetik</span>
                  <span className="inline-flex items-center gap-1" aria-hidden="true">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--color-accent)] [animation-delay:0ms]" />
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--color-accent)] [animation-delay:200ms]" />
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--color-accent)] [animation-delay:400ms]" />
                  </span>
                </div>
              </div>
            )}

            {/* Status halus saat sistem sedang memanggil CS (menit 1 - 3) */}
            {mode === "LIVE_CS" && csEscalated && !waFallback && !showCsTypingBubble && (
              <div
                className="flex justify-center"
                role="status"
                aria-live="polite"
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-[#0F766E]/20 bg-[#f0fdfa] px-3 py-1.5 text-[11px] font-medium text-[#0F766E]">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[#0F766E]" />
                  <span>Sedang menghubungi CS secara langsung, mohon tunggu sebentar...</span>
                </div>
              </div>
            )}

            {/* Kartu saran pindah ke WhatsApp otomatis setelah 3 menit belum dibalas */}
            {mode === "LIVE_CS" && waFallback && waFallbackUrl && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-3.5 shadow-xs">
                <p className="text-xs font-semibold text-emerald-950">
                  Butuh respon lebih cepat?
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-emerald-900/80">
                  Lanjutkan konsultasi langsung ke WhatsApp — nama, kode chat, dan keluhan Anda
                  sudah otomatis terisi.
                </p>
                <TrackedWaLink
                  href={waFallbackUrl}
                  source="live_chat_timeout_fallback"
                  captureSource="BOT_WA"
                  label="live_chat_3min_fallback"
                  complaintHint={`Fallback WA setelah 3 menit belum dibalas (Live Chat #${sessionShortCode || "-"})`}
                  className="mt-2.5 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-[#0F766E] px-4 text-xs font-semibold text-white transition-all hover:bg-[#0D9488] active:scale-[0.98]"
                >
                  <IconBrandWhatsapp className="h-4 w-4 shrink-0" />
                  Lanjut via WhatsApp Sekarang
                </TrackedWaLink>
              </div>
            )}

            {/* Indikator Bot sedang mengetik */}
            {!showCsTypingBubble && (botTyping || connectingCs) && (
              <div className="flex justify-start" role="status" aria-live="polite">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-[var(--color-border)] bg-white px-3.5 py-2.5 text-xs text-[var(--color-muted)] shadow-xs">
                  <span>{connectingCs ? "Menghubungkan ke Dimas" : "Sedang mengetik"}</span>
                  <span className="inline-flex items-center gap-1" aria-hidden="true">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--color-accent)] [animation-delay:0ms]" />
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--color-accent)] [animation-delay:200ms]" />
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--color-accent)] [animation-delay:400ms]" />
                  </span>
                </div>
              </div>
            )}

            {mode === "BOT" && !showPreChatForm && !botTyping && suggestions.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {suggestions.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendBotMessage(prompt)}
                    className="cursor-pointer rounded-full border border-[#0F766E]/25 bg-white px-3 py-1.5 text-left text-xs font-medium text-[var(--color-secondary)] transition-colors hover:border-[var(--color-accent)] hover:bg-[#eaf2ef] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
                  >
                    {prompt}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={connectingCs}
                  onClick={() => openPreChatForm()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0B1220] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#0F766E] active:scale-[0.98] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
                >
                  <IconHeadset className="h-3.5 w-3.5 shrink-0 text-[#2DD4BF]" />
                  Chat langsung dengan CS
                </button>
              </div>
            )}
          </div>

          {/* Input pesan tunggal */}
          {!showPreChatForm && (
            <form
              onSubmit={handleFormSubmit}
              className="border-t border-[#E2E8F0] bg-white px-3.5 pb-3 pt-3"
            >
              {liveError && (
                <p className="mb-2 text-xs font-medium text-[var(--color-danger)]">
                  {liveError}
                </p>
              )}
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder={mode === "LIVE_CS" ? "Tulis pesan ke Dimas..." : "Tulis pesan..."}
                  maxLength={mode === "LIVE_CS" ? 600 : 400}
                  aria-label="Tulis pesan"
                  className="h-11 flex-1 rounded-full border border-[#CBD5E1] bg-[#F4F7F6] px-4 text-sm text-[#0B1220] placeholder:text-[#5B6576] transition-colors focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                />
                <button
                  type="submit"
                  disabled={isBusy || !input.trim()}
                  aria-label="Kirim pesan"
                  className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#0F766E] text-white transition-all hover:bg-[#0D9488] active:scale-95 disabled:cursor-not-allowed disabled:bg-[#CBD5E1] disabled:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-1"
                >
                  <IconArrowUpRight className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#5B6576]">
                {mode === "LIVE_CS" ? (
                  <>
                    <span>
                      Terhubung ke <strong className="text-[#0B1220]">Dimas (CS)</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => resetLiveSession(false, "Anda kembali ke Asisten FAQ.")}
                      className="cursor-pointer font-semibold text-[#0F766E] hover:underline"
                    >
                      Tanya Bot FAQ
                    </button>
                  </>
                ) : (
                  <span className="w-full text-center">
                    Asisten <strong className="text-[#0B1220]">TechFixSoftware</strong>
                  </span>
                )}
              </div>
            </form>
          )}
        </section>
      )}

      {/* Floating launcher stack: WhatsApp + Chat (seragam rounded-full & kontras di semua surface) */}
      <div className="flex flex-col items-end gap-2.5">
        {!open && directWhatsappUrl && (
          <TrackedWaLink
            href={directWhatsappUrl}
            source="floating_wa_launcher"
            complaintHint="Klik tombol WhatsApp melayang (floating button)"
            title="Chat WhatsApp"
            aria-label="Chat WhatsApp TechFixSoftware"
            className="flex h-12 w-12 items-center justify-center rounded-full bg-[#15803D] text-white shadow-[0_10px_28px_rgba(21,128,61,0.36)] ring-2 ring-white/25 transition-all duration-150 hover:scale-[1.04] hover:bg-[#166534] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2DD4BF] focus-visible:ring-offset-2 sm:h-14 sm:w-14"
          >
            <IconBrandWhatsapp className="h-6 w-6 shrink-0" stroke={1.9} />
          </TrackedWaLink>
        )}
        <button
          ref={launcherRef}
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-controls="tfs-chat-panel"
          aria-label={open ? "Tutup jendela chat" : "Buka chat TechFixSoftware"}
          className={[
            "relative flex h-12 w-12 cursor-pointer items-center justify-center rounded-full shadow-[0_12px_30px_rgba(11,18,32,0.36)] ring-2 ring-white/25 transition-all duration-150 hover:scale-[1.04] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2DD4BF] focus-visible:ring-offset-2 sm:h-14 sm:w-14",
            open
              ? "bg-[#0B1220] text-white hover:bg-[#0F766E]"
              : "bg-[#0B1220] text-[#2DD4BF] hover:bg-[#0F766E] hover:text-white",
          ].join(" ")}
        >
          {open ? (
            <IconX className="h-6 w-6" stroke={2.25} />
          ) : (
            <IconMessageDots className="h-6 w-6" stroke={2.1} />
          )}

          {!open && unreadCsCount > 0 && (
            <span
              aria-label={`${unreadCsCount} balasan baru dari CS`}
              className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#B3261E] px-1 text-[11px] font-bold text-white ring-2 ring-white"
            >
              {unreadCsCount > 9 ? "9+" : unreadCsCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
