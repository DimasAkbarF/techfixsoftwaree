import { unstable_cache } from "next/cache";
import { TemplateChannel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { CS_TEMPLATES } from "@/lib/cs-templates";
import { ADMIN_CACHE_TAGS } from "@/lib/admin-data";
import {
  renderTemplateVariables,
  type QuickTemplateItem,
} from "@/lib/template-utils";

export { renderTemplateVariables, type QuickTemplateItem };

export const DEFAULT_WA_TEMPLATES: Array<{
  command: string;
  label: string;
  description: string;
  text: string;
}> = [
  {
    command: "wa_kronologi",
    label: "Tanya Kronologi",
    description: "Tanya awal kejadian, mode Fastboot/Recovery, dan kesiapan PC Windows",
    text: "Halo {nama}, saya dari TechFixSoftware. Untuk {device} dengan kendala yang dilaporkan, boleh dibantu info singkat:\n1. Awal mula kejadiannya bagaimana?\n2. Apakah masih bisa masuk mode Fastboot / Recovery?\n3. Apakah tersedia PC/laptop Windows + kabel data USB untuk pengerjaan remote?",
  },
  {
    command: "wa_anydesk",
    label: "Panduan AnyDesk & USB",
    description: "Instruksi instal AnyDesk/UltraViewer & persiapan baterai/kabel USB",
    text: "Halo {nama}, untuk sesi servis remote {device}, silakan siapkan:\n1. Instal AnyDesk / UltraViewer di PC/laptop Windows\n2. Pastikan baterai HP minimal 50% dan gunakan kabel USB yang stabil\n3. Kirimkan kode koneksi Anda di sini jika sudah siap.",
  },
  {
    command: "wa_jadwal",
    label: "Konfirmasi Jadwal",
    description: "Kirim kode tiket dan link /cek-servis ke pelanggan",
    text: "Halo {nama}, jadwal pengerjaan servis {device} sudah kami catat (Tiket #{tiket}).\nAnda dapat memantau progres pengerjaan kapan saja di:\n{link_status}\n(Gunakan kode tiket {tiket} dan 4 digit terakhir nomor WA Anda).",
  },
  {
    command: "wa_testimoni",
    label: "Follow-up & Testimoni",
    description: "Tanya kondisi perangkat pasca-servis & minta ulasan pelanggan",
    text: "Halo {nama}, bagaimana kondisi {device} setelah selesai ditangani? Semoga sudah kembali normal dan lancar digunakan. Jika berkenan, boleh kirimkan sedikit ulasan untuk testimoni pelanggan TechFixSoftware. Terima kasih!",
  },
];

export function getFallbackTemplates(channel: "LIVE_CHAT" | "WHATSAPP"): QuickTemplateItem[] {
  if (channel === "LIVE_CHAT") {
    return CS_TEMPLATES.map((tpl, idx) => ({
      id: `default-lc-${tpl.command}`,
      channel: "LIVE_CHAT",
      command: tpl.command,
      label: tpl.label,
      description: tpl.description,
      text: tpl.text,
      sortOrder: idx,
      isActive: true,
      isFallback: true,
    }));
  }

  return DEFAULT_WA_TEMPLATES.map((tpl, idx) => ({
    id: `default-wa-${tpl.command}`,
    channel: "WHATSAPP",
    command: tpl.command,
    label: tpl.label,
    description: tpl.description,
    text: tpl.text,
    sortOrder: idx,
    isActive: true,
    isFallback: true,
  }));
}

const fetchTemplatesByChannelCached = unstable_cache(
  async (channel: TemplateChannel): Promise<QuickTemplateItem[]> => {
    const rows = await prisma.quickTemplate.findMany({
      where: { channel, isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });

    if (rows.length === 0) {
      return getFallbackTemplates(channel);
    }

    return rows.map((row) => ({
      id: row.id,
      channel: row.channel,
      command: row.command,
      label: row.label,
      description: row.description,
      text: row.text,
      sortOrder: row.sortOrder,
      isActive: row.isActive,
      isFallback: false,
    }));
  },
  ["admin-quick-templates-v1"],
  { revalidate: 60, tags: [ADMIN_CACHE_TAGS.templates] }
);

export async function getEffectiveQuickTemplates(
  channel: "LIVE_CHAT" | "WHATSAPP"
): Promise<QuickTemplateItem[]> {
  try {
    return await fetchTemplatesByChannelCached(channel as TemplateChannel);
  } catch (error) {
    console.error("[quick-templates] fallback dipakai karena error DB:", error);
    return getFallbackTemplates(channel);
  }
}

export async function getAllStoredQuickTemplates(): Promise<QuickTemplateItem[]> {
  try {
    const rows = await prisma.quickTemplate.findMany({
      orderBy: [{ channel: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
    });
    return rows.map((row) => ({
      id: row.id,
      channel: row.channel,
      command: row.command,
      label: row.label,
      description: row.description,
      text: row.text,
      sortOrder: row.sortOrder,
      isActive: row.isActive,
      isFallback: false,
    }));
  } catch {
    return [];
  }
}
