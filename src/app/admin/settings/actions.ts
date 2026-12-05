"use server";

import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/admin-auth";
import { z } from "zod";
import { isSafeMediaUrl } from "@/lib/safe-url";
import { revalidatePath, revalidateTag } from "next/cache";
import { PUBLIC_CACHE_TAGS } from "@/lib/public-data";
import { ADMIN_CACHE_TAGS, getCachedAdminSiteSetting } from "@/lib/admin-data";

const siteSettingSchema = z.object({
  brandName: z.string().min(1, "Nama brand wajib diisi").default("TechFixSoftware"),
  logoUrl: z
    .string()
    .refine(isSafeMediaUrl, "URL logo harus berupa path lokal (/...) atau HTTPS valid")
    .optional()
    .nullable(),
  whatsappNumber: z.string().optional().nullable(),
  minPriceLabel: z.string().min(1, "Label harga minimum wajib diisi").default("mulai dari Rp50.000"),
});

export type SiteSettingData = {
  id: string;
  brandName: string;
  logoUrl: string | null;
  whatsappNumber: string | null;
  minPriceLabel: string;
  popupEnabled: boolean;
  popupBadge: string | null;
  popupTitle: string | null;
  popupDescription: string | null;
  popupImageUrl: string | null;
  popupCtaLabel: string | null;
  popupCtaHref: string | null;
  popupFootnote: string | null;
};

function isSafeCtaHref(val: string) {
  const trimmed = val.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  if (trimmed.startsWith("#")) return true;
  try {
    const u = new URL(trimmed);
    return u.protocol === "https:";
  } catch {
    return false;
  }
}

const popupSettingSchema = z.object({
  popupEnabled: z.boolean(),
  popupBadge: z.string().max(50, "Badge maksimal 50 karakter").nullable(),
  popupTitle: z.string().max(120, "Judul maksimal 120 karakter").nullable(),
  popupDescription: z.string().max(500, "Deskripsi maksimal 500 karakter").nullable(),
  popupImageUrl: z
    .string()
    .refine(isSafeMediaUrl, "URL foto harus berupa path lokal (/...) atau HTTPS valid")
    .nullable(),
  popupCtaLabel: z.string().max(60, "Label tombol maksimal 60 karakter").nullable(),
  popupCtaHref: z
    .string()
    .refine(isSafeCtaHref, "Link tombol harus berupa path lokal (/..., #...) atau URL HTTPS valid")
    .nullable(),
  popupFootnote: z.string().max(160, "Catatan kaki maksimal 160 karakter").nullable(),
});

export async function getSiteSetting(): Promise<SiteSettingData> {
  await requireAdminSession();
  return getCachedAdminSiteSetting();
}

export async function updateSiteSetting(formData: FormData) {
  await requireAdminSession();

  const brandName = (formData.get("brandName") as string) || "TechFixSoftware";
  const logoUrlRaw = formData.get("logoUrl") as string;
  const whatsappNumberRaw = formData.get("whatsappNumber") as string;
  const minPriceLabel = (formData.get("minPriceLabel") as string) || "mulai dari Rp50.000";

  // Critical requirement: empty whatsappNumber stored as NULL, not empty string
  const whatsappNumber =
    whatsappNumberRaw && whatsappNumberRaw.trim().length > 0
      ? whatsappNumberRaw.trim()
      : null;

  const logoUrl =
    logoUrlRaw && logoUrlRaw.trim().length > 0 ? logoUrlRaw.trim() : null;

  const validation = siteSettingSchema.safeParse({
    brandName,
    logoUrl,
    whatsappNumber,
    minPriceLabel,
  });

  if (!validation.success) {
    return {
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: validation.error.issues[0]?.message || "Input tidak valid",
      },
    };
  }

  try {
    const updated = await prisma.siteSetting.upsert({
      where: { id: "singleton" },
      update: {
        brandName: validation.data.brandName,
        logoUrl: validation.data.logoUrl,
        whatsappNumber: validation.data.whatsappNumber,
        minPriceLabel: validation.data.minPriceLabel,
      },
      create: {
        id: "singleton",
        brandName: validation.data.brandName,
        logoUrl: validation.data.logoUrl,
        whatsappNumber: validation.data.whatsappNumber,
        minPriceLabel: validation.data.minPriceLabel,
      },
    });

    revalidatePath("/admin/settings");
    revalidatePath("/");
    revalidatePath("/services");
    revalidateTag(PUBLIC_CACHE_TAGS.settings);
    revalidateTag(ADMIN_CACHE_TAGS.settings);

    return {
      success: true,
      data: updated,
    };
  } catch (err: unknown) {
    console.error("Error updating site setting:", err);
    return {
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Gagal menyimpan pengaturan situs ke database.",
      },
    };
  }
}

function cleanOptional(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function updatePopupSetting(formData: FormData) {
  await requireAdminSession();

  const popupEnabled = formData.get("popupEnabled") === "true";
  const payload = {
    popupEnabled,
    popupBadge: cleanOptional(formData.get("popupBadge")),
    popupTitle: cleanOptional(formData.get("popupTitle")),
    popupDescription: cleanOptional(formData.get("popupDescription")),
    popupImageUrl: cleanOptional(formData.get("popupImageUrl")),
    popupCtaLabel: cleanOptional(formData.get("popupCtaLabel")),
    popupCtaHref: cleanOptional(formData.get("popupCtaHref")),
    popupFootnote: cleanOptional(formData.get("popupFootnote")),
  };

  if (popupEnabled && !payload.popupTitle) {
    return {
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Judul popup wajib diisi saat popup diaktifkan.",
      },
    };
  }

  const validation = popupSettingSchema.safeParse(payload);
  if (!validation.success) {
    return {
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: validation.error.issues[0]?.message || "Input popup tidak valid",
      },
    };
  }

  try {
    const updated = await prisma.siteSetting.upsert({
      where: { id: "singleton" },
      update: validation.data,
      create: {
        id: "singleton",
        brandName: "TechFixSoftware",
        minPriceLabel: "mulai dari Rp50.000",
        ...validation.data,
      },
    });

    revalidatePath("/admin/settings");
    revalidatePath("/", "layout");
    revalidateTag(PUBLIC_CACHE_TAGS.settings);
    revalidateTag(ADMIN_CACHE_TAGS.settings);

    return {
      success: true,
      data: updated,
    };
  } catch (err: unknown) {
    console.error("Error updating popup setting:", err);
    return {
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Gagal menyimpan pengaturan popup ke database.",
      },
    };
  }
}
