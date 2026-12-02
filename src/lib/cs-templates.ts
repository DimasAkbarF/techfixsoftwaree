export interface CsTemplate {
  command: string;
  aliases: string[];
  label: string;
  description: string;
  text: string;
}

export const CS_TEMPLATES: CsTemplate[] = [
  {
    command: "sapaan",
    aliases: ["halo"],
    label: "Sapaan & Cek Tipe",
    description: "Sapaan awal & tanya tipe HP + kendala",
    text: "Halo, selamat datang di layanan CS TechFixSoftware. Silakan informasikan tipe lengkap perangkat Android Anda beserta kendala yang sedang dialami agar kami dapat melakukan pengecekan awal.",
  },
  {
    command: "anydesk",
    aliases: ["remote", "ultraviewer"],
    label: "Persiapan Remote",
    description: "Info syarat PC Windows, USB, & UltraViewer/AnyDesk",
    text: "Kendala tersebut dapat kami tangani secara remote. Mohon pastikan tersedia PC/laptop Windows, kabel USB data yang berfungsi baik, serta aplikasi UltraViewer atau AnyDesk untuk memulai sesi.",
  },
  {
    command: "harga",
    aliases: ["biaya", "estimasi"],
    label: "Estimasi Biaya",
    description: "Info biaya mulai Rp50.000 & kesepakatan awal",
    text: "Biaya penanganan software di TechFixSoftware mulai dari Rp50.000, menyesuaikan tipe perangkat dan tingkat kesulitannya. Nominal final selalu kami informasikan dan sepakati di awal sebelum pengerjaan dimulai.",
  },
  {
    command: "bootloop",
    aliases: ["unbrick", "edl", "fastboot"],
    label: "Cek Bootloop / Unbrick",
    description: "Tanya kondisi Fastboot/Recovery atau EDL 9008",
    text: "Untuk penanganan bootloop atau unbrick, mohon informasikan apakah perangkat masih dapat masuk ke mode Fastboot/Recovery atau dalam kondisi mati total (hanya terdeteksi EDL 9008 di PC).",
  },
  {
    command: "root",
    aliases: ["ubl", "magisk", "kernelsu"],
    label: "Cek Root & UBL",
    description: "Konfirmasi status Unlock Bootloader (UBL)",
    text: "Untuk layanan root (Magisk / KernelSU), mohon konfirmasi apakah bootloader perangkat Anda sudah dalam status Unlock Bootloader (UBL) atau masih bawaan pabrik.",
  },
  {
    command: "data",
    aliases: ["backup"],
    label: "Keamanan Data",
    description: "Penjelasan risiko reset data sebelum proses",
    text: "Sebagai informasi, proses root pada perangkat yang sudah UBL tidak menghapus data. Namun untuk proses UBL atau pemulihan soft brick tertentu, sistem Android akan melakukan reset data—seluruh risikonya selalu kami jelaskan secara transparan sebelum dimulai.",
  },
  {
    command: "bayar",
    aliases: ["qris", "pembayaran"],
    label: "Metode Pembayaran",
    description: "Info Transfer Bank, QRIS, & E-Wallet",
    text: "Pembayaran dapat dilakukan melalui Transfer Bank, QRIS, maupun E-Wallet setelah pengecekan awal selesai dan jadwal pengerjaan disepakati.",
  },
  {
    command: "selesai",
    aliases: ["terimakasih", "penutup"],
    label: "Penutup Profesional",
    description: "Ucapan terima kasih & penutup ramah",
    text: "Terima kasih telah menghubungi TechFixSoftware. Apabila ada kendala software Android lainnya di kemudian hari, silakan hubungi kami kembali.",
  },
];

export interface ResolvedCsCommand {
  template: CsTemplate;
  sessionCode: string | null;
}

/**
 * Mencocokkan slash command Telegram seperti `/anydesk`, `/harga`, atau `/anydesk A7K2`.
 */
export function resolveNamedCsCommand(rawText: string): ResolvedCsCommand | null {
  const match = rawText.trim().match(/^\/([a-z0-9_]+)(?:\s+#?([A-Za-z0-9]{4,6}))?$/i);
  if (!match) return null;

  const cmd = match[1].toLowerCase();
  const sessionCode = match[2] ? match[2].toUpperCase() : null;

  const found = CS_TEMPLATES.find(
    (tpl) => tpl.command === cmd || tpl.aliases.includes(cmd)
  );
  if (!found) return null;

  return { template: found, sessionCode };
}

export function formatTelegramTemplatesHelp(): string {
  const lines = [
    "<b>📋 Daftar Shortcut Balasan Cepat CS</b>",
    "",
    ...CS_TEMPLATES.map((tpl) => {
      const aliasText =
        tpl.aliases.length > 0
          ? ` (<i>${tpl.aliases.map((a) => `/${a}`).join(", ")}</i>)`
          : "";
      return `• <code>/${tpl.command}</code>${aliasText} — ${tpl.description}`;
    }),
    "• <code>/tutup</code> — Akhiri sesi Live Chat",
    "",
    "<i>Tips: Ketik langsung command di atas (atau Reply pesan customer, atau tambah kode sesi mis. <code>/anydesk A7K2</code>).</i>",
  ];
  return lines.join("\n");
}

export function getTelegramBotCommandsPayload() {
  return [
    ...CS_TEMPLATES.map((tpl) => ({
      command: tpl.command,
      description: tpl.description,
    })),
    { command: "tutup", description: "Akhiri sesi Live Chat customer" },
    { command: "templates", description: "Lihat semua shortcut balasan cepat" },
  ];
}
