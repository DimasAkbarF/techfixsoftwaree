import { cache } from "react";
import { unstable_cache } from "next/cache";
import { LeadSource, LeadStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const ADMIN_CACHE_TAGS = {
  dashboard: "admin-dashboard",
  leads: "admin-leads",
  services: "admin-services",
  articles: "admin-articles",
  roms: "admin-roms",
  testimonials: "admin-testimonials",
  settings: "admin-settings",
  templates: "admin-templates",
} as const;

export function isWaInboundWebhookConfigured(): boolean {
  return Boolean(
    process.env.WHATSAPP_APP_SECRET?.trim() ||
      process.env.WHATSAPP_WEBHOOK_SECRET?.trim()
  );
}

export interface AdminShellMeta {
  dueLeadsCount: number;
  inquiriesCount: number;
  autoCaptured24h: number;
  waWebhookConfigured: boolean;
  unreadChatsCount: number;
  openChatsCount: number;
  activeServicesCount: number;
  articlesCount: number;
  services: Array<{
    id: string;
    name: string;
    priceFromLabel: string;
  }>;
}

export interface AdminDashboardLeadItem {
  id: string;
  name: string;
  phone: string | null;
  deviceType: string;
  complaint: string;
  serviceName: string;
  status: string;
  source: string;
  refCode: string | null;
  landingPage: string | null;
  serviceMode: string;
  paymentStatus: string;
  paidAmount: number | null;
  agreedPrice: number | null;
  adminNote: string | null;
  nextFollowUpAt: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface AdminDashboardSummary {
  newLeadsCount: number;
  inquiries30d: number;
  autoCaptured24h: number;
  waWebhookConfigured: boolean;
  activeServicesCount: number;
  articlesCount: number;
  draftArticlesCount: number;
  articlesMissingMetaCount: number;
  testimonialsCount: number;
  dueLeadsCount: number;
  coldLeadsCount: number;
  unpaidSummary: {
    count: number;
    totalRemaining: number;
  };
  whatsappConfigured: boolean;
  revenue30d: number;
  revenuePrev30d: number;
  pipelineValue: number;
  negotiatingValue: number;
  scheduledValue: number;
  negotiatingCount: number;
  analysingCount: number;
  scheduledCount: number;
  avgTicketSize: number;
  openChatsCount: number;
  unreadChatsCount: number;
  stageCounts: Record<LeadStatus, number>;
  stageValues: Record<LeadStatus, number>;
  funnel30d: {
    total: number;
    inquiryCount: number;
    newCount: number;
    contactedCount: number;
    analysingCount: number;
    negotiatingCount: number;
    scheduledCount: number;
    doneCount: number;
    cancelledCount: number;
    closingRate: number;
  };
  dailySeries90d: Array<{
    date: string;
    label: string;
    leads: number;
    done: number;
    revenue: number;
  }>;
  topServices: Array<{
    serviceName: string;
    leadCount: number;
    doneCount: number;
    revenue: number;
  }>;
  recentOpenChats: Array<{
    id: string;
    shortCode: string;
    customerName: string;
    customerPhone: string | null;
    pagePath: string | null;
    unreadByAdmin: number;
    lastMessageAt: Date | string;
  }>;
  recentLeads: AdminDashboardLeadItem[];
}

const fetchAdminShellMetaCached = unstable_cache(
  async (): Promise<AdminShellMeta> => {
    const [counts, services] = await Promise.all([
      prisma.$queryRaw<
        Array<{
          due_leads: number;
          inquiries_count: number;
          auto_captured_24h: number;
          open_chats: number;
          unread_chats: number;
          active_services: number;
          articles: number;
        }>
      >`
        SELECT
          (SELECT count(*)::int FROM "Lead"
            WHERE status IN ('NEW', 'CONTACTED', 'ANALYSING', 'NEGOTIATING')
               OR (status = 'SCHEDULED' AND "nextFollowUpAt" <= NOW())) AS due_leads,
          (SELECT count(*)::int FROM "Lead" WHERE status = 'INQUIRY') AS inquiries_count,
          (SELECT count(*)::int FROM "Lead"
            WHERE source <> 'WA_MANUAL'
              AND "createdAt" >= NOW() - INTERVAL '24 hours') AS auto_captured_24h,
          (SELECT count(*)::int FROM "ChatSession" WHERE status = 'OPEN') AS open_chats,
          (SELECT COALESCE(SUM("unreadByAdmin"), 0)::int FROM "ChatSession" WHERE status = 'OPEN') AS unread_chats,
          (SELECT count(*)::int FROM "Service" WHERE "isPublished" = true) AS active_services,
          (SELECT count(*)::int FROM "Article" WHERE status = 'PUBLISHED') AS articles
      `,
      prisma.service.findMany({
        where: { isPublished: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: { id: true, name: true, priceFromLabel: true },
      }),
    ]);

    const row = counts[0];
    return {
      dueLeadsCount: Number(row?.due_leads) || 0,
      inquiriesCount: Number(row?.inquiries_count) || 0,
      autoCaptured24h: Number(row?.auto_captured_24h) || 0,
      waWebhookConfigured: isWaInboundWebhookConfigured(),
      unreadChatsCount: Number(row?.unread_chats) || 0,
      openChatsCount: Number(row?.open_chats) || 0,
      activeServicesCount: Number(row?.active_services) || 0,
      articlesCount: Number(row?.articles) || 0,
      services,
    };
  },
  ["admin-shell-meta-v2"],
  {
    revalidate: 30,
    tags: [
      ADMIN_CACHE_TAGS.dashboard,
      ADMIN_CACHE_TAGS.leads,
      ADMIN_CACHE_TAGS.services,
      ADMIN_CACHE_TAGS.articles,
    ],
  }
);

const fetchAdminDashboardCached = unstable_cache(
  async (): Promise<AdminDashboardSummary> => {
    const [counts, recentLeadsRaw, openChats, dailyRows, topServiceRows, setting] =
      await Promise.all([
        prisma.$queryRaw<
          Array<{
            new_leads: number;
            inquiries_30d: number;
            auto_captured_24h: number;
            active_services: number;
            articles: number;
            draft_articles: number;
            missing_meta_articles: number;
            testimonials: number;
            due_leads: number;
            cold_leads: number;
            unpaid_count: number;
            unpaid_remaining: number;
            revenue_30d: number;
            revenue_prev_30d: number;
            done_30d_completed: number;
            negotiating_value: number;
            scheduled_value: number;
            scheduled_count: number;
            open_chats: number;
            unread_chats: number;
            s_inquiry: number;
            s_new: number;
            s_contacted: number;
            s_analysing: number;
            s_negotiating: number;
            s_scheduled: number;
            s_done: number;
            s_cancelled: number;
            v_inquiry: number;
            v_new: number;
            v_contacted: number;
            v_analysing: number;
            v_negotiating: number;
            v_scheduled: number;
            v_done: number;
            v_cancelled: number;
            f30_total_confirmed: number;
            f30_new: number;
            f30_contacted: number;
            f30_analysing: number;
            f30_negotiating: number;
            f30_scheduled: number;
            f30_done: number;
            f30_cancelled: number;
          }>
        >`
          SELECT
            (SELECT count(*)::int FROM "Lead" WHERE status = 'NEW') AS new_leads,
            (SELECT count(*)::int FROM "Lead"
              WHERE status = 'INQUIRY'
                AND "createdAt" >= NOW() - INTERVAL '30 days') AS inquiries_30d,
            (SELECT count(*)::int FROM "Lead"
              WHERE source <> 'WA_MANUAL'
                AND "createdAt" >= NOW() - INTERVAL '24 hours') AS auto_captured_24h,
            (SELECT count(*)::int FROM "Service" WHERE "isPublished" = true) AS active_services,
            (SELECT count(*)::int FROM "Article" WHERE status = 'PUBLISHED') AS articles,
            (SELECT count(*)::int FROM "Article" WHERE status = 'DRAFT') AS draft_articles,
            (SELECT count(*)::int FROM "Article"
              WHERE status = 'PUBLISHED'
                AND (COALESCE(TRIM("metaTitle"), '') = '' OR COALESCE(TRIM("metaDescription"), '') = '')) AS missing_meta_articles,
            (SELECT count(*)::int FROM "Testimonial") AS testimonials,
            (SELECT count(*)::int FROM "Lead"
              WHERE status IN ('NEW', 'CONTACTED', 'ANALYSING', 'NEGOTIATING')
                 OR (status = 'SCHEDULED' AND "nextFollowUpAt" <= NOW())) AS due_leads,
            (SELECT count(*)::int FROM "Lead"
              WHERE status IN ('ANALYSING', 'NEGOTIATING')
                AND "updatedAt" <= NOW() - INTERVAL '24 hours') AS cold_leads,
            (SELECT count(*)::int FROM "Lead"
              WHERE status IN ('SCHEDULED', 'DONE')
                AND COALESCE("agreedPrice", 0) > 0
                AND "paymentStatus" IN ('UNPAID', 'DP')) AS unpaid_count,
            (SELECT COALESCE(SUM(GREATEST(0, COALESCE("agreedPrice", 0) - COALESCE("paidAmount", 0))), 0)::int FROM "Lead"
              WHERE status IN ('SCHEDULED', 'DONE')
                AND COALESCE("agreedPrice", 0) > 0
                AND "paymentStatus" IN ('UNPAID', 'DP')) AS unpaid_remaining,
            (SELECT COALESCE(SUM("agreedPrice"), 0)::int FROM "Lead"
              WHERE status = 'DONE'
                AND COALESCE("completedAt", "updatedAt") >= NOW() - INTERVAL '30 days') AS revenue_30d,
            (SELECT COALESCE(SUM("agreedPrice"), 0)::int FROM "Lead"
              WHERE status = 'DONE'
                AND COALESCE("completedAt", "updatedAt") >= NOW() - INTERVAL '60 days'
                AND COALESCE("completedAt", "updatedAt") < NOW() - INTERVAL '30 days') AS revenue_prev_30d,
            (SELECT count(*)::int FROM "Lead"
              WHERE status = 'DONE'
                AND COALESCE("completedAt", "updatedAt") >= NOW() - INTERVAL '30 days') AS done_30d_completed,
            (SELECT COALESCE(SUM("agreedPrice"), 0)::int FROM "Lead"
              WHERE status = 'NEGOTIATING') AS negotiating_value,
            (SELECT COALESCE(SUM("agreedPrice"), 0)::int FROM "Lead"
              WHERE status = 'SCHEDULED') AS scheduled_value,
            (SELECT count(*)::int FROM "Lead" WHERE status = 'SCHEDULED') AS scheduled_count,
            (SELECT count(*)::int FROM "ChatSession" WHERE status = 'OPEN') AS open_chats,
            (SELECT COALESCE(SUM("unreadByAdmin"), 0)::int FROM "ChatSession" WHERE status = 'OPEN') AS unread_chats,
            (SELECT count(*)::int FROM "Lead" WHERE status = 'INQUIRY') AS s_inquiry,
            (SELECT count(*)::int FROM "Lead" WHERE status = 'NEW') AS s_new,
            (SELECT count(*)::int FROM "Lead" WHERE status = 'CONTACTED') AS s_contacted,
            (SELECT count(*)::int FROM "Lead" WHERE status = 'ANALYSING') AS s_analysing,
            (SELECT count(*)::int FROM "Lead" WHERE status = 'NEGOTIATING') AS s_negotiating,
            (SELECT count(*)::int FROM "Lead" WHERE status = 'SCHEDULED') AS s_scheduled,
            (SELECT count(*)::int FROM "Lead" WHERE status = 'DONE') AS s_done,
            (SELECT count(*)::int FROM "Lead" WHERE status = 'CANCELLED') AS s_cancelled,
            (SELECT COALESCE(SUM("agreedPrice"), 0)::int FROM "Lead" WHERE status = 'INQUIRY') AS v_inquiry,
            (SELECT COALESCE(SUM("agreedPrice"), 0)::int FROM "Lead" WHERE status = 'NEW') AS v_new,
            (SELECT COALESCE(SUM("agreedPrice"), 0)::int FROM "Lead" WHERE status = 'CONTACTED') AS v_contacted,
            (SELECT COALESCE(SUM("agreedPrice"), 0)::int FROM "Lead" WHERE status = 'ANALYSING') AS v_analysing,
            (SELECT COALESCE(SUM("agreedPrice"), 0)::int FROM "Lead" WHERE status = 'NEGOTIATING') AS v_negotiating,
            (SELECT COALESCE(SUM("agreedPrice"), 0)::int FROM "Lead" WHERE status = 'SCHEDULED') AS v_scheduled,
            (SELECT COALESCE(SUM("agreedPrice"), 0)::int FROM "Lead" WHERE status = 'DONE') AS v_done,
            (SELECT COALESCE(SUM("agreedPrice"), 0)::int FROM "Lead" WHERE status = 'CANCELLED') AS v_cancelled,
            (SELECT count(*)::int FROM "Lead"
              WHERE status <> 'INQUIRY'
                AND "createdAt" >= NOW() - INTERVAL '30 days') AS f30_total_confirmed,
            (SELECT count(*)::int FROM "Lead" WHERE status = 'NEW' AND "createdAt" >= NOW() - INTERVAL '30 days') AS f30_new,
            (SELECT count(*)::int FROM "Lead" WHERE status = 'CONTACTED' AND "createdAt" >= NOW() - INTERVAL '30 days') AS f30_contacted,
            (SELECT count(*)::int FROM "Lead" WHERE status = 'ANALYSING' AND "createdAt" >= NOW() - INTERVAL '30 days') AS f30_analysing,
            (SELECT count(*)::int FROM "Lead" WHERE status = 'NEGOTIATING' AND "createdAt" >= NOW() - INTERVAL '30 days') AS f30_negotiating,
            (SELECT count(*)::int FROM "Lead" WHERE status = 'SCHEDULED' AND "createdAt" >= NOW() - INTERVAL '30 days') AS f30_scheduled,
            (SELECT count(*)::int FROM "Lead" WHERE status = 'DONE' AND "createdAt" >= NOW() - INTERVAL '30 days') AS f30_done,
            (SELECT count(*)::int FROM "Lead" WHERE status = 'CANCELLED' AND "createdAt" >= NOW() - INTERVAL '30 days') AS f30_cancelled
        `,
        prisma.lead.findMany({
          orderBy: { createdAt: "desc" },
          take: 50,
          select: {
            id: true,
            name: true,
            phone: true,
            deviceType: true,
            complaint: true,
            status: true,
            source: true,
            refCode: true,
            landingPage: true,
            serviceMode: true,
            paymentStatus: true,
            paidAmount: true,
            agreedPrice: true,
            adminNote: true,
            nextFollowUpAt: true,
            createdAt: true,
            updatedAt: true,
            service: { select: { name: true } },
          },
        }),
        prisma.chatSession.findMany({
          where: { status: "OPEN" },
          orderBy: [{ unreadByAdmin: "desc" }, { lastMessageAt: "desc" }],
          take: 10,
          select: {
            id: true,
            shortCode: true,
            customerName: true,
            customerPhone: true,
            pagePath: true,
            unreadByAdmin: true,
            lastMessageAt: true,
          },
        }),
        prisma.$queryRaw<
          Array<{ day: string; label: string; leads: number; done: number; revenue: number }>
        >`
          WITH days AS (
            SELECT d::date AS day_date
            FROM generate_series(
              (NOW() AT TIME ZONE 'Asia/Jakarta')::date - INTERVAL '89 days',
              (NOW() AT TIME ZONE 'Asia/Jakarta')::date,
              INTERVAL '1 day'
            ) AS d
          ),
          incoming AS (
            SELECT (l."createdAt" AT TIME ZONE 'Asia/Jakarta')::date AS dt,
                   COUNT(l.id)::int AS leads
            FROM "Lead" l
            WHERE l."createdAt" >= NOW() - INTERVAL '91 days'
            GROUP BY dt
          ),
          completed AS (
            SELECT (COALESCE(l."completedAt", l."updatedAt") AT TIME ZONE 'Asia/Jakarta')::date AS dt,
                   COUNT(l.id)::int AS done,
                   COALESCE(SUM(l."agreedPrice"), 0)::int AS revenue
            FROM "Lead" l
            WHERE l.status = 'DONE'
              AND COALESCE(l."completedAt", l."updatedAt") >= NOW() - INTERVAL '91 days'
            GROUP BY dt
          )
          SELECT
            TO_CHAR(days.day_date, 'YYYY-MM-DD') AS day,
            TO_CHAR(days.day_date, 'DD/MM') AS label,
            COALESCE(incoming.leads, 0)::int AS leads,
            COALESCE(completed.done, 0)::int AS done,
            COALESCE(completed.revenue, 0)::int AS revenue
          FROM days
          LEFT JOIN incoming ON incoming.dt = days.day_date
          LEFT JOIN completed ON completed.dt = days.day_date
          ORDER BY days.day_date ASC
        `,
        prisma.$queryRaw<
          Array<{
            service_name: string;
            lead_count: number;
            done_count: number;
            revenue: number;
          }>
        >`
          SELECT
            COALESCE(s.name, 'Konsultasi Umum') AS service_name,
            COUNT(l.id)::int AS lead_count,
            COUNT(CASE WHEN l.status = 'DONE' THEN 1 END)::int AS done_count,
            COALESCE(SUM(CASE WHEN l.status = 'DONE' THEN l."agreedPrice" ELSE 0 END), 0)::int AS revenue
          FROM "Lead" l
          LEFT JOIN "Service" s ON s.id = l."serviceId"
          WHERE l."createdAt" >= NOW() - INTERVAL '30 days'
          GROUP BY COALESCE(s.name, 'Konsultasi Umum')
          ORDER BY lead_count DESC, revenue DESC
          LIMIT 6
        `,
        prisma.siteSetting.findUnique({
          where: { id: "singleton" },
          select: { whatsappNumber: true },
        }),
      ]);

    const row = counts[0];
    const f30Confirmed = Number(row?.f30_total_confirmed) || 0;
    const f30Done = Number(row?.f30_done) || 0;
    const done30dCompleted = Number(row?.done_30d_completed) || 0;
    const revenue30d = Number(row?.revenue_30d) || 0;
    const negotiatingValue = Number(row?.negotiating_value) || 0;
    const scheduledValue = Number(row?.scheduled_value) || 0;
    const closingRate = f30Confirmed > 0 ? Math.round((f30Done / f30Confirmed) * 100) : 0;
    const avgTicketSize = done30dCompleted > 0 ? Math.round(revenue30d / done30dCompleted) : 0;

    return {
      newLeadsCount: Number(row?.new_leads) || 0,
      inquiries30d: Number(row?.inquiries_30d) || 0,
      autoCaptured24h: Number(row?.auto_captured_24h) || 0,
      waWebhookConfigured: isWaInboundWebhookConfigured(),
      activeServicesCount: Number(row?.active_services) || 0,
      articlesCount: Number(row?.articles) || 0,
      draftArticlesCount: Number(row?.draft_articles) || 0,
      articlesMissingMetaCount: Number(row?.missing_meta_articles) || 0,
      testimonialsCount: Number(row?.testimonials) || 0,
      dueLeadsCount: Number(row?.due_leads) || 0,
      coldLeadsCount: Number(row?.cold_leads) || 0,
      unpaidSummary: {
        count: Number(row?.unpaid_count) || 0,
        totalRemaining: Number(row?.unpaid_remaining) || 0,
      },
      whatsappConfigured: Boolean(setting?.whatsappNumber?.trim()),
      revenue30d,
      revenuePrev30d: Number(row?.revenue_prev_30d) || 0,
      pipelineValue: negotiatingValue + scheduledValue,
      negotiatingValue,
      scheduledValue,
      negotiatingCount: Number(row?.s_negotiating) || 0,
      analysingCount: Number(row?.s_analysing) || 0,
      scheduledCount: Number(row?.scheduled_count) || 0,
      avgTicketSize,
      openChatsCount: Number(row?.open_chats) || 0,
      unreadChatsCount: Number(row?.unread_chats) || 0,
      stageCounts: {
        INQUIRY: Number(row?.s_inquiry) || 0,
        NEW: Number(row?.s_new) || 0,
        CONTACTED: Number(row?.s_contacted) || 0,
        ANALYSING: Number(row?.s_analysing) || 0,
        NEGOTIATING: Number(row?.s_negotiating) || 0,
        SCHEDULED: Number(row?.s_scheduled) || 0,
        DONE: Number(row?.s_done) || 0,
        CANCELLED: Number(row?.s_cancelled) || 0,
      },
      stageValues: {
        INQUIRY: Number(row?.v_inquiry) || 0,
        NEW: Number(row?.v_new) || 0,
        CONTACTED: Number(row?.v_contacted) || 0,
        ANALYSING: Number(row?.v_analysing) || 0,
        NEGOTIATING: Number(row?.v_negotiating) || 0,
        SCHEDULED: Number(row?.v_scheduled) || 0,
        DONE: Number(row?.v_done) || 0,
        CANCELLED: Number(row?.v_cancelled) || 0,
      },
      funnel30d: {
        total: f30Confirmed,
        inquiryCount: Number(row?.inquiries_30d) || 0,
        newCount: Number(row?.f30_new) || 0,
        contactedCount: Number(row?.f30_contacted) || 0,
        analysingCount: Number(row?.f30_analysing) || 0,
        negotiatingCount: Number(row?.f30_negotiating) || 0,
        scheduledCount: Number(row?.f30_scheduled) || 0,
        doneCount: f30Done,
        cancelledCount: Number(row?.f30_cancelled) || 0,
        closingRate,
      },
      dailySeries90d: dailyRows.map((d) => ({
        date: d.day,
        label: d.label,
        leads: Number(d.leads) || 0,
        done: Number(d.done) || 0,
        revenue: Number(d.revenue) || 0,
      })),
      topServices: topServiceRows.map((s) => ({
        serviceName: s.service_name,
        leadCount: Number(s.lead_count) || 0,
        doneCount: Number(s.done_count) || 0,
        revenue: Number(s.revenue) || 0,
      })),
      recentOpenChats: openChats,
      recentLeads: recentLeadsRaw.map((l) => ({
        id: l.id,
        name: l.name,
        phone: l.phone,
        deviceType: l.deviceType,
        complaint: l.complaint,
        serviceName: l.service?.name || "Konsultasi Umum",
        status: l.status,
        source: l.source,
        refCode: l.refCode,
        landingPage: l.landingPage,
        serviceMode: l.serviceMode,
        paymentStatus: l.paymentStatus,
        paidAmount: l.paidAmount,
        agreedPrice: l.agreedPrice,
        adminNote: l.adminNote,
        nextFollowUpAt: l.nextFollowUpAt,
        createdAt: l.createdAt,
        updatedAt: l.updatedAt,
      })),
    };
  },
  ["admin-dashboard-summary-v5"],
  {
    revalidate: 30,
    tags: [
      ADMIN_CACHE_TAGS.dashboard,
      ADMIN_CACHE_TAGS.leads,
      ADMIN_CACHE_TAGS.services,
      ADMIN_CACHE_TAGS.articles,
      ADMIN_CACHE_TAGS.testimonials,
      ADMIN_CACHE_TAGS.settings,
    ],
  }
);

const fetchAdminServicesCached = unstable_cache(
  async () =>
    prisma.service.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        category: true,
        priceFromLabel: true,
        icon: true,
        sortOrder: true,
        isPublished: true,
      },
    }),
  ["admin-services-list"],
  { revalidate: 60, tags: [ADMIN_CACHE_TAGS.services] }
);

const fetchAdminArticlesCached = unstable_cache(
  async () =>
    prisma.article.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        publishedAt: true,
      },
    }),
  ["admin-articles-list"],
  { revalidate: 60, tags: [ADMIN_CACHE_TAGS.articles] }
);

const fetchAdminRomsCached = unstable_cache(
  async () =>
    prisma.rom.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        name: true,
        logoUrl: true,
        sortOrder: true,
        isPublished: true,
      },
    }),
  ["admin-roms-list"],
  { revalidate: 60, tags: [ADMIN_CACHE_TAGS.roms] }
);

const fetchAdminTestimonialsCached = unstable_cache(
  async () =>
    prisma.testimonial.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        customerName: true,
        deviceType: true,
        review: true,
        rating: true,
        isPublished: true,
      },
    }),
  ["admin-testimonials-list"],
  { revalidate: 60, tags: [ADMIN_CACHE_TAGS.testimonials] }
);

const leadDetailInclude = {
  service: { select: { id: true, name: true, slug: true } },
  activities: { orderBy: { createdAt: "desc" as const } },
} satisfies Prisma.LeadInclude;

export type AdminLeadWithRelations = Prisma.LeadGetPayload<{
  include: typeof leadDetailInclude;
}>;

export interface AdminLeadsPageMetrics {
  total: number;
  confirmedTotal: number;
  inquiriesCount: number;
  activeCount: number;
  doneCount: number;
  overdueCount: number;
  todayCount: number;
  conversionRate: number;
  monthlyRevenueDone: number;
  totalRevenueDone: number;
  scheduledPipeline: number;
  countsByStatus: Record<"ALL" | LeadStatus, number>;
}

export interface AdminLeadsPageResult {
  items: AdminLeadWithRelations[];
  pinnedLead: AdminLeadWithRelations | null;
  pagination: {
    page: number;
    perPage: number;
    total: number;
    totalPages: number;
  };
  metrics: AdminLeadsPageMetrics;
}

export interface AdminLeadsQueryOptions {
  page?: number;
  perPage?: number;
  status?: string;
  source?: string;
  q?: string;
  overdue?: boolean;
  today?: boolean;
  leadId?: string;
}

const fetchAdminLeadMetricsCached = unstable_cache(
  async (): Promise<AdminLeadsPageMetrics> => {
    const rows = await prisma.$queryRaw<
      Array<{
        total: number;
        c_inquiry: number;
        c_new: number;
        c_contacted: number;
        c_analysing: number;
        c_negotiating: number;
        c_scheduled: number;
        c_done: number;
        c_cancelled: number;
        overdue_count: number;
        today_count: number;
        monthly_revenue_done: number;
        total_revenue_done: number;
        scheduled_pipeline: number;
      }>
    >`
      SELECT
        count(*)::int AS total,
        count(*) FILTER (WHERE status = 'INQUIRY')::int AS c_inquiry,
        count(*) FILTER (WHERE status = 'NEW')::int AS c_new,
        count(*) FILTER (WHERE status = 'CONTACTED')::int AS c_contacted,
        count(*) FILTER (WHERE status = 'ANALYSING')::int AS c_analysing,
        count(*) FILTER (WHERE status = 'NEGOTIATING')::int AS c_negotiating,
        count(*) FILTER (WHERE status = 'SCHEDULED')::int AS c_scheduled,
        count(*) FILTER (WHERE status = 'DONE')::int AS c_done,
        count(*) FILTER (WHERE status = 'CANCELLED')::int AS c_cancelled,
        count(*) FILTER (
          WHERE "nextFollowUpAt" IS NOT NULL
            AND "nextFollowUpAt" < NOW()
            AND status NOT IN ('DONE', 'CANCELLED')
        )::int AS overdue_count,
        count(*) FILTER (
          WHERE "nextFollowUpAt" IS NOT NULL
            AND ("nextFollowUpAt" AT TIME ZONE 'Asia/Jakarta')::date
              = (NOW() AT TIME ZONE 'Asia/Jakarta')::date
            AND status NOT IN ('DONE', 'CANCELLED')
        )::int AS today_count,
        COALESCE(SUM("agreedPrice") FILTER (
          WHERE status = 'DONE'
            AND DATE_TRUNC('month', COALESCE("completedAt", "updatedAt") AT TIME ZONE 'Asia/Jakarta')
              = DATE_TRUNC('month', NOW() AT TIME ZONE 'Asia/Jakarta')
        ), 0)::int AS monthly_revenue_done,
        COALESCE(SUM("agreedPrice") FILTER (WHERE status = 'DONE'), 0)::int AS total_revenue_done,
        COALESCE(SUM("agreedPrice") FILTER (WHERE status IN ('NEGOTIATING', 'SCHEDULED')), 0)::int AS scheduled_pipeline
      FROM "Lead"
    `;

    const r = rows[0];
    const total = Number(r?.total) || 0;
    const cInquiry = Number(r?.c_inquiry) || 0;
    const cNew = Number(r?.c_new) || 0;
    const cContacted = Number(r?.c_contacted) || 0;
    const cAnalysing = Number(r?.c_analysing) || 0;
    const cNegotiating = Number(r?.c_negotiating) || 0;
    const cScheduled = Number(r?.c_scheduled) || 0;
    const cDone = Number(r?.c_done) || 0;
    const cCancelled = Number(r?.c_cancelled) || 0;
    const confirmedTotal = Math.max(0, total - cInquiry);
    const activeCount = cNew + cContacted + cAnalysing + cNegotiating + cScheduled;
    const conversionRate =
      confirmedTotal > 0 ? Math.round((cDone / confirmedTotal) * 100) : 0;

    return {
      total,
      confirmedTotal,
      inquiriesCount: cInquiry,
      activeCount,
      doneCount: cDone,
      overdueCount: Number(r?.overdue_count) || 0,
      todayCount: Number(r?.today_count) || 0,
      conversionRate,
      monthlyRevenueDone: Number(r?.monthly_revenue_done) || 0,
      totalRevenueDone: Number(r?.total_revenue_done) || 0,
      scheduledPipeline: Number(r?.scheduled_pipeline) || 0,
      countsByStatus: {
        ALL: total,
        INQUIRY: cInquiry,
        NEW: cNew,
        CONTACTED: cContacted,
        ANALYSING: cAnalysing,
        NEGOTIATING: cNegotiating,
        SCHEDULED: cScheduled,
        DONE: cDone,
        CANCELLED: cCancelled,
      },
    };
  },
  ["admin-leads-metrics-v3"],
  { revalidate: 30, tags: [ADMIN_CACHE_TAGS.leads, ADMIN_CACHE_TAGS.dashboard] }
);

export async function getAdminLeadsPage(
  options: AdminLeadsQueryOptions = {}
): Promise<AdminLeadsPageResult> {
  const page = Math.max(1, Number(options.page) || 1);
  const perPage = Math.min(50, Math.max(10, Number(options.perPage) || 25));
  const q = options.q?.trim() || "";

  const where: Prisma.LeadWhereInput = {};
  if (
    options.status &&
    options.status !== "ALL" &&
    Object.values(LeadStatus).includes(options.status as LeadStatus)
  ) {
    where.status = options.status as LeadStatus;
  }

  if (
    options.source &&
    options.source !== "ALL" &&
    Object.values(LeadSource).includes(options.source as LeadSource)
  ) {
    where.source = options.source as LeadSource;
  }

  if (options.overdue) {
    where.nextFollowUpAt = { lt: new Date() };
    where.status = { notIn: [LeadStatus.DONE, LeadStatus.CANCELLED] };
  } else if (options.today) {
    // Rentang awal s/d akhir hari ini dalam zona waktu WIB (+07:00)
    const nowWib = new Date(Date.now() + 7 * 60 * 60 * 1000);
    const y = nowWib.getUTCFullYear();
    const m = String(nowWib.getUTCMonth() + 1).padStart(2, "0");
    const d = String(nowWib.getUTCDate()).padStart(2, "0");
    const startWib = new Date(`${y}-${m}-${d}T00:00:00+07:00`);
    const endWib = new Date(`${y}-${m}-${d}T23:59:59.999+07:00`);
    where.nextFollowUpAt = { gte: startWib, lte: endWib };
    where.status = { notIn: [LeadStatus.DONE, LeadStatus.CANCELLED] };
  }

  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { phone: { contains: q, mode: "insensitive" } },
      { deviceType: { contains: q, mode: "insensitive" } },
      { complaint: { contains: q, mode: "insensitive" } },
      { refCode: { contains: q, mode: "insensitive" } },
      { id: { endsWith: q, mode: "insensitive" } },
    ];
  }

  const [metrics, total, items] = await Promise.all([
    fetchAdminLeadMetricsCached(),
    prisma.lead.count({ where }),
    prisma.lead.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      include: leadDetailInclude,
    }),
  ]);

  let pinnedLead: AdminLeadWithRelations | null = null;
  if (options.leadId?.trim()) {
    const inPage = items.find((item) => item.id === options.leadId);
    if (inPage) {
      pinnedLead = inPage;
    } else {
      pinnedLead = await prisma.lead.findUnique({
        where: { id: options.leadId.trim() },
        include: leadDetailInclude,
      });
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return {
    items,
    pinnedLead,
    pagination: {
      page: Math.min(page, totalPages),
      perPage,
      total,
      totalPages,
    },
    metrics,
  };
}

const fetchAdminSiteSettingCached = unstable_cache(
  async () =>
    prisma.siteSetting.findUnique({
      where: { id: "singleton" },
      select: {
        id: true,
        brandName: true,
        logoUrl: true,
        whatsappNumber: true,
        minPriceLabel: true,
        popupEnabled: true,
        popupBadge: true,
        popupTitle: true,
        popupDescription: true,
        popupImageUrl: true,
        popupCtaLabel: true,
        popupCtaHref: true,
        popupFootnote: true,
        chatCallEnabled: true,
        chatCallDelaySec: true,
        chatCallRepeatSec: true,
        chatWaFallbackSec: true,
        callMeBotUsername: true,
        ntfyTopic: true,
      },
    }),
  ["admin-site-setting-v3"],
  { revalidate: 60, tags: [ADMIN_CACHE_TAGS.settings] }
);

export const getCachedAdminShellMeta = cache(async (): Promise<AdminShellMeta> => {
  try {
    return await fetchAdminShellMetaCached();
  } catch (error) {
    console.error("admin-data: gagal memuat shell meta", error);
    return {
      dueLeadsCount: 0,
      inquiriesCount: 0,
      autoCaptured24h: 0,
      waWebhookConfigured: isWaInboundWebhookConfigured(),
      unreadChatsCount: 0,
      openChatsCount: 0,
      activeServicesCount: 0,
      articlesCount: 0,
      services: [],
    };
  }
});

export const getCachedAdminDashboard = cache(async (): Promise<AdminDashboardSummary> => {
  try {
    return await fetchAdminDashboardCached();
  } catch (error) {
    console.error("admin-data: gagal memuat dashboard", error);
    return {
      newLeadsCount: 0,
      inquiries30d: 0,
      autoCaptured24h: 0,
      waWebhookConfigured: isWaInboundWebhookConfigured(),
      activeServicesCount: 0,
      articlesCount: 0,
      draftArticlesCount: 0,
      articlesMissingMetaCount: 0,
      testimonialsCount: 0,
      dueLeadsCount: 0,
      coldLeadsCount: 0,
      unpaidSummary: { count: 0, totalRemaining: 0 },
      whatsappConfigured: false,
      revenue30d: 0,
      revenuePrev30d: 0,
      pipelineValue: 0,
      negotiatingValue: 0,
      scheduledValue: 0,
      negotiatingCount: 0,
      analysingCount: 0,
      scheduledCount: 0,
      avgTicketSize: 0,
      openChatsCount: 0,
      unreadChatsCount: 0,
      stageCounts: {
        INQUIRY: 0,
        NEW: 0,
        CONTACTED: 0,
        ANALYSING: 0,
        NEGOTIATING: 0,
        SCHEDULED: 0,
        DONE: 0,
        CANCELLED: 0,
      },
      stageValues: {
        INQUIRY: 0,
        NEW: 0,
        CONTACTED: 0,
        ANALYSING: 0,
        NEGOTIATING: 0,
        SCHEDULED: 0,
        DONE: 0,
        CANCELLED: 0,
      },
      funnel30d: {
        total: 0,
        inquiryCount: 0,
        newCount: 0,
        contactedCount: 0,
        analysingCount: 0,
        negotiatingCount: 0,
        scheduledCount: 0,
        doneCount: 0,
        cancelledCount: 0,
        closingRate: 0,
      },
      dailySeries90d: [],
      topServices: [],
      recentOpenChats: [],
      recentLeads: [],
    };
  }
});

export const getCachedAdminServices = cache(async () => {
  try {
    return await fetchAdminServicesCached();
  } catch (error) {
    console.error("admin-data: gagal memuat layanan", error);
    return [];
  }
});

export const getCachedAdminArticles = cache(async () => {
  try {
    return await fetchAdminArticlesCached();
  } catch (error) {
    console.error("admin-data: gagal memuat artikel", error);
    return [];
  }
});

export const getCachedAdminRoms = cache(async () => {
  try {
    return await fetchAdminRomsCached();
  } catch (error) {
    console.error("admin-data: gagal memuat rom", error);
    return [];
  }
});

export const getCachedAdminTestimonials = cache(async () => {
  try {
    return await fetchAdminTestimonialsCached();
  } catch (error) {
    console.error("admin-data: gagal memuat testimoni", error);
    return [];
  }
});

export const getCachedAdminLeads = cache(async (status?: string) => {
  try {
    const res = await getAdminLeadsPage({ status, perPage: 25, page: 1 });
    return res.items;
  } catch (error) {
    console.error("admin-data: gagal memuat leads", error);
    return [];
  }
});

const DEFAULT_ADMIN_SITE_SETTING = {
  id: "singleton",
  brandName: "TechFixSoftware",
  logoUrl: null,
  whatsappNumber: null,
  minPriceLabel: "mulai dari Rp50.000",
  popupEnabled: false,
  popupBadge: null,
  popupTitle: null,
  popupDescription: null,
  popupImageUrl: null,
  popupCtaLabel: null,
  popupCtaHref: null,
  popupFootnote: null,
  chatCallEnabled: true,
  chatCallDelaySec: 60,
  chatCallRepeatSec: 30,
  chatWaFallbackSec: 180,
  callMeBotUsername: null,
  ntfyTopic: null,
};

export const getCachedAdminSiteSetting = cache(async () => {
  try {
    const setting = await fetchAdminSiteSettingCached();
    if (!setting) {
      return DEFAULT_ADMIN_SITE_SETTING;
    }
    return setting;
  } catch (error) {
    console.error("admin-data: gagal memuat site setting", error);
    return DEFAULT_ADMIN_SITE_SETTING;
  }
});
