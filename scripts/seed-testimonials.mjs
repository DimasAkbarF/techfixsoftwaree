import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

// Simple .env.local / .env loader if dotenv is not installed
function loadEnv() {
  const envFiles = [".env.local", ".env"];
  for (const file of envFiles) {
    const fullPath = path.resolve(process.cwd(), file);
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, "utf-8");
      for (const line of content.split("\n")) {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith("#")) {
          const eqIdx = trimmed.indexOf("=");
          if (eqIdx !== -1) {
            const key = trimmed.slice(0, eqIdx).trim();
            const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
            if (!process.env[key]) {
              process.env[key] = val;
            }
          }
        }
      }
    }
  }
}

loadEnv();

const prisma = new PrismaClient();

// Dokumentasi kasus asli TechFixSoftware (termasuk arsip pra-hack channel Telegram @TechFixSoftware
// periode Januari – April 2025, sebelum channel diambil alih pada 17 Juli 2025).
const testimonials = [
  {
    imageUrl: "/testimonials/bukti-unbrick-custom-rom-redmi-note-9.jpg",
    customerName: "Pelanggan TechFixSoftware",
    deviceType: "Redmi Note 9",
    review:
      "Unbrick dan pemasangan custom ROM pada Redmi Note 9. Perangkat kembali menyala normal dan sistem berhasil dijalankan.",
  },
  {
    imageUrl: "/testimonials/bukti-unbrick-poco-m4-pro.jpg",
    customerName: "Pelanggan TechFixSoftware",
    deviceType: "Poco M4 Pro",
    review:
      "Unbrick Poco M4 Pro dari kondisi stuck di fastboot. Perangkat berhasil masuk kembali ke sistem.",
  },
  {
    imageUrl: "/testimonials/bukti-custom-rom-redmi-9a.jpg",
    customerName: "Pelanggan TechFixSoftware",
    deviceType: "Redmi 9A",
    review:
      "Pemasangan custom ROM pada Redmi 9A. Instalasi selesai dan perangkat menyala normal.",
  },
  {
    imageUrl: "/testimonials/bukti-root-kernelsu-samsung-s10-5g.jpg",
    customerName: "Pelanggan TechFixSoftware",
    deviceType: "Samsung Galaxy S10 5G (SM-G977N)",
    review:
      "Root KernelSU pada Samsung Galaxy S10 5G secara remote via AnyDesk selesai normal. (Arsip dokumentasi Februari 2025)",
  },
  {
    imageUrl: "/testimonials/bukti-fix-kernel-samsung-note-9.jpg",
    customerName: "Pelanggan TechFixSoftware",
    deviceType: "Samsung Galaxy Note 9",
    review:
      "Perbaikan Samsung Galaxy Note 9 stuck error Invalid Kernel_length hingga berhasil booting kembali normal. (Arsip dokumentasi Januari 2025)",
  },
  {
    imageUrl: "/testimonials/bukti-root-magisk-samsung-j1-ace.jpg",
    customerName: "Pelanggan TechFixSoftware",
    deviceType: "Samsung Galaxy J1 Ace",
    review:
      "Root Magisk pada Samsung Galaxy J1 Ace secara remote selesai lancar dan terverifikasi aktif. (Arsip dokumentasi Januari 2025)",
  },
  {
    imageUrl: "/testimonials/bukti-twrp-root-xiaomi-mi-10t.jpg",
    customerName: "Pelanggan TechFixSoftware",
    deviceType: "Xiaomi Mi 10T",
    review:
      "Pemasangan Custom Recovery TWRP dan Root pada Xiaomi Mi 10T (MIUI Global 14) selesai tanpa kendala. (Arsip dokumentasi Januari 2025)",
  },
  {
    imageUrl: "/testimonials/bukti-custom-rom-xiaomi-mi-10t.jpg",
    customerName: "Pelanggan TechFixSoftware",
    deviceType: "Xiaomi Mi 10T",
    review:
      "Instalasi Custom ROM pada Xiaomi Mi 10T melalui TWRP selesai mulus dan siap digunakan harian. (Arsip dokumentasi Januari 2025)",
  },
  {
    imageUrl: "/testimonials/bukti-custom-rom-root-poco-f1.jpg",
    customerName: "Pelanggan TechFixSoftware",
    deviceType: "Poco F1",
    review:
      "Pemasangan Custom ROM sekaligus Root pada Poco F1 selesai normal dan perangkat kembali responsif. (Arsip dokumentasi Maret 2025)",
  },
  {
    imageUrl: "/testimonials/bukti-unbrick-redmi-note-10s.jpg",
    customerName: "Pelanggan TechFixSoftware",
    deviceType: "Redmi Note 10S",
    review:
      "Unbrick dan pemulihan sistem pada Redmi Note 10S berhasil diselesaikan secara remote hingga menyala normal. (Arsip dokumentasi Maret 2025)",
  },
  {
    imageUrl: "/testimonials/bukti-root-safetynet-redmi-note-7.jpg",
    customerName: "Pelanggan TechFixSoftware",
    deviceType: "Redmi Note 7 (Lavender)",
    review:
      "Pemasangan OrangeFox Recovery, Root, dan konfigurasi lolos SafetyNet pada Redmi Note 7 selesai normal. (Arsip dokumentasi Januari 2025)",
  },
  {
    imageUrl: "/testimonials/bukti-bypass-frp-redmi-10a.jpg",
    customerName: "Pelanggan TechFixSoftware",
    deviceType: "Redmi 10A",
    review:
      "Pemulihan akses Bypass FRP akun Google pada Redmi 10A milik pelanggan selesai dengan aman. (Arsip dokumentasi Januari 2025)",
  },
  {
    imageUrl: "/testimonials/bukti-ubl-root-infinix-hot-40-pro.jpg",
    customerName: "Pelanggan TechFixSoftware",
    deviceType: "Infinix Hot 40 Pro",
    review:
      "Unlock Bootloader (UBL), Root, serta setup SafetyNet Passed pada Infinix Hot 40 Pro selesai lancar. (Arsip dokumentasi Januari 2025)",
  },
  {
    imageUrl: "/testimonials/bukti-root-realme-2-pro.jpg",
    customerName: "Pelanggan TechFixSoftware",
    deviceType: "Realme 2 Pro",
    review:
      "Proses Root Android pada Realme 2 Pro selesai normal secara remote. (Arsip dokumentasi 31 Januari 2025)",
  },
  {
    imageUrl: "/testimonials/bukti-unbrick-redmi-9a-malaysia.jpg",
    customerName: "Pelanggan TechFixSoftware (Malaysia)",
    deviceType: "Redmi 9A — Klien Malaysia",
    review:
      "Unbrick Redmi 9A jarak jauh (remote) untuk pelanggan dari Malaysia selesai normal beserta bukti transaksi DuitNow QR. (Arsip dokumentasi 19 Januari 2025)",
  },
  {
    imageUrl: "/testimonials/bukti-twrp-custom-rom-redmi-note-9.jpg",
    customerName: "Pelanggan TechFixSoftware",
    deviceType: "Redmi Note 9 / 10X 4G",
    review:
      "Pemasangan TWRP dan Custom ROM pada Redmi Note 9 secara remote selesai lancar dan dikonfirmasi langsung oleh pelanggan. (Arsip dokumentasi 19 Januari 2025)",
  },
  {
    imageUrl: "/testimonials/bukti-root-custom-rom-redmi-note-9.jpg",
    customerName: "Pelanggan TechFixSoftware",
    deviceType: "Redmi Note 9 (Root + Custom ROM)",
    review:
      "Root dan instalasi Custom ROM Redmi Note 9 selesai aman tanpa stuck logo, lengkap dengan tangkapan layar chat pelanggan. (Arsip dokumentasi 19 Januari 2025)",
  },
];

async function main() {
  for (const testimonial of testimonials) {
    const existing = await prisma.testimonial.findFirst({
      where: { imageUrl: testimonial.imageUrl },
    });

    if (existing) {
      await prisma.testimonial.update({
        where: { id: existing.id },
        data: { ...testimonial, rating: 5, isPublished: true },
      });
      console.log(`UPDATE ${testimonial.deviceType}`);
    } else {
      await prisma.testimonial.create({
        data: { ...testimonial, rating: 5, isPublished: true },
      });
      console.log(`CREATE ${testimonial.deviceType}`);
    }
  }
}

main()
  .catch((error) => {
    console.error("Gagal menyimpan testimoni:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
