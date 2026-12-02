import { Redis } from "@upstash/redis";

const restUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
const restToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

/**
 * Klien Upstash Redis bersama untuk Vercel Serverless.
 * Bernilai `null` bila env belum diset agar fallback in-memory tetap berjalan aman.
 */
export const redis =
  restUrl && restToken
    ? new Redis({
        url: restUrl,
        token: restToken,
      })
    : null;
