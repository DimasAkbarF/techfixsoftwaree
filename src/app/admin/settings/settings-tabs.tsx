"use client";

import * as React from "react";
import type { SiteSettingData } from "./actions";
import type { QuickTemplateItem } from "@/lib/quick-templates";
import { SettingsForm } from "./settings-form";
import { PopupSettingsForm } from "./popup-settings-form";
import { TemplatesManager } from "./templates-manager";
import { SecuritySettings } from "./security-settings";
import { ChatAlertSettingsForm } from "./chat-alert-settings-form";

type SettingsTabId = "general" | "popup" | "chat_alert" | "templates" | "security";

interface SettingsTabsProps {
  setting: SiteSettingData;
  storedTemplates: QuickTemplateItem[];
  adminEmail: string;
  currentSessionToken: string;
  waWebhookConfigured: boolean;
  metaCloudConfigured: boolean;
  telegramConfigured: boolean;
}

export function SettingsTabs({
  setting,
  storedTemplates,
  adminEmail,
  currentSessionToken,
  waWebhookConfigured,
  metaCloudConfigured,
  telegramConfigured,
}: SettingsTabsProps) {
  const [tab, setTab] = React.useState<SettingsTabId>("general");

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Bagian pengaturan admin"
        className="flex items-center gap-1 overflow-x-auto border-b border-[var(--color-border)] pb-2.5"
      >
        {(
          [
            { id: "general", label: "Identitas & WA" },
            {
              id: "popup",
              label: setting.popupEnabled ? "Popup Promo (Aktif)" : "Popup Promo & Info",
            },
            {
              id: "chat_alert",
              label: setting.chatCallEnabled
                ? "Alarm Live Chat (Aktif)"
                : "Alarm Live Chat",
            },
            {
              id: "templates",
              label: `Template CS & WA (${storedTemplates.length})`,
            },
            { id: "security", label: "Auto-Capture & Keamanan" },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                active
                  ? "bg-[#0b1220] font-semibold text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-[#0b1220]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === "general" && <SettingsForm initialData={setting} />}
      {tab === "popup" && <PopupSettingsForm initialData={setting} />}
      {tab === "chat_alert" && (
        <ChatAlertSettingsForm
          initialData={setting}
          telegramConfigured={telegramConfigured}
        />
      )}
      {tab === "templates" && <TemplatesManager initialTemplates={storedTemplates} />}
      {tab === "security" && (
        <SecuritySettings
          adminEmail={adminEmail}
          currentSessionToken={currentSessionToken}
          waWebhookConfigured={waWebhookConfigured}
          metaCloudConfigured={metaCloudConfigured}
          telegramConfigured={telegramConfigured}
        />
      )}
    </div>
  );
}
