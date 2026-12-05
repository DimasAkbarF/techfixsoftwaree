import * as React from "react";
import { requireAdminSession } from "@/lib/admin-auth";
import { isWaInboundWebhookConfigured } from "@/lib/admin-data";
import { getAllStoredQuickTemplates } from "@/lib/quick-templates";
import { getSiteSetting } from "./actions";
import { SettingsTabs } from "./settings-tabs";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const [session, setting, storedTemplates] = await Promise.all([
    requireAdminSession(),
    getSiteSetting(),
    getAllStoredQuickTemplates(),
  ]);

  const metaCloudConfigured = Boolean(process.env.WHATSAPP_APP_SECRET?.trim());
  const waWebhookConfigured = isWaInboundWebhookConfigured();
  const telegramConfigured = Boolean(
    process.env.TELEGRAM_BOT_TOKEN?.trim() && process.env.TELEGRAM_CHAT_ID?.trim()
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-[var(--color-primary)]">
          Pengaturan Situs &amp; Operasional
        </h1>
        <p className="text-sm text-[var(--color-muted)] mt-1">
          Kelola identitas brand, nomor WhatsApp, template balasan cepat CS &amp; WA, integrasi Auto-Capture, serta keamanan akun.
        </p>
      </div>

      <SettingsTabs
        setting={setting}
        storedTemplates={storedTemplates}
        adminEmail={session.user.email}
        currentSessionToken={session.session.token}
        waWebhookConfigured={waWebhookConfigured}
        metaCloudConfigured={metaCloudConfigured}
        telegramConfigured={telegramConfigured}
      />
    </div>
  );
}
