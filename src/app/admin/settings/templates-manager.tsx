"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { QuickTemplateItem } from "@/lib/quick-templates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import {
  IconBrandWhatsapp,
  IconCheck,
  IconDownload,
  IconEdit,
  IconLoader2,
  IconMessageCircle,
  IconPlus,
  IconTrash,
  IconX,
} from "@tabler/icons-react";

const WA_VARS = ["{nama}", "{device}", "{tiket}", "{link_status}"] as const;

export function TemplatesManager({
  initialTemplates,
}: {
  initialTemplates: QuickTemplateItem[];
}) {
  const router = useRouter();
  const [templates, setTemplates] = React.useState<QuickTemplateItem[]>(initialTemplates);
  const [channelTab, setChannelTab] = React.useState<"LIVE_CHAT" | "WHATSAPP">("LIVE_CHAT");
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [showForm, setShowForm] = React.useState(false);

  const [command, setCommand] = React.useState("");
  const [label, setLabel] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [text, setText] = React.useState("");
  const [sortOrder, setSortOrder] = React.useState("0");
  const [isActive, setIsActive] = React.useState(true);

  const [saving, setSaving] = React.useState(false);
  const [seeding, setSeeding] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "success" | "danger"; text: string } | null>(
    null
  );

  const filtered = React.useMemo(
    () => templates.filter((t) => t.channel === channelTab),
    [templates, channelTab]
  );

  const openCreate = () => {
    setEditingId(null);
    setCommand("");
    setLabel("");
    setDescription("");
    setText("");
    setSortOrder(String(filtered.length));
    setIsActive(true);
    setShowForm(true);
    setFeedback(null);
  };

  const openEdit = (tpl: QuickTemplateItem) => {
    setEditingId(tpl.id);
    setCommand(tpl.command);
    setLabel(tpl.label);
    setDescription(tpl.description || "");
    setText(tpl.text);
    setSortOrder(String(tpl.sortOrder));
    setIsActive(tpl.isActive);
    setShowForm(true);
    setFeedback(null);
  };

  const handleSeedDefaults = async () => {
    setSeeding(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/v1/admin/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "SEED_DEFAULTS" }),
      });
      const payload = (await res.json()) as {
        success?: boolean;
        data?: QuickTemplateItem[];
        error?: { message?: string };
      };
      if (!res.ok || !payload.success || !payload.data) {
        setFeedback({
          type: "danger",
          text: payload.error?.message || "Gagal memuat template bawaan.",
        });
      } else {
        setTemplates(payload.data);
        setFeedback({
          type: "success",
          text: "Template bawaan berhasil dimuat. Sekarang Anda bisa mengedit teksnya langsung.",
        });
        router.refresh();
      }
    } catch {
      setFeedback({ type: "danger", text: "Koneksi gagal saat memuat template bawaan." });
    } finally {
      setSeeding(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const payloadBody = {
      channel: channelTab,
      command: command.trim().toLowerCase().replace(/[^a-z0-9_]/g, ""),
      label: label.trim(),
      description: description.trim() || null,
      text: text.trim(),
      sortOrder: Number.parseInt(sortOrder, 10) || 0,
      isActive,
    };

    try {
      const res = await fetch(
        editingId ? `/api/v1/admin/templates/${editingId}` : "/api/v1/admin/templates",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payloadBody),
        }
      );

      const json = (await res.json()) as {
        success?: boolean;
        data?: QuickTemplateItem;
        error?: { message?: string };
      };

      if (!res.ok || !json.success || !json.data) {
        setFeedback({
          type: "danger",
          text: json.error?.message || "Gagal menyimpan template.",
        });
      } else {
        if (editingId) {
          setTemplates((prev) =>
            prev.map((item) => (item.id === editingId ? json.data! : item))
          );
          setFeedback({ type: "success", text: "Template berhasil diperbarui." });
        } else {
          setTemplates((prev) => [...prev, json.data!]);
          setFeedback({ type: "success", text: "Template baru berhasil ditambahkan." });
        }
        setShowForm(false);
        setEditingId(null);
        router.refresh();
      }
    } catch {
      setFeedback({ type: "danger", text: "Koneksi gagal saat menyimpan template." });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (tpl: QuickTemplateItem) => {
    if (!window.confirm(`Hapus template "${tpl.label}" (/${tpl.command})?`)) return;
    setFeedback(null);
    try {
      const res = await fetch(`/api/v1/admin/templates/${tpl.id}`, { method: "DELETE" });
      if (!res.ok) {
        setFeedback({ type: "danger", text: "Gagal menghapus template." });
        return;
      }
      setTemplates((prev) => prev.filter((item) => item.id !== tpl.id));
      if (editingId === tpl.id) {
        setShowForm(false);
        setEditingId(null);
      }
      setFeedback({ type: "success", text: `Template "${tpl.label}" dihapus.` });
      router.refresh();
    } catch {
      setFeedback({ type: "danger", text: "Koneksi gagal saat menghapus template." });
    }
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Pilih saluran template"
          className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 text-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={channelTab === "LIVE_CHAT"}
            onClick={() => {
              setChannelTab("LIVE_CHAT");
              setShowForm(false);
            }}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors ${
              channelTab === "LIVE_CHAT"
                ? "bg-white font-semibold text-[#0b1220] shadow-2xs"
                : "text-slate-600 hover:text-[#0b1220]"
            }`}
          >
            <IconMessageCircle className="h-3.5 w-3.5" />
            <span>Live Chat &amp; Telegram ({templates.filter((t) => t.channel === "LIVE_CHAT").length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={channelTab === "WHATSAPP"}
            onClick={() => {
              setChannelTab("WHATSAPP");
              setShowForm(false);
            }}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors ${
              channelTab === "WHATSAPP"
                ? "bg-white font-semibold text-[#0b1220] shadow-2xs"
                : "text-slate-600 hover:text-[#0b1220]"
            }`}
          >
            <IconBrandWhatsapp className="h-3.5 w-3.5" />
            <span>Template WA Leads ({templates.filter((t) => t.channel === "WHATSAPP").length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {templates.length === 0 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={seeding}
              onClick={handleSeedDefaults}
              className="gap-1.5"
            >
              {seeding ? (
                <IconLoader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <IconDownload className="h-3.5 w-3.5" />
              )}
              <span>Isi Template Bawaan</span>
            </Button>
          )}
          <Button type="button" size="sm" variant="secondary" onClick={openCreate} className="gap-1.5">
            <IconPlus className="h-3.5 w-3.5" />
            <span>Tambah Template</span>
          </Button>
        </div>
      </div>

      {feedback && (
        <Alert variant={feedback.type}>
          <span>{feedback.text}</span>
        </Alert>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-[var(--radius)] border border-teal-200 bg-teal-50/35 p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-teal-200/70 pb-2.5">
            <h3 className="font-heading text-sm font-bold text-[#0b1220]">
              {editingId ? "Edit Template" : "Tambah Template Baru"} (
              {channelTab === "LIVE_CHAT" ? "Live Chat & Telegram" : "WhatsApp Leads"})
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              aria-label="Tutup form template"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-500 hover:bg-white hover:text-[#0b1220]"
            >
              <IconX className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label htmlFor="tpl-label">Nama Tombol *</Label>
              <Input
                id="tpl-label"
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Mis. Info Pembayaran QRIS"
                className="h-9 bg-white text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="tpl-cmd">Shortcut / Command *</Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400">
                  /
                </span>
                <Input
                  id="tpl-cmd"
                  required
                  value={command}
                  onChange={(e) => setCommand(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
                  placeholder="qris"
                  className="h-9 bg-white pl-6 font-mono text-xs"
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="tpl-order">Urutan</Label>
              <Input
                id="tpl-order"
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="h-9 bg-white font-mono text-xs"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="tpl-desc">Keterangan Singkat (opsional)</Label>
            <Input
              id="tpl-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Muncul sebagai petunjuk di menu /templates Telegram"
              className="h-9 bg-white text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="tpl-text">Isi Pesan *</Label>
              {channelTab === "WHATSAPP" && (
                <div className="flex flex-wrap items-center gap-1 text-[11px]">
                  <span className="text-slate-500">Sisipkan variabel:</span>
                  {WA_VARS.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setText((prev) => `${prev}${prev ? " " : ""}${v}`)}
                      className="cursor-pointer rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#0f766e] hover:bg-teal-50"
                    >
                      {v}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <Textarea
              id="tpl-text"
              required
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Tulis teks balasan yang sering Anda kirim ke pelanggan..."
              className="bg-white text-xs leading-relaxed"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded"
              />
              <span>Aktifkan template ini</span>
            </label>

            <div className="flex items-center gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => setShowForm(false)}>
                Batal
              </Button>
              <Button type="submit" size="sm" variant="secondary" disabled={saving} className="gap-1.5">
                {saving ? (
                  <IconLoader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <IconCheck className="h-3.5 w-3.5" />
                )}
                <span>{saving ? "Menyimpan..." : "Simpan Template"}</span>
              </Button>
            </div>
          </div>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-[var(--radius)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-[#0b1220]">
            Belum ada template kustom untuk{" "}
            {channelTab === "LIVE_CHAT" ? "Live Chat & Telegram" : "WhatsApp Leads"}
          </p>
          <p className="mx-auto max-w-md text-xs text-[var(--color-muted)]">
            Saat ini sistem otomatis memakai template bawaan kode. Klik tombol di bawah untuk
            memuat seluruh template bawaan ke database agar bisa Anda ubah kapan saja.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={seeding}
              onClick={handleSeedDefaults}
              className="gap-1.5"
            >
              {seeding ? (
                <IconLoader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <IconDownload className="h-3.5 w-3.5" />
              )}
              <span>Isi Template Bawaan</span>
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={openCreate}>
              Buat Dari Kosong
            </Button>
          </div>
        </div>
      ) : (
        <div className="divide-y divide-[var(--color-border)] rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)]">
          {filtered.map((tpl) => (
            <div key={tpl.id} className="flex items-start justify-between gap-4 p-4">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-sm text-[#0b1220]">{tpl.label}</span>
                  <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#0f766e]">
                    /{tpl.command}
                  </code>
                  {!tpl.isActive && (
                    <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                      Nonaktif
                    </span>
                  )}
                </div>
                {tpl.description && (
                  <p className="text-[11px] text-slate-500">{tpl.description}</p>
                )}
                <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
                  {tpl.text}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEdit(tpl)}
                  title="Edit template"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#0b1220]"
                >
                  <IconEdit className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(tpl)}
                  title="Hapus template"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                >
                  <IconTrash className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
