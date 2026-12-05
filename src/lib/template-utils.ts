export interface QuickTemplateItem {
  id: string;
  channel: "LIVE_CHAT" | "WHATSAPP";
  command: string;
  label: string;
  description: string | null;
  text: string;
  sortOrder: number;
  isActive: boolean;
  isFallback?: boolean;
}

export function renderTemplateVariables(
  templateText: string,
  vars: {
    nama?: string;
    device?: string;
    tiket?: string;
    link_status?: string;
  }
): string {
  return templateText
    .replace(/\{nama\}/gi, vars.nama || "Pelanggan")
    .replace(/\{device\}/gi, vars.device || "perangkat Android Anda")
    .replace(/\{tiket\}/gi, vars.tiket || "")
    .replace(/\{link_status\}/gi, vars.link_status || "");
}
