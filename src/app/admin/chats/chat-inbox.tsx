"use client";

import * as React from "react";
import Link from "next/link";
import {
  IconArrowLeft,
  IconArrowUpRight,
  IconBrandWhatsapp,
  IconCheck,
  IconCircleCheck,
  IconLayoutSidebarRight,
  IconMessageCircle,
  IconRefresh,
  IconSearch,
  IconUserPlus,
  IconUsers,
} from "@tabler/icons-react";
import { useAdminShell } from "@/components/admin/admin-shell";
import { getTicketCode } from "@/lib/service-receipt";
import {
  renderTemplateVariables,
  type QuickTemplateItem,
} from "@/lib/template-utils";
import { ChatLeadPanel, type ChatLinkedLeadDetail } from "./chat-lead-panel";

export interface AdminChatMessage {
  id: string;
  sender: "CUSTOMER" | "CS" | "BOT" | "SYSTEM";
  text: string;
  createdAt: string;
}

export interface LinkedLeadRef {
  id: string;
  status: string;
}

export interface AdminChatSummary {
  id: string;
  shortCode: string;
  customerName: string;
  customerPhone: string | null;
  pagePath: string | null;
  status: "OPEN" | "CLOSED";
  unreadByAdmin: number;
  lastMessageAt: string;
  createdAt: string;
  linkedLead?: LinkedLeadRef | null;
  lastMessage: AdminChatMessage | null;
}

interface AdminChatDetail {
  id: string;
  shortCode: string;
  customerName: string;
  customerPhone: string | null;
  pagePath: string | null;
  status: "OPEN" | "CLOSED";
  previousLeadsCount?: number;
  linkedLead?: ChatLinkedLeadDetail | null;
  messages: AdminChatMessage[];
}

function formatRelativeTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return "baru saja";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}j`;
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

function formatClock(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function ChatInbox({
  initialSessions,
  initialSelectedId,
  templates,
  services,
}: {
  initialSessions: AdminChatSummary[];
  initialSelectedId?: string;
  templates: QuickTemplateItem[];
  services: Array<{ id: string; name: string }>;
}) {
  const { openManualOrder } = useAdminShell();
  const [sessions, setSessions] = React.useState<AdminChatSummary[]>(initialSessions);
  const [filter, setFilter] = React.useState<"ALL" | "OPEN" | "CLOSED">("ALL");
  const [search, setSearch] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string | null>(() => {
    if (initialSelectedId && initialSessions.some((s) => s.id === initialSelectedId)) {
      return initialSelectedId;
    }
    return initialSessions[0]?.id ?? null;
  });
  const [detail, setDetail] = React.useState<AdminChatDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = React.useState(false);
  const [refreshingList, setRefreshingList] = React.useState(false);
  const [replyText, setReplyText] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [updatingStatus, setUpdatingStatus] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [mobileShowThread, setMobileShowThread] = React.useState(
    Boolean(initialSelectedId && initialSessions.some((s) => s.id === initialSelectedId))
  );
  const [desktopOrderOpen, setDesktopOrderOpen] = React.useState(true);
  const [overlayOrderOpen, setOverlayOrderOpen] = React.useState(false);
  const [slashIdx, setSlashIdx] = React.useState(0);
  const [slashDismissed, setSlashDismissed] = React.useState(false);

  const threadRef = React.useRef<HTMLDivElement>(null);
  const replyInputRef = React.useRef<HTMLTextAreaElement>(null);
  const lastTypingPingRef = React.useRef<number>(0);

  const notifyAdminTyping = React.useCallback((sessionId: string) => {
    const now = Date.now();
    if (now - lastTypingPingRef.current < 2000) return;
    lastTypingPingRef.current = now;
    void fetch(`/api/v1/admin/chats/${sessionId}/typing`, {
      method: "POST",
    }).catch(() => {});
  }, []);

  const fetchSessions = React.useCallback(async (manual = false) => {
    if (manual) setRefreshingList(true);
    try {
      const res = await fetch("/api/v1/admin/chats", { cache: "no-store" });
      if (!res.ok) return;
      const payload = (await res.json()) as {
        success?: boolean;
        data?: AdminChatSummary[];
      };
      if (payload.success && payload.data) {
        setSessions(payload.data);
      }
    } catch {
      // Abaikan error sementara saat polling
    } finally {
      if (manual) setRefreshingList(false);
    }
  }, []);

  const fetchDetail = React.useCallback(async (id: string, silent = false) => {
    if (!silent) setLoadingDetail(true);
    try {
      const res = await fetch(`/api/v1/admin/chats/${id}`, { cache: "no-store" });
      if (!res.ok) return;
      const payload = (await res.json()) as {
        success?: boolean;
        data?: AdminChatDetail;
      };
      if (payload.success && payload.data) {
        setDetail(payload.data);
        setSessions((prev) =>
          prev.map((s) =>
            s.id === id
              ? {
                  ...s,
                  unreadByAdmin: 0,
                  status: payload.data!.status,
                  linkedLead: payload.data!.linkedLead
                    ? {
                        id: payload.data!.linkedLead.id,
                        status: payload.data!.linkedLead.status,
                      }
                    : s.linkedLead,
                }
              : s
          )
        );
      }
    } catch {
      // Abaikan error jaringan sementara
    } finally {
      if (!silent) setLoadingDetail(false);
    }
  }, []);

  React.useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    void fetchDetail(selectedId, false);
  }, [selectedId, fetchDetail]);

  // Auto-refresh ringan setiap 2.5 detik saat tab aktif
  React.useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      void fetchSessions(false);
      if (selectedId) {
        void fetchDetail(selectedId, true);
      }
    }, 2500);

    return () => window.clearInterval(timer);
  }, [fetchDetail, fetchSessions, selectedId]);

  React.useEffect(() => {
    threadRef.current?.scrollTo({
      top: threadRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [detail?.messages.length]);

  const counts = React.useMemo(() => {
    let open = 0;
    let closed = 0;
    let unread = 0;
    for (const s of sessions) {
      if (s.status === "OPEN") open += 1;
      else closed += 1;
      unread += s.unreadByAdmin;
    }
    return { all: sessions.length, open, closed, unread };
  }, [sessions]);

  const filteredSessions = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return sessions.filter((s) => {
      if (filter !== "ALL" && s.status !== filter) return false;
      if (!q) return true;
      return (
        s.customerName.toLowerCase().includes(q) ||
        s.shortCode.toLowerCase().includes(q) ||
        (s.customerPhone?.toLowerCase().includes(q) ?? false) ||
        (s.lastMessage?.text.toLowerCase().includes(q) ?? false)
      );
    });
  }, [filter, search, sessions]);

  async function handleSendReply(event?: React.FormEvent) {
    event?.preventDefault();
    const text = replyText.trim();
    if (!text || !selectedId || sending) return;

    const tempId = `opt-${Date.now()}`;
    const optimisticMsg: AdminChatMessage = {
      id: tempId,
      sender: "CS",
      text,
      createdAt: new Date().toISOString(),
    };

    setReplyText("");
    setDetail((prev) =>
      prev
        ? {
            ...prev,
            status: "OPEN",
            messages: [...prev.messages, optimisticMsg],
          }
        : prev
    );

    setSending(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/v1/admin/chats/${selectedId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const payload = (await res.json()) as {
        success?: boolean;
        data?: AdminChatMessage;
        error?: { message?: string };
      };
      if (!res.ok || !payload.success || !payload.data) {
        throw new Error(payload.error?.message || "Gagal mengirim balasan.");
      }

      const saved = payload.data;
      setDetail((prev) =>
        prev
          ? {
              ...prev,
              status: "OPEN",
              messages: prev.messages.map((m) => (m.id === tempId ? saved : m)),
            }
          : prev
      );
      void fetchSessions(false);
    } catch (error) {
      setDetail((prev) =>
        prev
          ? {
              ...prev,
              messages: prev.messages.filter((m) => m.id !== tempId),
            }
          : prev
      );
      setReplyText(text);
      setErrorMsg(error instanceof Error ? error.message : "Gagal mengirim balasan.");
    } finally {
      setSending(false);
    }
  }

  const slashMatch = React.useMemo(() => {
    if (slashDismissed) return null;
    const match = replyText.match(/^\/([a-z0-9_]*)$/i);
    return match ? match[1].toLowerCase() : null;
  }, [replyText, slashDismissed]);

  const slashTemplates = React.useMemo(() => {
    if (slashMatch === null) return [];
    if (!slashMatch) return templates;
    return templates.filter(
      (tpl) =>
        tpl.command.toLowerCase().includes(slashMatch) ||
        tpl.label.toLowerCase().includes(slashMatch)
    );
  }, [slashMatch, templates]);

  const slashOpen = slashMatch !== null && slashTemplates.length > 0;

  React.useEffect(() => {
    setSlashIdx(0);
  }, [slashMatch]);

  const applyTemplate = React.useCallback(
    (tpl: QuickTemplateItem) => {
      const rendered = renderTemplateVariables(tpl.text, {
        nama: detail?.customerName,
        device: detail?.linkedLead?.deviceType,
        tiket: detail?.linkedLead ? getTicketCode(detail.linkedLead.id) : detail?.shortCode,
      });
      setReplyText(rendered);
      setSlashDismissed(true);
      replyInputRef.current?.focus();
    },
    [detail]
  );

  const handleOpenLinkOrder = React.useCallback(() => {
    if (!detail) return;
    const customerLines = detail.messages
      .filter((m) => m.sender === "CUSTOMER")
      .slice(-3)
      .map((m) => m.text)
      .join("\n");
    openManualOrder(
      {
        name: detail.customerName,
        phone: detail.customerPhone || "",
        complaint: customerLines || `Sesi Live Chat #${detail.shortCode}`,
        chatSessionId: detail.id,
        source: "LIVE_CHAT",
      },
      () => {
        void fetchDetail(detail.id, true);
        void fetchSessions(false);
      }
    );
  }, [detail, fetchDetail, fetchSessions, openManualOrder]);

  const handleToggleOrderPanel = () => {
    if (typeof window !== "undefined" && window.innerWidth >= 1280) {
      setDesktopOrderOpen((prev) => !prev);
    } else {
      setOverlayOrderOpen((prev) => !prev);
    }
  };

  async function handleToggleStatus() {
    if (!detail || updatingStatus) return;
    const nextStatus = detail.status === "OPEN" ? "CLOSED" : "OPEN";
    setUpdatingStatus(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/v1/admin/chats/${detail.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error("Gagal mengubah status sesi.");
      await Promise.all([fetchDetail(detail.id, true), fetchSessions(false)]);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Gagal mengubah status sesi.");
    } finally {
      setUpdatingStatus(false);
    }
  }

  const showDesktopThirdCol = Boolean(detail && desktopOrderOpen);

  return (
    <div
      className={`relative grid h-full min-h-0 flex-1 grid-cols-1 overflow-hidden bg-white lg:grid-cols-[320px_minmax(0,1fr)] ${
        showDesktopThirdCol
          ? "xl:grid-cols-[320px_minmax(0,1fr)_320px]"
          : "xl:grid-cols-[340px_minmax(0,1fr)]"
      }`}
    >
      {/* Pane Kiri: Daftar Sesi (Independent Scroll) */}
      <section
        aria-label="Daftar percakapan Live Chat"
        className={`min-h-0 flex-col border-slate-200/80 bg-[#f8faf9] lg:border-r ${
          mobileShowThread ? "hidden lg:flex" : "flex"
        }`}
      >
        {/* Header Pencarian & Filter */}
        <div className="shrink-0 space-y-3 border-b border-slate-200/80 bg-white p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-slate-600">
                Percakapan
              </h2>
              <span className="font-mono text-xs font-semibold text-[#0b1220] tabular-nums">
                {counts.all}
              </span>
              {counts.unread > 0 && (
                <span className="rounded-full bg-[#0f766e] px-2 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums">
                  {counts.unread} baru
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => void fetchSessions(true)}
              aria-label="Muat ulang daftar percakapan"
              title="Muat ulang daftar percakapan"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-[#0b1220] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
            >
              <IconRefresh className={`h-3.5 w-3.5 ${refreshingList ? "animate-spin" : ""}`} />
            </button>
          </div>

          <div className="relative">
            <label htmlFor="chat-search-input" className="sr-only">
              Cari percakapan berdasarkan nama, nomor WA, atau kode sesi
            </label>
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="chat-search-input"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, WA, atau #kode..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-[#f8faf9] pl-9 pr-3 text-xs text-[#0b1220] caret-[#0f766e] placeholder:text-slate-500 focus:border-[#0f766e] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20"
            />
          </div>

          <div
            role="tablist"
            aria-label="Filter status percakapan"
            className="grid grid-cols-3 gap-1 rounded-lg bg-[#eef3f1] p-1"
          >
            {(
              [
                { key: "ALL", label: "Semua", count: counts.all },
                { key: "OPEN", label: "Aktif", count: counts.open },
                { key: "CLOSED", label: "Ditutup", count: counts.closed },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={filter === tab.key}
                onClick={() => setFilter(tab.key)}
                className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-md py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] ${
                  filter === tab.key
                    ? "bg-white font-semibold text-[#0b1220] shadow-2xs"
                    : "text-slate-600 hover:text-[#0b1220]"
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* List Sesi Scroll Penuh */}
        <div className="min-h-0 flex-1 divide-y divide-slate-200/70 overflow-y-auto">
          {filteredSessions.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 py-12 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500">
                <IconMessageCircle className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#0b1220]">
                {search.trim() ? "Tidak ada hasil pencarian" : "Belum ada percakapan"}
              </p>
              <p className="mt-1 max-w-[240px] text-xs leading-relaxed text-slate-600">
                {search.trim()
                  ? "Coba kata kunci lain atau hapus pencarian."
                  : "Sesi baru dari widget Live CS website langsung tampil di sini dan otomatis tersimpan ke Leads."}
              </p>
            </div>
          ) : (
            filteredSessions.map((item) => {
              const active = item.id === selectedId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setMobileShowThread(true);
                  }}
                  aria-current={active ? "true" : undefined}
                  className={`flex w-full cursor-pointer items-start gap-3 px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0f766e] ${
                    active ? "bg-[#e7f3ef]" : "bg-transparent hover:bg-white"
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      active
                        ? "bg-[#0f766e] text-white"
                        : item.unreadByAdmin > 0
                          ? "bg-[#0b1220] text-white"
                          : "border border-slate-200 bg-white text-slate-700"
                    }`}
                  >
                    {getInitials(item.customerName)}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-[#0b1220]">
                          {item.customerName}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-slate-500">
                          #{item.shortCode}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-slate-500 tabular-nums">
                        {formatRelativeTime(item.lastMessageAt)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs text-slate-600">
                        {item.lastMessage
                          ? `${item.lastMessage.sender === "CS" ? "Anda: " : ""}${item.lastMessage.text}`
                          : "Belum ada pesan"}
                      </p>
                      <div className="flex shrink-0 items-center gap-1">
                        {item.linkedLead && (
                          <span className="rounded border border-teal-200 bg-teal-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-teal-800">
                            Lead
                          </span>
                        )}
                        {item.unreadByAdmin > 0 && (
                          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#0f766e] px-1.5 font-mono text-[10px] font-bold text-white tabular-nums">
                            {item.unreadByAdmin}
                          </span>
                        )}
                        {item.status === "CLOSED" && (
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                            Tutup
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Pane Kanan: Ruang Percakapan Penuh */}
      <section
        aria-label="Ruang percakapan aktif"
        className={`min-h-0 flex-1 flex-col bg-white ${
          mobileShowThread ? "flex" : "hidden lg:flex"
        }`}
      >
        {loadingDetail && !detail ? (
          <div
            role="status"
            aria-busy="true"
            aria-label="Memuat percakapan"
            className="flex flex-1 flex-col bg-[#f4f7f6]"
          >
            <div className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-200/80 bg-white px-5">
              <div className="h-9 w-9 animate-pulse rounded-full bg-slate-200" />
              <div className="space-y-1.5">
                <div className="h-3.5 w-36 animate-pulse rounded bg-slate-200" />
                <div className="h-2.5 w-24 animate-pulse rounded bg-slate-100" />
              </div>
            </div>
            <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-3 p-6">
              <div className="h-14 w-2/3 animate-pulse rounded-2xl bg-white" />
              <div className="ml-auto h-12 w-1/2 animate-pulse rounded-2xl bg-slate-200" />
              <div className="h-16 w-3/5 animate-pulse rounded-2xl bg-white" />
            </div>
          </div>
        ) : !detail ? (
          <div className="flex flex-1 flex-col items-center justify-center bg-[#f4f7f6] p-8 text-center">
            <div className="max-w-md space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0f766e]">
                <IconMessageCircle className="h-6 w-6" />
              </div>
              <div className="space-y-1.5">
                <h2 className="font-heading text-base font-bold text-[#0b1220]">
                  {sessions.length === 0
                    ? "Menunggu percakapan Live CS masuk"
                    : "Pilih percakapan di panel kiri"}
                </h2>
                <p className="text-xs leading-relaxed text-slate-600">
                  Balasan dari sini maupun lewat Reply Telegram langsung muncul real-time di layar
                  customer, dan data prospek otomatis tersimpan permanen di{" "}
                  <Link href="/admin/leads" className="font-semibold text-[#0f766e] hover:underline">
                    Leads &amp; Order
                  </Link>
                  .
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void fetchSessions(true)}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-[#0b1220] transition-colors hover:bg-slate-50"
                >
                  <IconRefresh className={`h-3.5 w-3.5 ${refreshingList ? "animate-spin" : ""}`} />
                  <span>Cek Pesan Masuk</span>
                </button>
                <Link
                  href="/admin/leads"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0b1220] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#16233b]"
                >
                  <IconUsers className="h-3.5 w-3.5" />
                  <span>Lihat Leads Otomatis</span>
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Header Thread Sticky */}
            <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-4 py-3 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileShowThread(false)}
                  aria-label="Kembali ke daftar percakapan"
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-[#0b1220] hover:bg-slate-50 lg:hidden"
                >
                  <IconArrowLeft className="h-4 w-4" />
                </button>
                <div
                  aria-hidden="true"
                  className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0f766e] text-xs font-bold text-white sm:flex"
                >
                  {getInitials(detail.customerName)}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-heading text-sm font-bold text-[#0b1220]">
                      {detail.customerName}
                    </h2>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                      #{detail.shortCode}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        detail.status === "OPEN"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {detail.status === "OPEN" ? "Aktif" : "Ditutup"}
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-600">
                    {detail.customerPhone && (
                      <a
                        href={`https://wa.me/${detail.customerPhone}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-emerald-700 hover:underline"
                      >
                        <IconBrandWhatsapp className="h-3.5 w-3.5" />
                        {detail.customerPhone}
                      </a>
                    )}
                    {detail.pagePath && (
                      <span className="truncate text-[11px] text-slate-500">
                        Halaman: <code className="font-mono text-slate-700">{detail.pagePath}</code>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {detail.linkedLead ? (
                  <Link
                    href={`/admin/leads?lead=${detail.linkedLead.id}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 text-xs font-semibold text-teal-900 transition-colors hover:bg-teal-100"
                  >
                    <IconUsers className="h-3.5 w-3.5 text-teal-700" />
                    <span>Lead #{getTicketCode(detail.linkedLead.id)}</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={handleOpenLinkOrder}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 text-xs font-semibold text-teal-900 transition-colors hover:bg-teal-100"
                  >
                    <IconUserPlus className="h-3.5 w-3.5 text-teal-700" />
                    <span>Tautkan ke Lead</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleToggleOrderPanel}
                  title="Tampilkan atau sembunyikan panel Info Order"
                  className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                    desktopOrderOpen || overlayOrderOpen
                      ? "border-[#0f766e]/40 bg-[#e7f3ef] text-[#0f766e]"
                      : "border-slate-200 bg-white text-[#0b1220] hover:bg-slate-50"
                  }`}
                >
                  <IconLayoutSidebarRight className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Info Order</span>
                </button>

                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={handleToggleStatus}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0b1220] transition-colors hover:bg-slate-50 disabled:opacity-50"
                >
                  {detail.status === "OPEN" ? (
                    <>
                      <IconCircleCheck className="h-3.5 w-3.5 text-[#0f766e]" />
                      <span>Tutup Sesi</span>
                    </>
                  ) : (
                    <>
                      <IconCheck className="h-3.5 w-3.5 text-[#0f766e]" />
                      <span>Buka Lagi</span>
                    </>
                  )}
                </button>
              </div>
            </header>

            {/* Stream Pesan Full-Height (Independent Scroll) */}
            <div
              ref={threadRef}
              className="min-h-0 flex-1 overflow-y-auto bg-[#f4f7f6] px-4 py-5 sm:px-6"
            >
              <div className="mx-auto flex w-full max-w-4xl flex-col gap-3">
                {detail.messages.map((msg) => {
                  if (msg.sender === "SYSTEM") {
                    return (
                      <div key={msg.id} className="my-1 flex justify-center">
                        <span className="rounded-full border border-slate-200/90 bg-white px-3.5 py-1 text-center text-[11px] font-medium text-slate-600">
                          {msg.text}
                        </span>
                      </div>
                    );
                  }

                  const isAdmin = msg.sender === "CS";
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isAdmin ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[82%] sm:max-w-[70ch] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                          isAdmin
                            ? "rounded-br-sm bg-[#0b1220] text-white"
                            : "rounded-bl-sm border border-slate-200/90 bg-white text-[#0b1220]"
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                        <span
                          className={`mt-1 block font-mono text-[10px] tabular-nums ${
                            isAdmin ? "text-right text-slate-300" : "text-slate-500"
                          }`}
                        >
                          {isAdmin ? "CS · " : ""}
                          {formatClock(msg.createdAt)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Composer Dock Pinned di Bawah */}
            <div className="shrink-0 border-t border-slate-200/80 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
              <div className="mx-auto w-full max-w-4xl space-y-2.5">
                {/* Strip Horizontal Template Fast Response */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  <span className="shrink-0 pr-1 text-[11px] font-semibold text-slate-500">
                    Fast Reply:
                  </span>
                  {templates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      title={`/${tpl.command} — ${tpl.text}`}
                      onClick={() => applyTemplate(tpl)}
                      className="shrink-0 cursor-pointer whitespace-nowrap rounded-full border border-slate-200 bg-[#f8faf9] px-2.5 py-1 text-[11px] font-medium text-[#0b1220] transition-colors hover:border-[#0f766e] hover:bg-[#e7f3ef] hover:text-[#0f766e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>

                {errorMsg && (
                  <p role="alert" className="text-xs font-medium text-rose-700">
                    {errorMsg}
                  </p>
                )}

                <div className="relative">
                  {slashOpen && (
                    <div
                      role="listbox"
                      aria-label="Pilih template balasan cepat"
                      className="absolute bottom-full left-0 right-0 z-20 mb-2 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
                    >
                      <div className="flex items-center justify-between px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        <span>Template Balasan Cepat</span>
                        <span className="font-mono">↑↓ pilih · Enter isi · Esc tutup</span>
                      </div>
                      {slashTemplates.map((tpl, idx) => {
                        const isSelected = idx === slashIdx;
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              applyTemplate(tpl);
                            }}
                            onMouseEnter={() => setSlashIdx(idx)}
                            className={`flex w-full cursor-pointer items-start justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors ${
                              isSelected
                                ? "bg-[#e7f3ef] text-[#0b1220]"
                                : "text-[#0b1220] hover:bg-slate-50"
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-semibold text-[#0f766e]">
                                  /{tpl.command}
                                </span>
                                <span className="truncate text-xs font-semibold text-[#0b1220]">
                                  {tpl.label}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-[11px] text-slate-600">
                                {tpl.text}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <form onSubmit={handleSendReply} className="flex items-end gap-2.5">
                    <label htmlFor="cs-reply-input" className="sr-only">
                      Tulis balasan ke customer
                    </label>
                    <textarea
                      id="cs-reply-input"
                      ref={replyInputRef}
                      rows={1}
                      value={replyText}
                      onChange={(e) => {
                        const val = e.target.value;
                        setReplyText(val);
                        setSlashDismissed(false);
                        if (val.trim() && detail.status === "OPEN") {
                          notifyAdminTyping(detail.id);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.nativeEvent.isComposing || e.keyCode === 229) {
                          return;
                        }
                        if (slashOpen) {
                          if (e.key === "ArrowDown") {
                            e.preventDefault();
                            setSlashIdx((prev) => (prev + 1) % slashTemplates.length);
                            return;
                          }
                          if (e.key === "ArrowUp") {
                            e.preventDefault();
                            setSlashIdx(
                              (prev) => (prev - 1 + slashTemplates.length) % slashTemplates.length
                            );
                            return;
                          }
                          if (e.key === "Enter" || e.key === "Tab") {
                            e.preventDefault();
                            const chosen =
                              slashTemplates[Math.min(slashIdx, slashTemplates.length - 1)];
                            if (chosen) applyTemplate(chosen);
                            return;
                          }
                          if (e.key === "Escape") {
                            e.preventDefault();
                            setSlashDismissed(true);
                            return;
                          }
                        }
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          void handleSendReply();
                        }
                      }}
                      placeholder="Tulis balasan atau ketik / untuk template... (Enter kirim, Shift+Enter baris baru)"
                      maxLength={1200}
                      className="min-h-[42px] max-h-36 w-full flex-1 resize-none rounded-xl border border-slate-300 bg-[#f8faf9] px-3.5 py-2.5 text-sm leading-snug text-[#0b1220] caret-[#0f766e] placeholder:text-slate-500 [field-sizing:content] focus:border-[#0f766e] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20"
                    />
                    <button
                      type="submit"
                      disabled={sending || !replyText.trim()}
                      className="inline-flex h-[42px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0b1220] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0f766e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <span>{sending ? "Mengirim..." : "Kirim"}</span>
                      <IconArrowUpRight className="h-4 w-4" />
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Kolom 3 Desktop: Panel Info Order */}
      {showDesktopThirdCol && detail && (
        <div className="hidden min-h-0 xl:flex xl:flex-col">
          <ChatLeadPanel
            lead={detail.linkedLead ?? null}
            previousLeadsCount={detail.previousLeadsCount ?? 0}
            services={services}
            onLinkOrder={handleOpenLinkOrder}
            onLeadSaved={() => {
              void fetchDetail(detail.id, true);
              void fetchSessions(false);
            }}
            onInsertReceiptToChat={(text) => {
              setReplyText(text);
              replyInputRef.current?.focus();
            }}
            onClose={() => setDesktopOrderOpen(false)}
          />
        </div>
      )}

      {/* Overlay Drawer Info Order untuk layar < xl */}
      {overlayOrderOpen && detail && (
        <div className="fixed inset-0 z-40 flex justify-end bg-[#0b1220]/30 backdrop-blur-[1px] xl:hidden">
          <div
            className="flex-1"
            onClick={() => setOverlayOrderOpen(false)}
            aria-hidden="true"
          />
          <div className="flex h-full w-full max-w-[340px] flex-col bg-[#f8faf9] shadow-xl">
            <ChatLeadPanel
              lead={detail.linkedLead ?? null}
              previousLeadsCount={detail.previousLeadsCount ?? 0}
              services={services}
              onLinkOrder={() => {
                setOverlayOrderOpen(false);
                handleOpenLinkOrder();
              }}
              onLeadSaved={() => {
                void fetchDetail(detail.id, true);
                void fetchSessions(false);
              }}
              onInsertReceiptToChat={(text) => {
                setReplyText(text);
                setOverlayOrderOpen(false);
                replyInputRef.current?.focus();
              }}
              onClose={() => setOverlayOrderOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
