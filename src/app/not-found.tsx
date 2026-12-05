import Link from "next/link";
import { PublicHeader } from "@/components/public/public-header";
import { PublicFooter } from "@/components/public/public-footer";
import { IconArrowRight, IconHome } from "@tabler/icons-react";

export default function NotFound() {
  return (
    <div className="page-canvas flex min-h-screen flex-col bg-white">
      <PublicHeader />

      <main
        id="main"
        className="mx-auto flex w-full max-w-[1200px] flex-1 items-center px-4 pt-32 pb-20 lg:px-8"
      >
        <div className="max-w-lg space-y-5">
          <p className="inline-flex rounded-full bg-[#F0FDFA] px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#0F766E]">
            404 &middot; Halaman Tidak Ditemukan
          </p>
          <h1 className="font-heading text-3xl font-bold tracking-[-0.02em] text-[#0B1220] sm:text-4xl">
            Tautan ini tidak tersedia atau sudah dipindahkan.
          </h1>
          <p className="text-sm leading-relaxed text-[#5B6576]">
            Periksa kembali alamat URL yang Anda buka, atau langsung jelajahi katalog layanan
            servis software Android TechFixSoftware.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link href="/" className="btn-pill-primary">
              <IconHome className="h-4 w-4" />
              <span>Kembali ke Beranda</span>
            </Link>
            <Link href="/services" className="btn-pill-outline-teal">
              <span>Lihat Katalog Layanan</span>
              <IconArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
