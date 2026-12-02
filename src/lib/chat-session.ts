import crypto from "crypto";
import { z } from "zod";
import { normalizePhone } from "@/lib/phone";
import { prisma } from "@/lib/prisma";

const SHORT_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const CHAT_IDLE_TIMEOUT_MS = 5 * 60 * 1000; // 5 menit tanpa aktivitas

export function isSessionExpired(lastMessageAt: Date, nowMs = Date.now()): boolean {
  return nowMs - lastMessageAt.getTime() > CHAT_IDLE_TIMEOUT_MS;
}

/**
 * Menghapus sesi Live Chat (dan seluruh pesannya via Cascade) yang tidak aktif > 5 menit.
 */
export async function cleanupExpiredChatSessions(): Promise<void> {
  const cutoff = new Date(Date.now() - CHAT_IDLE_TIMEOUT_MS);
  try {
    await prisma.chatSession.deleteMany({
      where: {
        lastMessageAt: { lt: cutoff },
      },
    });
  } catch (error) {
    console.error("Gagal membersihkan sesi chat kadaluarsa:", error);
  }
}

export function generateSessionToken(): string {
  return crypto.randomBytes(16).toString("hex");
}

export function generateShortCode(length = 4): string {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += SHORT_CODE_CHARS[bytes[i] % SHORT_CODE_CHARS.length];
  }
  return out;
}

export const startChatSessionSchema = z.object({
  token: z.string().trim().min(16).max(64).optional(),
  customerName: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter")
    .max(60, "Nama maksimal 60 karakter"),
  customerPhone: z
    .string()
    .trim()
    .min(8, "Nomor WhatsApp minimal 8 digit")
    .max(24, "Nomor WhatsApp terlalu panjang")
    .refine((val) => normalizePhone(val).length >= 9, {
      message: "Format nomor WhatsApp tidak valid",
    }),
  pagePath: z.string().trim().max(160).optional(),
  botContext: z.string().trim().max(400).optional(),
  initialMessage: z
    .string()
    .trim()
    .min(5, "Keluhan minimal 5 karakter")
    .max(600, "Keluhan maksimal 600 karakter"),
  website: z.string().optional(), // honeypot anti-bot
});

export const sendCustomerMessageSchema = z.object({
  token: z.string().trim().min(16).max(64),
  text: z
    .string()
    .trim()
    .min(1, "Pesan tidak boleh kosong")
    .max(600, "Pesan maksimal 600 karakter"),
});

export const adminReplySchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Balasan tidak boleh kosong")
    .max(1200, "Balasan maksimal 1200 karakter"),
});

export const adminUpdateStatusSchema = z.object({
  status: z.enum(["OPEN", "CLOSED"]),
});

export function sanitizePagePath(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/")) return null;
  return trimmed.slice(0, 160);
}
