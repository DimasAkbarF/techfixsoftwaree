"use client";

import * as React from "react";
import {
  IconArrowLeft,
  IconArrowUpRight,
  IconBrandWhatsapp,
  IconCheck,
  IconCircleCheck,
  IconMessageCircle,
  IconRefresh,
  IconSearch,
} from "@tabler/icons-react";
import { CS_TEMPLATES } from "@/lib/cs-templates";

export interface AdminChatMessage {
  id: string;
  sender: "CUSTOMER" | "CS" | "BOT" | "SYSTEM";
  text: string;
  createdAt: string;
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
  lastMessage: AdminChatMessage | null;
}

interface AdminChatDetail {
  id: string;
  shortCode: string;
  customerName: string;
  customerPhone: string | null;
  pagePath: string | null;
  status: "OPEN" | "CLOSED";
  messages: AdminChatMessage[];
}

function formatRelativeTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return "baru saja";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

function formatClock(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

export function ChatInbox({ initialSessions }: { initialSessions: AdminChatSummary[] }) {
  const [sessions, setSessions] = React.useState<AdminChatSummary[]>(initialSessions);
  const [filter, setFilter] = React.useState<"ALL" | "OPEN" | "CLOSED">("ALL");
  const [search, setSearch] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string | null>(
    initialSessions[0]?.id ?? null
  );
  const [detail, setDetail] = React.useState<AdminChatDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = React.useState(false);
  const [replyText, setReplyText] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [updatingStatus, setUpdatingStatus] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [mobileShowThread, setMobileShowThread] = React.useState(false);

  const threadRef = React.useRef<HTMLDivElement>(null);
  const lastTypingPingRef = React.useRef<number>(0);

  const notifyAdminTyping = React.useCallback((sessionId: string) => {
    const now = Date.now();
    if (now - lastTypingPingRef.current < 2000) return;
    lastTypingPingRef.current = now;
    void fetch(`/api/v1/admin/chats/${sessionId}/typing`, {
      method: "POST",
    }).catch(() => {});
  }, []);

  const fetchSessions = React.useCallback(async () => {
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
              ? { ...s, unreadByAdmin: 0, status: payload.data!.status }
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
      void fetchSessions();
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

  const filteredSessions = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return sessions.filter((s) => {
      if (filter !== "ALL" && s.status !== filter) return false;
      if (!q) return true;
      return (
        s.customerName.toLowerCase().includes(q) ||
        s.shortCode.toLowerCase().includes(q) ||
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
      void fetchSessions();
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
      await Promise.all([fetchDetail(detail.id, true), fetchSessions()]);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Gagal mengubah status sesi.");
    } finally {
      setUpdatingStatus(false);
    }
  }

  const totalUnread = sessions.reduce((acc, s) => acc + s.unreadByAdmin, 0);

  return (
    <div className="grid min-h-[560px] grid-cols-1 overflow-hidden rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] lg:grid-cols-[320px_1fr]">
      {/* Kolom Kiri: Daftar Sesi */}
      <div
        className={`flex flex-col border-b border-[var(--color-border)] lg:border-b-0 lg:border-r ${
          mobileShowThread ? "hidden lg:flex" : "flex"
        }`}
      >
        <div className="space-y-3 border-b border-[var(--color-border)] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--color-muted)]">
              Percakapan ({sessions.length})
              {totalUnread > 0 && (
                <span className="ml-1.5 rounded-full bg-[var(--color-accent)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {totalUnread} baru
                </span>
              )}
            </span>
            <button
              type="button"
              onClick={() => void fetchSessions()}
              title="Refresh daftar chat"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-[var(--color-border)] text-[var(--color-muted)] hover:bg-[#F1F4F6] hover:text-[var(--color-primary)]"
            >
              <IconRefresh className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="relative">
            <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau #kode..."
              className="h-9 w-full rounded-[var(--radius)] border border-[var(--color-border)] bg-white pl-8 pr-3 text-xs text-[var(--color-fg)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-[var(--radius)] bg-[#EEF2F1] p-1">
            {(
              [
                { key: "ALL", label: "Semua" },
                { key: "OPEN", label: "Aktif" },
                { key: "CLOSED", label: "Ditutup" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`cursor-pointer rounded py-1 text-xs font-medium transition-colors ${
                  filter === tab.key
                    ? "bg-white text-[var(--color-primary)] shadow-xs"
                    : "text-[var(--color-muted)] hover:text-[var(--color-primary)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[520px] flex-1 divide-y divide-[var(--color-border)] overflow-y-auto">
          {filteredSessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <IconMessageCircle className="h-8 w-8 text-[var(--color-muted)]/50" />
              <p className="mt-2 text-sm font-medium text-[var(--color-primary)]">
                Belum ada percakapan
              </p>
              <p className="mt-1 text-xs text-[var(--color-muted)]">
                Chat dari customer yang memilih mode Live CS akan muncul di sini.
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
                  className={`flex w-full cursor-pointer flex-col gap-1 px-3.5 py-3 text-left transition-colors ${
                    active ? "bg-[#eaf2ef]" : "hover:bg-[#F4F7F6]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate text-sm font-semibold text-[var(--color-primary)]">
                        {item.customerName}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] text-[var(--color-muted)]">
                        #{item.shortCode}
                      </span>
                    </div>
                    <span className="shrink-0 text-[11px] text-[var(--color-muted)]">
                      {formatRelativeTime(item.lastMessageAt)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs text-[var(--color-muted)]">
                      {item.lastMessage
                        ? `${item.lastMessage.sender === "CS" ? "Anda: " : ""}${item.lastMessage.text}`
                        : "Belum ada pesan"}
                    </p>
                    <div className="flex shrink-0 items-center gap-1">
                      {item.unreadByAdmin > 0 && (
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-accent)] px-1.5 text-[10px] font-bold text-white">
                          {item.unreadByAdmin}
                        </span>
                      )}
                      {item.status === "CLOSED" && (
                        <span className="rounded bg-[#E5E7EB] px-1.5 py-0.5 text-[10px] font-medium text-[#4B5563]">
                          Tutup
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Kolom Kanan: Detail Thread & Form Balas */}
      <div
        className={`flex flex-col bg-white ${
          mobileShowThread ? "flex" : "hidden lg:flex"
        }`}
      >
        {!detail ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <IconMessageCircle className="h-10 w-10 text-[var(--color-muted)]/40" />
            <p className="mt-3 text-sm font-semibold text-[var(--color-primary)]">
              {loadingDetail ? "Memuat percakapan..." : "Pilih percakapan di sebelah kiri"}
            </p>
            <p className="mt-1 max-w-sm text-xs text-[var(--color-muted)]">
              Setiap balasan dari sini maupun dari Reply Telegram akan langsung tampil di jendela chat customer.
            </p>
          </div>
        ) : (
          <>
            {/* Header Thread */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setMobileShowThread(false)}
                  aria-label="Kembali ke daftar chat"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[var(--color-border)] text-[var(--color-primary)] lg:hidden"
                >
                  <IconArrowLeft className="h-4 w-4" />
                </button>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-heading text-sm font-bold text-[var(--color-primary)]">
                      {detail.customerName}
                    </h2>
                    <span className="rounded bg-[#EEF2F1] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--color-muted)]">
                      #{detail.shortCode}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        detail.status === "OPEN"
                          ? "bg-[#DCFCE7] text-[#166534]"
                          : "bg-[#E5E7EB] text-[#4B5563]"
                      }`}
                    >
                      {detail.status === "OPEN" ? "Aktif" : "Ditutup"}
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--color-muted)]">
                    {detail.customerPhone && (
                      <a
                        href={`https://wa.me/${detail.customerPhone}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#15803D] hover:underline"
                      >
                        <IconBrandWhatsapp className="h-3.5 w-3.5" />
                        {detail.customerPhone}
                      </a>
                    )}
                    {detail.pagePath && (
                      <span>
                        Halaman: <code className="font-mono">{detail.pagePath}</code>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={updatingStatus}
                onClick={handleToggleStatus}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-xs font-semibold text-[var(--color-primary)] transition-colors hover:bg-[#F4F7F6] disabled:opacity-50"
              >
                {detail.status === "OPEN" ? (
                  <>
                    <IconCircleCheck className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                    Tutup Sesi
                  </>
                ) : (
                  <>
                    <IconCheck className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                    Buka Lagi
                  </>
                )}
              </button>
            </div>

            {/* Area Pesan */}
            <div
              ref={threadRef}
              className="flex max-h-[380px] min-h-[300px] flex-1 flex-col gap-2.5 overflow-y-auto bg-[#f4f7f6] p-4"
            >
              {detail.messages.map((msg) => {
                if (msg.sender === "SYSTEM") {
                  return (
                    <div key={msg.id} className="my-1 flex justify-center">
                      <span className="rounded-full border border-[var(--color-border)] bg-white px-3 py-1 text-center text-[11px] text-[var(--color-muted)]">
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
                      className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-xs ${
                        isAdmin
                          ? "rounded-br-sm bg-[#0B1220] text-white"
                          : "rounded-bl-sm border border-[var(--color-border)] bg-white text-[var(--color-fg)]"
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                      <span
                        className={`mt-1 block text-[10px] ${
                          isAdmin ? "text-right text-white/65" : "text-[var(--color-muted)]"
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

            {/* Quick Reply & Input */}
            <div className="border-t border-[var(--color-border)] bg-white p-3.5">
              <div className="mb-2.5">
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--color-muted)]">
                  Template Fast Response (klik untuk isi)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {CS_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.command}
                      type="button"
                      title={tpl.text}
                      onClick={() => setReplyText(tpl.text)}
                      className="cursor-pointer rounded-full border border-[var(--color-border)] bg-[#F8FAF9] px-2.5 py-1 text-[11px] font-medium text-[var(--color-primary)] transition-colors hover:border-[var(--color-accent)] hover:bg-[#eaf2ef] hover:text-[var(--color-secondary)]"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              {errorMsg && (
                <p className="mb-2 text-xs font-medium text-[var(--color-danger)]">
                  {errorMsg}
                </p>
              )}

              <form onSubmit={handleSendReply} className="flex items-end gap-2">
                <textarea
                  rows={2}
                  value={replyText}
                  onChange={(e) => {
                    const val = e.target.value;
                    setReplyText(val);
                    if (val.trim() && detail?.status === "OPEN") {
                      notifyAdminTyping(detail.id);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void handleSendReply();
                    }
                  }}
                  placeholder="Tulis balasan ke customer... (Enter untuk kirim, Shift+Enter baris baru)"
                  maxLength={1200}
                  className="flex-1 resize-none rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-fg)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/20"
                />
                <button
                  type="submit"
                  disabled={sending || !replyText.trim()}
                  className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-[var(--radius)] bg-[#0B1220] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0F766E] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span>{sending ? "Mengirim..." : "Kirim"}</span>
                  <IconArrowUpRight className="h-4 w-4" />
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
