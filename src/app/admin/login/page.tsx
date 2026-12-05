"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { IconArrowLeft, IconLock, IconLoader2, IconShieldCheck } from "@tabler/icons-react";
import { BrandLogo } from "@/components/brand-logo";

export default function AdminLoginPage() {
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/sign-in/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        message?: string;
        code?: string;
      } | null;

      if (!res.ok) {
        if (res.status === 401 || payload?.code === "INVALID_EMAIL_OR_PASSWORD") {
          setError("Email atau password salah.");
        } else {
          setError(payload?.message || `Gagal masuk (HTTP ${res.status}).`);
        }
        setLoading(false);
        return;
      }

      window.location.assign("/admin");
    } catch (err) {
      console.error("Admin login error:", err);
      setError("Terjadi kesalahan koneksi. Muat ulang halaman lalu coba lagi.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F4F7F6] px-4 py-10">
      <div className="animate-tab-in grid w-full max-w-[920px] grid-cols-1 overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white shadow-[0_24px_60px_rgba(11,18,32,0.12)] md:grid-cols-12">
        {/* Left Brand Panel (Midnight Navy + Editorial Photo) */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-[#0B1220] p-10 text-white md:col-span-5 md:flex">
          <div className="absolute inset-0 z-0" aria-hidden="true">
            <Image
              src="/images/redesign/hero-android-lab.jpg"
              alt=""
              fill
              priority
              sizes="400px"
              className="object-cover object-center opacity-35"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(155deg, rgba(11,18,32,0.92) 0%, rgba(11,18,32,0.82) 55%, rgba(15,118,110,0.55) 100%)",
              }}
            />
          </div>

          <div className="relative z-10">
            <BrandLogo className="h-9" light priority />
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 font-mono text-[11px] font-semibold text-[#2DD4BF]">
              <IconShieldCheck className="h-3.5 w-3.5" />
              OPS &amp; CMS PANEL
            </span>
          </div>

          <div className="relative z-10 space-y-3">
            <h2 className="font-heading text-2xl font-bold leading-snug text-white">
              Panel Operasional TechFixSoftware
            </h2>
            <p className="text-xs leading-relaxed text-white/75">
              Kelola leads servis, live chat pelanggan, katalog layanan, artikel SEO, dan dokumentasi
              testimoni dari satu dashboard terpusat.
            </p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-8 sm:p-10 md:col-span-7 md:p-12">
          <div className="mb-7">
            <div className="mb-5 md:hidden">
              <BrandLogo className="h-9" priority />
            </div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F766E]">
              Autentikasi Admin
            </p>
            <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-tight text-[#0B1220]">
              Masuk ke Dashboard
            </h1>
            <p className="mt-1 text-sm text-[#5B6576]">
              Gunakan akun operator resmi TechFixSoftware.
            </p>
          </div>

          {error && (
            <Alert variant="danger" className="mb-5">
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                required
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                autoComplete="email"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                autoComplete="current-password"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-pill-primary mt-3 w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <IconLoader2 className="h-4 w-4 animate-spin" />
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <>
                  <IconLock className="h-4 w-4" />
                  <span>Masuk ke Panel Admin</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-8 border-t border-[#E2E8F0] pt-5">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B6576] transition-colors hover:text-[#0F766E]"
            >
              <IconArrowLeft className="h-3.5 w-3.5" />
              <span>Kembali ke Website Publik</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
