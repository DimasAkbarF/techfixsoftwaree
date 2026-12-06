"use client";

import * as React from "react";
import {
  IconBellRinging,
  IconBrandWhatsapp,
  IconCheck,
  IconCopy,
  IconPhoneCall,
  IconRefresh,
  IconVolume,
} from "@tabler/icons-react";
import { updateChatAlertSetting, type SiteSettingData } from "./actions";
import { callRingtone } from "@/lib/ringtone";

function generateRandomNtfyTopic() {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  let suffix = "";
  for (let i = 0; i < 8; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `techfix-cs-alarm-${suffix}`;
}

export function ChatAlertSettingsForm({
  initialData,
  telegramConfigured,
}: {
  initialData: SiteSettingData;
  telegramConfigured: boolean;
}) {
  const [chatCallEnabled, setChatCallEnabled] = React.useState(initialData.chatCallEnabled);
  const [chatCallDelaySec, setChatCallDelaySec] = React.useState(
    String(initialData.chatCallDelaySec)
  );
  const [chatCallRepeatSec, setChatCallRepeatSec] = React.useState(
    String(initialData.chatCallRepeatSec)
  );
  const [chatWaFallbackSec, setChatWaFallbackSec] = React.useState(
    String(initialData.chatWaFallbackSec)
  );
  const [ntfyTopic, setNtfyTopic] = React.useState(initialData.ntfyTopic || "");
  const [callMeBotUsername, setCallMeBotUsername] = React.useState(
    initialData.callMeBotUsername || ""
  );
  const [copiedTopic, setCopiedTopic] = React.useState(false);

  const [saving, setSaving] = React.useState(false);
  const [testingCall, setTestingCall] = React.useState(false);
  const [notifPerm, setNotifPerm] = React.useState<string>(() =>
    typeof window !== "undefined" && "Notification" in window
      ? Notification.permission
      : "unsupported"
  );
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const formData = new FormData();
    formData.set("chatCallEnabled", String(chatCallEnabled));
    formData.set("chatCallDelaySec", chatCallDelaySec);
    formData.set("chatCallRepeatSec", chatCallRepeatSec);
    formData.set("chatWaFallbackSec", chatWaFallbackSec);
    formData.set("ntfyTopic", ntfyTopic.trim());
    formData.set("callMeBotUsername", callMeBotUsername.trim());

    const res = await updateChatAlertSetting(formData);
    setSaving(false);

    if (res.success) {
      setFeedback({
        type: "success",
        text: "Pengaturan Alarm Nada Panggilan & Fallback WhatsApp berhasil disimpan.",
      });
    } else {
      setFeedback({
        type: "error",
        text: res.error?.message || "Gagal menyimpan pengaturan.",
      });
    }
  }

  async function handleTestPhoneCall() {
    setTestingCall(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/v1/admin/chats/test-call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ntfyTopic: ntfyTopic.trim() || undefined,
          callMeBotUsername: callMeBotUsername.trim() || undefined,
        }),
      });
      const payload = (await res.json()) as {
        success?: boolean;
        data?: {
          ntfyOk: boolean;
          ntfyError: string | null;
          ntfyTopic: string | null;
          voiceCallOk: boolean;
          voiceCallError: string | null;
          telegramSent: boolean;
          username: string | null;
        };
        error?: { message?: string };
      };

      if (!res.ok || !payload.success) {
        setFeedback({
          type: "error",
          text: payload.error?.message || "Tes panggilan gagal dikirim.",
        });
        return;
      }

      const parts: string[] = [];
      if (payload.data?.ntfyOk) {
        parts.push(`Alarm HP (ntfy) terkirim instan ke topic ${payload.data.ntfyTopic}`);
      } else if (payload.data?.ntfyError) {
        parts.push(`ntfy: ${payload.data.ntfyError}`);
      }
      if (payload.data?.telegramSent) {
        parts.push("Telegram Urgent Alert terkirim");
      }
      if (payload.data?.voiceCallOk) {
        parts.push(`CallMeBot ke ${payload.data.username} berhasil dipanggil`);
      } else if (payload.data?.voiceCallError && callMeBotUsername.trim()) {
        parts.push(`CallMeBot: ${payload.data.voiceCallError}`);
      }

      setFeedback({
        type:
          payload.data?.ntfyOk || payload.data?.voiceCallOk || payload.data?.telegramSent
            ? "success"
            : "error",
        text: parts.join(" · "),
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Gagal mengirim tes panggilan. Periksa koneksi jaringan.",
      });
    } finally {
      setTestingCall(false);
    }
  }

  function handleTestBrowserRing() {
    callRingtone.unlock();
    const played = callRingtone.playOnce();
    if (!played) {
      setFeedback({
        type: "error",
        text: "Audio diblokir browser. Coba klik tombol sekali lagi.",
      });
    }
  }

  async function handleCopyTopic() {
    if (!ntfyTopic.trim()) return;
    try {
      await navigator.clipboard.writeText(ntfyTopic.trim());
      setCopiedTopic(true);
      window.setTimeout(() => setCopiedTopic(false), 1800);
    } catch {
      // Abaikan jika clipboard diblokir
    }
  }

  async function handleEnableBrowserNotif() {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-2xl border border-[var(--color-border)] bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--color-border)] pb-4">
          <div>
            <h2 className="font-heading text-base font-bold text-[#0b1220]">
              Alarm Nada Panggilan Live Chat &amp; Fallback WhatsApp
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Bunyikan nada panggilan otomatis di HP &amp; browser saat chat CS terabaikan, dan
              arahkan customer ke WhatsApp jika masih menunggu.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-[#0b1220]">
            <input
              type="checkbox"
              checked={chatCallEnabled}
              onChange={(e) => setChatCallEnabled(e.target.checked)}
              className="h-4 w-4 rounded accent-[#0f766e]"
            />
            <span>{chatCallEnabled ? "Alarm Aktif" : "Alarm Nonaktif"}</span>
          </label>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-3">
          <div>
            <label
              htmlFor="chatCallDelaySec"
              className="mb-1.5 block text-xs font-semibold text-[#0b1220]"
            >
              Mulai Panggil Setelah (detik)
            </label>
            <input
              id="chatCallDelaySec"
              type="number"
              min={15}
              max={300}
              required
              value={chatCallDelaySec}
              onChange={(e) => setChatCallDelaySec(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0b1220] focus:border-[#0f766e] focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Default: 60 detik (1 menit) belum dibalas.
            </p>
          </div>

          <div>
            <label
              htmlFor="chatCallRepeatSec"
              className="mb-1.5 block text-xs font-semibold text-[#0b1220]"
            >
              Ulang Dering HP (detik)
            </label>
            <input
              id="chatCallRepeatSec"
              type="number"
              min={15}
              max={180}
              required
              value={chatCallRepeatSec}
              onChange={(e) => setChatCallRepeatSec(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0b1220] focus:border-[#0f766e] focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Ulangi maks 3x sampai dibalas / dimatikan.
            </p>
          </div>

          <div>
            <label
              htmlFor="chatWaFallbackSec"
              className="mb-1.5 block text-xs font-semibold text-[#0b1220]"
            >
              Saran Pindah ke WA (detik)
            </label>
            <input
              id="chatWaFallbackSec"
              type="number"
              min={0}
              max={600}
              required
              value={chatWaFallbackSec}
              onChange={(e) => setChatWaFallbackSec(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0b1220] focus:border-[#0f766e] focus:outline-none"
            />
            <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
              <IconBrandWhatsapp className="h-3.5 w-3.5 text-emerald-600" />
              Default: 180 detik (3 menit). Isi 0 untuk nonaktif.
            </p>
          </div>
        </div>

        {/* Kanal Utama HP: ntfy.sh Urgent Priority */}
        <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="ntfyTopic" className="text-xs font-bold text-[#0b1220]">
              Alarm Nada Panggilan HP (ntfy.sh — Rekomendasi Utama)
            </label>
            <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              100% Gratis · Anti-FLOOD · Instan &lt; 1 dtk
            </span>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <input
              id="ntfyTopic"
              type="text"
              value={ntfyTopic}
              onChange={(e) => setNtfyTopic(e.target.value)}
              placeholder="techfix-cs-alarm-xxxxxxxx"
              className="h-10 min-w-[240px] flex-1 rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-[#0b1220] focus:border-[#0f766e] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setNtfyTopic(generateRandomNtfyTopic())}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0b1220] hover:bg-slate-50"
            >
              <IconRefresh className="h-3.5 w-3.5" />
              Buat Topic Rahasia
            </button>
            <button
              type="button"
              disabled={!ntfyTopic.trim()}
              onClick={handleCopyTopic}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0b1220] hover:bg-slate-50 disabled:opacity-50"
            >
              {copiedTopic ? (
                <>
                  <IconCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Tersalin
                </>
              ) : (
                <>
                  <IconCopy className="h-3.5 w-3.5" />
                  Salin
                </>
              )}
            </button>
          </div>

          <ol className="mt-3 list-decimal space-y-1 pl-4 text-xs leading-relaxed text-slate-700">
            <li>
              Install aplikasi <strong>ntfy</strong> di Play Store (Android) / App Store (iOS).
            </li>
            <li>
              Buka app <strong>ntfy</strong> → tekan <strong>+</strong> → masukkan nama topic di
              atas → <strong>Subscribe</strong>.
            </li>
            <li>
              Di HP Android: buka <em>Info Aplikasi ntfy → Notifikasi → Max Priority → Suara</em>{" "}
              lalu pilih <strong>Nada Dering Telepon</strong> agar HP berdering keras seperti telpon
              masuk meski layar mati &amp; panel <code>/admin</code> tutup.
            </li>
          </ol>
        </div>

        {/* Kanal Bonus: CallMeBot Voice Call */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="callMeBotUsername"
              className="text-xs font-bold text-[#0b1220]"
            >
              Bonus: Username Telegram CallMeBot (Opsional)
            </label>
            <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
              Voice Call Telegram (bisa antre/FLOOD di jam sibuk)
            </span>
          </div>

          <input
            id="callMeBotUsername"
            type="text"
            value={callMeBotUsername}
            onChange={(e) => setCallMeBotUsername(e.target.value)}
            placeholder="@jui88jh"
            className="mt-2 h-10 w-full max-w-md rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-[#0b1220] focus:border-[#0f766e] focus:outline-none"
          />

          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
            Masukkan <strong>@username Telegram</strong> (contoh: <code>@jui88jh</code>) dan
            pastikan Telegram → <em>Privacy → Calls → Who can call me = Everybody</em>.
          </p>
        </div>

        {/* Tombol Tes */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={testingCall}
            onClick={handleTestPhoneCall}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#0b1220] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#0f766e] disabled:opacity-60"
          >
            <IconPhoneCall className="h-4 w-4 text-emerald-300" />
            {testingCall ? "Mengirim Tes Panggilan..." : "Tes Panggilan ke HP"}
          </button>

          <button
            type="button"
            onClick={handleTestBrowserRing}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-[#0b1220] transition-colors hover:bg-slate-100"
          >
            <IconVolume className="h-4 w-4 text-slate-600" />
            Tes Dering Telepon Browser
          </button>

          {notifPerm !== "unsupported" && notifPerm !== "granted" && (
            <button
              type="button"
              onClick={handleEnableBrowserNotif}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
            >
              <IconBellRinging className="h-4 w-4 text-amber-600" />
              Aktifkan Notif Desktop
            </button>
          )}

          {notifPerm === "granted" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
              <IconCheck className="h-3.5 w-3.5" />
              Notif Desktop Aktif
            </span>
          )}
        </div>

        {!telegramConfigured && (
          <p className="mt-2.5 text-[11px] font-medium text-amber-700">
            Catatan: TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID belum terdeteksi di server — alarm
            berjalan melalui ntfy HP dan Dering Browser.
          </p>
        )}

        {feedback && (
          <div
            role="status"
            className={`mt-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
              feedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl bg-[#0f766e] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#0d9488] disabled:opacity-60"
          >
            {saving ? "Menyimpan..." : "Simpan Pengaturan Alarm"}
          </button>
        </div>
      </div>
    </form>
  );
}
