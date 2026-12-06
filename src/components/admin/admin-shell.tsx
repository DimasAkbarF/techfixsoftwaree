"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconDashboard,
  IconTool,
  IconBrandAndroid,
  IconUsers,
  IconMessageCircle,
  IconArticle,
  IconStar,
  IconSettings,
  IconExternalLink,
  IconMenu2,
  IconX,
  IconSearch,
  IconLayoutSidebar,
  IconBolt,
  IconMaximize,
  IconMinimize,
} from "@tabler/icons-react";
import type { AdminShellMeta } from "@/lib/admin-data";
import { BrandLogo } from "@/components/brand-logo";
import { AdminNavLogout } from "@/components/admin/admin-nav-logout";
import {
  ManualOrderDialog,
  type ManualOrderPrefill,
} from "@/components/admin/manual-order-dialog";
import { AdminCommandPalette } from "@/components/admin/admin-command-palette";
import { AdminCallAlert } from "@/components/admin/admin-call-alert";

interface AdminShellContextValue {
  openManualOrder: (
    prefill?: ManualOrderPrefill,
    onCreated?: (lead: { id: string; status: string }) => void
  ) => void;
  openCommandPalette: () => void;
}

const AdminShellContext = React.createContext<AdminShellContextValue>({
  openManualOrder: () => {},
  openCommandPalette: () => {},
});

export function useAdminShell() {
  return React.useContext(AdminShellContext);
}

const PAGE_TITLES: Array<{ match: string; exact?: boolean; title: string }> = [
  { match: "/admin", exact: true, title: "Dashboard" },
  { match: "/admin/leads", title: "Leads & Order" },
  { match: "/admin/chats", title: "Live Chat CS" },
  { match: "/admin/services", title: "Katalog Layanan" },
  { match: "/admin/roms", title: "Custom ROM" },
  { match: "/admin/articles", title: "Artikel SEO" },
  { match: "/admin/testimonials", title: "Testimoni" },
  { match: "/admin/settings", title: "Pengaturan Situs" },
];

function resolvePageTitle(pathname: string) {
  for (const item of PAGE_TITLES) {
    if (item.exact ? pathname === item.match : pathname.startsWith(item.match)) {
      return item.title;
    }
  }
  return "Panel Admin";
}

export function AdminShell({
  meta,
  children,
}: {
  meta: AdminShellMeta;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isChatFullScreen = pathname.startsWith("/admin/chats");
  const [collapsed, setCollapsed] = React.useState(false);
  const [zenMode, setZenMode] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [orderOpen, setOrderOpen] = React.useState(false);
  const [orderPrefill, setOrderPrefill] = React.useState<ManualOrderPrefill | null>(null);
  const orderOnCreatedRef = React.useRef<
    ((lead: { id: string; status: string }) => void) | undefined
  >(undefined);
  const [cmdkOpen, setCmdkOpen] = React.useState(false);

  React.useEffect(() => {
    if (!isChatFullScreen && zenMode) {
      setZenMode(false);
    }
  }, [isChatFullScreen, zenMode]);

  const openManualOrder = React.useCallback(
    (
      prefill?: ManualOrderPrefill,
      onCreated?: (lead: { id: string; status: string }) => void
    ) => {
      setOrderPrefill(prefill ?? null);
      orderOnCreatedRef.current = onCreated;
      setOrderOpen(true);
    },
    []
  );

  // Global Ctrl+K / Cmd+K & Escape for mobile drawer
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdkOpen(true);
      } else if (e.key === "Escape" && mobileOpen) {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  const navGroups = [
    {
      label: "Operasional",
      items: [
        { label: "Dashboard", href: "/admin", icon: IconDashboard },
        {
          label: "Leads & Order",
          href: "/admin/leads",
          icon: IconUsers,
          badge: meta.dueLeadsCount > 0 ? String(meta.dueLeadsCount) : undefined,
          badgeTone: "neutral" as const,
        },
        {
          label: "Live Chat CS",
          href: "/admin/chats",
          icon: IconMessageCircle,
          badge: meta.unreadChatsCount > 0 ? String(meta.unreadChatsCount) : undefined,
          badgeTone: "alert" as const,
        },
      ],
    },
    {
      label: "Katalog & Konten",
      items: [
        {
          label: "Layanan",
          href: "/admin/services",
          icon: IconTool,
          count: meta.activeServicesCount,
        },
        { label: "Custom ROM", href: "/admin/roms", icon: IconBrandAndroid },
        {
          label: "Artikel SEO",
          href: "/admin/articles",
          icon: IconArticle,
          count: meta.articlesCount,
        },
        { label: "Testimoni", href: "/admin/testimonials", icon: IconStar },
      ],
    },
    {
      label: "Sistem",
      items: [{ label: "Pengaturan Situs", href: "/admin/settings", icon: IconSettings }],
    },
  ];

  const renderSidebarBody = (isCompact: boolean, onNavigate?: () => void) => (
    <>
      {/* Brand Header */}
      <div className="flex h-14 items-center justify-between border-b border-white/10 px-4">
        <Link
          href="/admin"
          onClick={onNavigate}
          aria-label="TechFixSoftware Admin"
          className={`flex items-center gap-2 overflow-hidden ${isCompact ? "mx-auto" : ""}`}
        >
          {isCompact ? (
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2dd4bf]/35 bg-[#14b8a6]/15 font-heading text-xs font-bold text-[#5eead4]">
              TF
            </span>
          ) : (
            <>
              <BrandLogo className="h-7 shrink-0" light />
              <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#5eead4]">
                OPS
              </span>
            </>
          )}
        </Link>
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Tutup navigasi"
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white md:hidden"
          >
            <IconX className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Auto-Capture Status Bar (Full-Auto Lead Capture) */}
      <div className="px-3 pt-3 pb-2">
        <Link
          href="/admin/leads"
          onClick={onNavigate}
          title={`Auto-Capture Aktif (${meta.autoCaptured24h} masuk 24 jam terakhir)`}
          className={`flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-[#2dd4bf]/25 bg-[#14b8a6]/10 text-xs font-semibold text-[#5eead4] transition-colors hover:bg-[#14b8a6]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399] ${
            isCompact ? "justify-center px-0" : "px-2.5"
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <IconBolt className="h-3.5 w-3.5 shrink-0 text-[#34d399]" />
            {!isCompact && <span className="truncate">Auto-Capture</span>}
          </span>
          {!isCompact && (
            <span className="shrink-0 rounded bg-[#0b1220]/70 px-1.5 py-0.5 font-mono text-[10px] text-[#99f6e4]">
              {meta.autoCaptured24h}/24j
            </span>
          )}
        </Link>
      </div>

      {/* Grouped Navigation */}
      <nav aria-label="Navigasi admin" className="flex-1 space-y-5 overflow-y-auto px-3 py-2">
        {navGroups.map((group) => (
          <div key={group.label}>
            {!isCompact && (
              <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                {group.label}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      prefetch={true}
                      onClick={onNavigate}
                      title={isCompact ? item.label : undefined}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center justify-between rounded-xl py-2.5 text-xs transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2DD4BF] ${
                        isCompact ? "justify-center px-0" : "px-3"
                      } ${
                        active
                          ? "bg-[#0F766E] font-semibold text-white shadow-xs"
                          : "font-medium text-slate-300 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active ? "text-[#2DD4BF]" : "text-slate-400"
                          }`}
                        />
                        {!isCompact && <span className="truncate">{item.label}</span>}
                      </span>
                      {!isCompact && "badge" in item && item.badge && (
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                            item.badgeTone === "alert"
                              ? "bg-rose-500 text-white"
                              : "bg-white/10 text-slate-200"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                      {!isCompact && "count" in item && typeof item.count === "number" && (
                        <span className="font-mono text-[10px] text-slate-400">{item.count}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer: Logout */}
      <div className="border-t border-white/10 p-3">
        <AdminNavLogout variant="dark" compact={isCompact} />
      </div>
    </>
  );

  const pageTitle = resolvePageTitle(pathname);

  return (
    <AdminShellContext.Provider
      value={{
        openManualOrder,
        openCommandPalette: () => setCmdkOpen(true),
      }}
    >
      <div
        className={`flex bg-[#0b1220] ${
          isChatFullScreen ? "h-dvh overflow-hidden" : "min-h-screen"
        }`}
      >
        {/* Desktop Collapsible Navy Sidebar */}
        {!(isChatFullScreen && zenMode) && (
          <aside
            className={`admin-sidebar-shell hidden shrink-0 flex-col text-slate-200 transition-[width] duration-200 md:flex ${
              collapsed ? "w-[68px]" : "w-60"
            }`}
          >
            {renderSidebarBody(collapsed)}
          </aside>
        )}

        {/* Mobile Slide-Over Navy Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <div
              className="fixed inset-0 bg-[#0b1220]/60 backdrop-blur-[2px]"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <aside className="admin-sidebar-shell relative z-10 flex w-72 max-w-[85vw] flex-col text-slate-200 shadow-2xl">
              {renderSidebarBody(false, () => setMobileOpen(false))}
            </aside>
          </div>
        )}

        {/* Workspace Sheet: Full-bleed edge-to-edge on Live Chat, inset Studio card on other admin pages */}
        <div
          className={`flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden ${
            isChatFullScreen
              ? "bg-white"
              : "bg-[#F4F7F6] md:my-2.5 md:mr-2.5 md:rounded-2xl md:border md:border-white/10 md:shadow-2xl"
          }`}
        >
          {/* Integrated SiteHeader */}
          <header
            className={`sticky top-0 z-20 flex shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur ${
              isChatFullScreen ? "h-13 lg:px-5" : "h-14 lg:px-6"
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              {/* Mobile hamburger (44x44 touch target) */}
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Buka menu navigasi admin"
                className="inline-flex h-11 w-11 -ml-2 cursor-pointer items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#0b1220] md:hidden"
              >
                <IconMenu2 className="h-5 w-5" />
              </button>

              {/* Desktop sidebar collapse / restore toggle */}
              <button
                type="button"
                onClick={() => {
                  if (isChatFullScreen && zenMode) {
                    setZenMode(false);
                  } else {
                    setCollapsed((c) => !c);
                  }
                }}
                aria-label={
                  isChatFullScreen && zenMode
                    ? "Tampilkan sidebar navigasi"
                    : collapsed
                      ? "Perluas sidebar"
                      : "Ciutkan sidebar"
                }
                title={
                  isChatFullScreen && zenMode
                    ? "Tampilkan sidebar navigasi"
                    : collapsed
                      ? "Perluas sidebar"
                      : "Ciutkan sidebar"
                }
                className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-[#0b1220] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] md:inline-flex"
              >
                <IconLayoutSidebar className="h-4 w-4" />
              </button>

              <div className="hidden h-4 w-px bg-slate-200 md:block" />
              <h1 className="truncate font-heading text-sm font-semibold tracking-tight text-[#0b1220]">
                {pageTitle}
              </h1>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {isChatFullScreen && (
                <button
                  type="button"
                  onClick={() => setZenMode((prev) => !prev)}
                  aria-pressed={zenMode}
                  title={zenMode ? "Keluar layar penuh" : "Mode layar penuh (sembunyikan sidebar)"}
                  className={`hidden h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] md:inline-flex ${
                    zenMode
                      ? "border-teal-300 bg-teal-50 text-teal-900 hover:bg-teal-100"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-[#0b1220]"
                  }`}
                >
                  {zenMode ? (
                    <>
                      <IconMinimize className="h-3.5 w-3.5 text-teal-700" />
                      <span>Tampilkan Sidebar</span>
                    </>
                  ) : (
                    <>
                      <IconMaximize className="h-3.5 w-3.5 text-slate-500" />
                      <span>Layar Penuh</span>
                    </>
                  )}
                </button>
              )}

              {/* Mobile-only Auto-Capture indicator */}
              <Link
                href="/admin/leads"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-2.5 text-[11px] font-semibold text-teal-800 md:hidden"
              >
                <IconBolt className="h-3.5 w-3.5 text-teal-600" />
                <span>Auto ({meta.autoCaptured24h})</span>
              </Link>

              {/* Command Palette Trigger */}
              <button
                type="button"
                onClick={() => setCmdkOpen(true)}
                className="inline-flex h-9 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-[#CBD5E1] bg-[#F4F7F6] px-3.5 text-xs text-[#5B6576] transition-all hover:border-[#0F766E]/50 hover:bg-white hover:text-[#0B1220] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
              >
                <IconSearch className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                <span className="hidden sm:inline">Cari cepat...</span>
                <kbd className="hidden rounded-full border border-[#E2E8F0] bg-white px-2 py-0.5 font-mono text-[10px] text-[#5B6576] sm:inline">
                  Ctrl K
                </kbd>
              </button>

              {/* Unread Live Chat Pill (only when unread > 0 and not already on /admin/chats) */}
              {meta.unreadChatsCount > 0 && !isChatFullScreen && (
                <Link
                  href="/admin/chats"
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
                  <span>{meta.unreadChatsCount} chat baru</span>
                </Link>
              )}

              {/* Public Web Link */}
              <Link
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#0b1220] sm:inline-flex"
              >
                <span>Web Publik</span>
                <IconExternalLink className="h-3.5 w-3.5 text-slate-400" />
              </Link>
            </div>
          </header>

          {/* Main Page Content */}
          {isChatFullScreen ? (
            <main className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
              {children}
            </main>
          ) : (
            <main className="flex-1 bg-[#f7faf9] p-4 sm:p-5 lg:p-6">
              <div className="mx-auto w-full max-w-[1440px]">{children}</div>
            </main>
          )}
        </div>
      </div>

      {/* Native <dialog> Modals */}
      <ManualOrderDialog
        open={orderOpen}
        onClose={() => {
          setOrderOpen(false);
          setOrderPrefill(null);
          orderOnCreatedRef.current = undefined;
        }}
        services={meta.services}
        prefill={orderPrefill}
        onCreated={(lead) => orderOnCreatedRef.current?.(lead)}
      />
      <AdminCommandPalette
        open={cmdkOpen}
        onClose={() => setCmdkOpen(false)}
        onOpenManualOrder={() => openManualOrder()}
        unreadChatsCount={meta.unreadChatsCount}
      />
      <AdminCallAlert />
    </AdminShellContext.Provider>
  );
}
