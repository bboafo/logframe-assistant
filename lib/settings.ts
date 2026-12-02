import { prisma } from '@/lib/prisma';

export type SiteSettings = {
  proPriceCents: number;
  stripePriceId: string | null;
  freeProjectLimit: number;
  contactEmail: string;
  siteTitle: string;
  siteSubtitle: string;
  announcementEnabled: boolean;
  announcementText: string;
  updatedBy: string | null;
  updatedAt: Date | null;
};

// Used until an admin saves settings for the first time (or if the table is missing).
export const DEFAULT_SETTINGS: SiteSettings = {
  proPriceCents: 1000,
  stripePriceId: null,
  freeProjectLimit: 1,
  contactEmail: 'ajibike@northspark.org',
  siteTitle: 'Logframe Logic Assistant',
  siteSubtitle: 'Full Matrix Generator',
  announcementEnabled: false,
  announcementText: '',
  updatedBy: null,
  updatedAt: null,
};

export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const row = await prisma.siteSettings.findUnique({ where: { id: 'default' } });
    if (!row) return DEFAULT_SETTINGS;
    return {
      proPriceCents: row.pro_price_cents,
      stripePriceId: row.stripe_price_id,
      freeProjectLimit: row.free_project_limit,
      contactEmail: row.contact_email,
      siteTitle: row.site_title,
      siteSubtitle: row.site_subtitle,
      announcementEnabled: row.announcement_enabled,
      announcementText: row.announcement_text,
      updatedBy: row.updated_by,
      updatedAt: row.updated_at,
    };
  } catch (error) {
    // Never take the site down because settings couldn't be read.
    console.error('Could not load site settings, using defaults:', error);
    return DEFAULT_SETTINGS;
  }
}

/** The Stripe price checkout should use: the admin-set one, else the env var. */
export function activeStripePriceId(settings: SiteSettings): string | undefined {
  return settings.stripePriceId || process.env.STRIPE_PRO_PRICE_ID;
}

/** "$10" or "$9.50" */
export function formatPrice(cents: number): string {
  const dollars = cents / 100;
  return `$${Number.isInteger(dollars) ? dollars : dollars.toFixed(2)}`;
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const admins = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes(email.toLowerCase());
}
