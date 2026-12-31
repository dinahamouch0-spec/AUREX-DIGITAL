/**
 * Set at build time. Both values are designed to be public: the database rules in
 * supabase/setup.sql protect the records, not these. Without them the app is local-only.
 */
export const CLOUD_URL: string = import.meta.env.VITE_SUPABASE_URL ?? '';
export const CLOUD_KEY: string = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '';
export const isCloud = !!CLOUD_URL;
