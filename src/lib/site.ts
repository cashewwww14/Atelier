/** Set by Vercel at build time to the address the production site answers on. */
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const SITE_URL = host ? `https://${host}` : "http://localhost:3210";

/** The address as it would be printed, or nothing where there is not a real one. */
export const SITE_HOST = host ?? null;
