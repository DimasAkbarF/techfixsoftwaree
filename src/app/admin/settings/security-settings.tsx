"use client";

import * as React from "react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { SITE_URL } from "@/lib/site";
import {
  IconAlertCircle,
  IconBolt,
  IconCheck,
  IconCopy,
  IconDevices,
  IconKey,
  IconLoader2,
  IconLogout,
  IconShieldLock,
} from "@tabler/icons-react";

interface ActiveSessionItem {
  id: string;
  token: string;
  createdAt: Date | string;
  expiresAt: Date | string;
  ipAddress?: string | null;
  userAgent?: string | null;
}

interface SecuritySettingsProps {
  adminEmail: string;
  currentSessionToken: string;
  waWebhookConfigured: boolean;
  metaCloudConfigured: boolean;
  telegramConfigured: boolean;
}

function summarizeUserAgent(ua?: string | null) {
  if (!ua) return "Perangkat tidak diketahui";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Chrome\//.test(ua)
      ? "Chrome"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Safari\//.test(ua)
          ? "Safari"
          : "Browser";
  const os = /Android/i.test(ua)
    ? "Android"
    : /iPhone|iPad/i.test(ua)
      ? "iOS"
      : /Windows/i.test(ua)
        ? "Windows"
        : /Mac OS/i.test(ua)
          ? "macOS"
          : /Linux/i.test(ua)
            ? "Linux"
            : "OS Lain";
  return `${browser} di ${os}`;
}

export function SecuritySettings({
  adminEmail,
  currentSessionToken,
  waWebhookConfigured,
  metaCloudConfigured,
  telegramConfigured,
}: SecuritySettingsProps) {
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [revokeOthers, setRevokeOthers] = React.useState(true);
  const [changingPw, setChangingPw] = React.useState(false);
  const [pwMsg, setPwMsg] = React.useState<{ type: "success" | "danger"; text: string } | null>(
    null
  );

  const [sessions, setSessions] = React.useState<ActiveSessionItem[]>([]);
  const [loadingSessions, setLoadingSessions] = React.useState(true);
  const [revokingToken, setRevokingToken] = React.useState<string | null>(null);
  const [sessionMsg, setSessionMsg] = React.useState<string | null>(null);
  const [copiedWebhook, setCopiedWebhook] = React.useState(false);

  const webhookUrl = `${SITE_URL.replace(/\/+$/, "")}/api/v1/webhooks/whatsapp`;

  const loadSessions = React.useCallback(async () => {
    setLoadingSessions(true);
    try {
      const res = await authClient.listSessions();
      if (Array.isArray(res.data)) {
        setSessions(res.data as ActiveSessionItem[]);
      }
    } catch {
      // Abaikan error load sementara
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  React.useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);

    if (newPassword.length < 8) {
      setPwMsg({ type: "danger", text: "Password baru minimal 8 karakter." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwMsg({ type: "danger", text: "Konfirmasi password baru tidak cocok." });
      return;
    }

    setChangingPw(true);
    try {
      const res = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: revokeOthers,
      });

      if (res.error) {
        setPwMsg({
          type: "danger",
          text: res.error.message || "Gagal mengubah password. Periksa password saat ini.",
        });
      } else {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setPwMsg({
          type: "success",
          text: revokeOthers
            ? "Password berhasil diperbarui dan semua sesi perangkat lain telah dikeluarkan."
            : "Password berhasil diperbarui.",
        });
        if (revokeOthers) {
          void loadSessions();
        }
      }
    } catch {
      setPwMsg({ type: "danger", text: "Koneksi gagal saat mengubah password." });
    } finally {
      setChangingPw(false);
    }
  };

  const handleRevokeSession = async (token: string) => {
    setRevokingToken(token);
    setSessionMsg(null);
    try {
      const res = await authClient.revokeSession({ token });
      if (res.error) {
        setSessionMsg(res.error.message || "Gagal mengeluarkan sesi.");
      } else {
        setSessions((prev) => prev.filter((s) => s.token !== token));
        setSessionMsg("Sesi berhasil dikeluarkan.");
      }
    } catch {
      setSessionMsg("Gagal mengeluarkan sesi.");
    } finally {
      setRevokingToken(null);
    }
  };

  const handleRevokeOtherSessions = async () => {
    setRevokingToken("ALL_OTHERS");
    setSessionMsg(null);
    try {
      const res = await authClient.revokeOtherSessions();
      if (res.error) {
        setSessionMsg(res.error.message || "Gagal mengeluarkan sesi lain.");
      } else {
        await loadSessions();
        setSessionMsg("Semua sesi perangkat lain telah dikeluarkan.");
      }
    } catch {
      setSessionMsg("Gagal mengeluarkan sesi lain.");
    } finally {
      setRevokingToken(null);
    }
  };

  const handleCopyWebhook = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setCopiedWebhook(true);
      window.setTimeout(() => setCopiedWebhook(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Status Integrasi Full-Auto Capture */}
      <section className="border border-[var(--color-border)] bg-[var(--color-surface)] p-6 rounded-[var(--radius)] space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
          <h2 className="flex items-center gap-2 font-heading text-base font-semibold text-[var(--color-primary)]">
            <IconBolt className="h-4 w-4 text-[var(--color-accent)]" />
            <span>Status Sistem Auto-Capture Lead</span>
          </h2>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-800">
            Layer A Aktif
          </span>
        </div>

        <ul className="divide-y divide-[var(--color-border)] text-xs">
          <li className="flex items-center justify-between py-2">
            <span className="text-[var(--color-fg)]">Form Web, Live Chat CS, Diagnosa &amp; Klik WA</span>
            <span className="font-mono font-semibold text-emerald-700">Aktif Otomatis</span>
          </li>
          <li className="flex items-center justify-between py-2">
            <span className="text-[var(--color-fg)]">Notifikasi &amp; Bridge Bot Telegram</span>
            <span
              className={`font-mono font-semibold ${
                telegramConfigured ? "text-emerald-700" : "text-amber-700"
              }`}
            >
              {telegramConfigured ? "Terhubung" : "Belum diset env"}
            </span>
          </li>
          <li className="flex items-center justify-between py-2">
            <span className="text-[var(--color-fg)]">Webhook WA Masuk (Layer B — Meta / Gateway)</span>
            <span
              className={`font-mono font-semibold ${
                waWebhookConfigured ? "text-emerald-700" : "text-[var(--color-muted)]"
              }`}
            >
              {metaCloudConfigured
                ? "Meta Cloud API Aktif"
                : waWebhookConfigured
                  ? "Gateway Secret Aktif"
                  : "Siap Pasang"}
            </span>
          </li>
        </ul>

        <div className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[#F9FAFB] p-3 space-y-2 text-xs">
          <p className="font-semibold text-[var(--color-primary)]">
            Endpoint Webhook Inbound WhatsApp (Opsional Layer B):
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 truncate rounded border border-[var(--color-border)] bg-white px-2.5 py-1.5 font-mono text-[11px] text-[#0f766e]">
              {webhookUrl}
            </code>
            <button
              type="button"
              onClick={handleCopyWebhook}
              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-2.5 text-[11px] font-medium text-[var(--color-primary)] hover:bg-[#F1F4F6]"
            >
              {copiedWebhook ? (
                <>
                  <IconCheck className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <IconCopy className="h-3.5 w-3.5" />
                  <span>Salin URL</span>
                </>
              )}
            </button>
          </div>
          <p className="text-[11px] text-[var(--color-muted)] leading-relaxed">
            Set env <code className="font-mono">WHATSAPP_APP_SECRET</code> +{" "}
            <code className="font-mono">WHATSAPP_WEBHOOK_VERIFY_TOKEN</code> (Meta Cloud API) atau{" "}
            <code className="font-mono">WHATSAPP_WEBHOOK_SECRET</code> (Fonnte/Wablas/WAHA) agar chat WA masuk otomatis ter-merge via{" "}
            <code className="font-mono">[Ref: WA-XXXX]</code>.
          </p>
        </div>
      </section>

      {/* Ganti Password Solo Admin */}
      <form
        onSubmit={handleChangePassword}
        className="border border-[var(--color-border)] bg-[var(--color-surface)] p-6 rounded-[var(--radius)] space-y-4"
      >
        <div className="border-b border-[var(--color-border)] pb-3">
          <h2 className="flex items-center gap-2 font-heading text-base font-semibold text-[var(--color-primary)]">
            <IconShieldLock className="h-4 w-4 text-[var(--color-accent)]" />
            <span>Keamanan Akun Admin</span>
          </h2>
          <p className="mt-0.5 text-xs text-[var(--color-muted)]">
            Login sebagai <span className="font-mono font-semibold text-[var(--color-primary)]">{adminEmail}</span>
          </p>
        </div>

        {pwMsg && (
          <Alert variant={pwMsg.type}>
            {pwMsg.type === "danger" ? (
              <IconAlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <IconCheck className="w-4 h-4 shrink-0" />
            )}
            <span>{pwMsg.text}</span>
          </Alert>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="current-password">Password Saat Ini</Label>
          <Input
            id="current-password"
            type="password"
            required
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            disabled={changingPw}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="new-password">Password Baru (min. 8 karakter)</Label>
            <Input
              id="new-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={changingPw}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirm-password">Konfirmasi Password Baru</Label>
            <Input
              id="confirm-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={changingPw}
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-[var(--color-fg)] cursor-pointer">
          <input
            type="checkbox"
            checked={revokeOthers}
            onChange={(e) => setRevokeOthers(e.target.checked)}
            className="h-4 w-4 rounded"
          />
          <span>Keluarkan semua sesi perangkat lain setelah ganti password</span>
        </label>

        <div className="flex justify-end">
          <Button type="submit" variant="secondary" size="sm" className="gap-2" disabled={changingPw}>
            {changingPw ? (
              <>
                <IconLoader2 className="h-4 w-4 animate-spin" />
                <span>Memperbarui...</span>
              </>
            ) : (
              <>
                <IconKey className="h-4 w-4" />
                <span>Ubah Password</span>
              </>
            )}
          </Button>
        </div>
      </form>

      {/* Manajemen Sesi Login Aktif */}
      <section className="border border-[var(--color-border)] bg-[var(--color-surface)] p-6 rounded-[var(--radius)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
          <h2 className="flex items-center gap-2 font-heading text-base font-semibold text-[var(--color-primary)]">
            <IconDevices className="h-4 w-4 text-[var(--color-accent)]" />
            <span>Sesi Login Aktif</span>
          </h2>
          {sessions.length > 1 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={revokingToken !== null}
              onClick={handleRevokeOtherSessions}
              className="gap-1.5"
            >
              <IconLogout className="h-3.5 w-3.5" />
              <span>Keluarkan Sesi Lain</span>
            </Button>
          )}
        </div>

        {sessionMsg && (
          <Alert variant={sessionMsg.includes("Gagal") ? "danger" : "success"}>
            <span>{sessionMsg}</span>
          </Alert>
        )}

        {loadingSessions ? (
          <p className="text-xs text-[var(--color-muted)]">Memuat daftar sesi aktif...</p>
        ) : sessions.length === 0 ? (
          <p className="text-xs text-[var(--color-muted)]">Tidak ada sesi lain yang tercatat.</p>
        ) : (
          <ul className="divide-y divide-[var(--color-border)] text-xs">
            {sessions.map((sess) => {
              const isCurrent = sess.token === currentSessionToken;
              return (
                <li key={sess.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[var(--color-primary)]">
                        {summarizeUserAgent(sess.userAgent)}
                      </span>
                      {isCurrent && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                          Sesi ini
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-[var(--color-muted)]">
                      IP: {sess.ipAddress || "—"} · Masuk{" "}
                      {new Date(sess.createdAt).toLocaleString("id-ID")}
                    </p>
                  </div>
                  {!isCurrent && (
                    <button
                      type="button"
                      disabled={revokingToken !== null}
                      onClick={() => handleRevokeSession(sess.token)}
                      className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-[var(--radius)] border border-rose-200 bg-rose-50 px-2.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                    >
                      {revokingToken === sess.token ? (
                        <IconLoader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <IconLogout className="h-3.5 w-3.5" />
                      )}
                      <span>Keluarkan</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
