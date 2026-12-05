import * as React from "react";
import { TestimonialForm } from "@/app/admin/testimonials/testimonial-form";

export default async function NewTestimonialPage({
  searchParams,
}: {
  searchParams: Promise<{ name?: string; device?: string }>;
}) {
  const { name, device } = await searchParams;
  const hasPrefill = Boolean(name?.trim() || device?.trim());

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-[var(--color-primary)]">
          Tambah Testimoni Baru
        </h1>
        <p className="text-sm text-[var(--color-muted)] mt-1">
          Input ulasan pelanggan secara manual (DEC-005). Hanya testimoni terbit yang tampil di website.
        </p>
      </div>

      <TestimonialForm
        initialData={
          hasPrefill
            ? {
                customerName: name?.trim().slice(0, 100) || "",
                deviceType: device?.trim().slice(0, 120) || "",
                review: "",
                rating: 5,
                isPublished: false,
              }
            : undefined
        }
      />
    </div>
  );
}
