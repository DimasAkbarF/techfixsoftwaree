"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  IconBellOff,
  IconPhoneCall,
  IconVolume,
  IconX,
} from "@tabler/icons-react";
import { callRingtone } from "@/lib/ringtone";

interface PendingChatCall {
  id: string;
  shortCode: string;
  customerName: string;
  customerPhone: string | null;
  waitingSince: string;
  waitedSec: number;
  lastMessageText: string;
  escalationCount: number;
}

function formatWaitDuration(totalSec: number) {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function AdminCallAlert() {
  const router = useRouter();
  const [calls, setCalls] = React.useState<PendingChatCall[]>([]);
  const [audioBlocked, setAudioBlocked] = React.useState(false);
  const [ackingId, setAckingId] = React.useState<string | null>(null);
  const [tick, setTick] = React.useState(0);
  const notifiedIdsRef = React.useRef<Set<string>>(new Set());

  // Unlock AudioContext pada interaksi pertama admin di halaman /admin
  React.useEffect(() => {
    const unlock = () => {
      callRingtone.unlock();
      if (calls.length > 0 && audioBlocked) {
        const played = callRingtone.playOnce();
        if (played) setAudioBlocked(false);
      }
    };
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [audioBlocked, calls.length]);

  // Polling ringan setiap 4 detik untuk mengecek panggilan Live Chat yang melewati batas waktu
  const fetchPendingCalls = React.useCallback(async () => {
    try {
      const res = await fetch("/api/v1/admin/chats/pending-calls", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const payload = (await res.json()) as {
        success?: boolean;
        data?: { enabled?: boolean; calls?: PendingChatCall[] };
      };
      if (payload.success && payload.data) {
        const nextCalls = payload.data.calls ?? [];
        setCalls(nextCalls);

        // Kirim desktop notification untuk panggilan baru jika izin sudah diberikan
        if (
          typeof window !== "undefined" &&
          "Notification" in window &&
          Notification.permission === "granted"
        ) {
          for (const call of nextCalls) {
            if (!notifiedIdsRef.current.has(call.id)) {
              notifiedIdsRef.current.add(call.id);
              try {
                const notif = new Notification(
                  `Panggilan Live Chat [#${call.shortCode}]`,
                  {
                    body: `${call.customerName} menunggu balasan: "${call.lastMessageText.slice(0, 90)}"`,
                    tag: `tfs-call-${call.id}`,
                    requireInteraction: true,
                  }
                );
                notif.onclick = () => {
                  window.focus();
                  router.push(`/admin/chats?session=${encodeURIComponent(call.id)}`);
                  notif.close();
                };
              } catch {
                // Abaikan jika browser membatasi Notification constructor
              }
            }
          }
        }
      }
    } catch {
      // Abaikan error jaringan sementara
    }
  }, [router]);

  React.useEffect(() => {
    void fetchPendingCalls();
    const interval = window.setInterval(() => {
      void fetchPendingCalls();
    }, 4000);
    return () => window.clearInterval(interval);
  }, [fetchPendingCalls]);

  // Mulai / hentikan dering otomatis mengikuti daftar pending calls
  React.useEffect(() => {
    if (calls.length > 0) {
      const started = callRingtone.startLoop();
      if (!started) {
        setAudioBlocked(true);
      } else {
        setAudioBlocked(false);
      }
    } else {
      callRingtone.stop();
      setAudioBlocked(false);
    }

    return () => {
      callRingtone.stop();
    };
  }, [calls.length]);

  // Update stopwatch tunggu setiap 1 detik saat banner tampil
  React.useEffect(() => {
    if (calls.length === 0) return;
    const t = window.setInterval(() => setTick((v) => v + 1), 1000);
    return () => window.clearInterval(t);
  }, [calls.length]);

  async function handleAcknowledge(callId: string, openChat: boolean) {
    setAckingId(callId);
    callRingtone.stop();
    try {
      await fetch(`/api/v1/admin/chats/${encodeURIComponent(callId)}/ack-call`, {
        method: "POST",
      });
    } catch {
      // Tetap lanjutkan UI
    } finally {
      setCalls((prev) => prev.filter((c) => c.id !== callId));
      setAckingId(null);
      if (openChat) {
        router.push(`/admin/chats?session=${encodeURIComponent(callId)}`);
      }
    }
  }

  if (calls.length === 0) return null;

  const activeCall = calls[0];
  const liveWaitedSec = Math.max(
    activeCall.waitedSec,
    Math.floor((Date.now() - new Date(activeCall.waitingSince).getTime()) / 1000)
  );
  // Gunakan tick agar stopwatch ter-render tiap detik
  void tick;

  return (
    <div
      role="alertdialog"
      aria-live="assertive"
      aria-label="Panggilan Live Chat Masuk"
      className="fixed bottom-4 right-4 z-50 w-[min(390px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-rose-500/40 bg-[#0b1220] text-white shadow-2xl ring-4 ring-rose-500/20"
    >
      <div className="flex items-start gap-3 p-4">
        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose-500 text-white shadow-lg">
          <span
            aria-hidden="true"
            className="absolute inset-0 animate-ping rounded-full bg-rose-400 opacity-60"
          />
          <IconPhoneCall className="relative h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-rose-300">
              Panggilan Live Chat Masuk
            </span>
            <span className="rounded-full bg-rose-500/20 px-2 py-0.5 font-mono text-[11px] font-semibold text-rose-200">
              {formatWaitDuration(liveWaitedSec)}
            </span>
          </div>

          <p className="mt-1 truncate text-sm font-semibold text-white">
            {activeCall.customerName}{" "}
            <span className="font-mono text-xs font-normal text-slate-400">
              #{activeCall.shortCode}
            </span>
          </p>

          {activeCall.lastMessageText && (
            <p className="mt-1 line-clamp-2 text-xs text-slate-300">
              &ldquo;{activeCall.lastMessageText}&rdquo;
            </p>
          )}

          {calls.length > 1 && (
            <p className="mt-1 text-[11px] font-medium text-amber-300">
              +{calls.length - 1} chat lainnya juga sedang menunggu balasan
            </p>
          )}

          {audioBlocked && (
            <button
              type="button"
              onClick={() => {
                callRingtone.unlock();
                if (callRingtone.playOnce()) setAudioBlocked(false);
              }}
              className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-amber-500/20 px-2 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/30"
            >
              <IconVolume className="h-3.5 w-3.5" />
              Klik untuk bunyikan dering (diblokir browser)
            </button>
          )}

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              disabled={ackingId === activeCall.id}
              onClick={() => handleAcknowledge(activeCall.id, true)}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-600 disabled:opacity-60"
            >
              <IconPhoneCall className="h-3.5 w-3.5" />
              Angkat &amp; Balas
            </button>
            <button
              type="button"
              disabled={ackingId === activeCall.id}
              onClick={() => handleAcknowledge(activeCall.id, false)}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/15 disabled:opacity-60"
            >
              <IconBellOff className="h-3.5 w-3.5" />
              Matikan
            </button>
          </div>
        </div>

        <button
          type="button"
          aria-label="Matikan dering sementara"
          onClick={() => handleAcknowledge(activeCall.id, false)}
          className="cursor-pointer rounded-lg p-1 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <IconX className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
