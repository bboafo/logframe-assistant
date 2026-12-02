'use server';

import { revalidatePath } from 'next/cache';
import Stripe from 'stripe';
import { prisma } from '@/lib/prisma';
import { createClient } from '@/utils/supabase/server';
import { activeStripePriceId, getSiteSettings, isAdminEmail } from '@/lib/settings';

export type SaveState = { ok: boolean; message: string } | null;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function saveSiteSettings(_prev: SaveState, formData: FormData): Promise<SaveState> {
  // 1. Only admins may change settings.
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) {
    return { ok: false, message: 'You do not have permission to change settings.' };
  }

  // 2. Read and check the form.
  const priceText = String(formData.get('pro_price') ?? '').replace(/[$,\s]/g, '');
  const price = Number(priceText);
  const limit = Number(formData.get('free_project_limit'));
  const contactEmail = String(formData.get('contact_email') ?? '').trim();
  const siteTitle = String(formData.get('site_title') ?? '').trim();
  const siteSubtitle = String(formData.get('site_subtitle') ?? '').trim();
  const announcementEnabled = formData.get('announcement_enabled') === 'on';
  const announcementText = String(formData.get('announcement_text') ?? '').trim();

  if (!priceText || !Number.isFinite(price) || price < 1 || price > 10000) {
    return { ok: false, message: 'Pro price must be a number between 1 and 10,000 (for example 10 or 9.99).' };
  }
  if (!Number.isInteger(limit) || limit < 0 || limit > 1000) {
    return { ok: false, message: 'Free plan project limit must be a whole number between 0 and 1000.' };
  }
  if (!EMAIL_RE.test(contactEmail)) {
    return { ok: false, message: 'Contact email does not look like a valid email address.' };
  }
  if (!siteTitle) {
    return { ok: false, message: 'Site title cannot be empty.' };
  }
  if (announcementEnabled && !announcementText) {
    return { ok: false, message: 'Write the announcement text, or switch the announcement off.' };
  }

  const priceCents = Math.round(price * 100);
  const current = await getSiteSettings();
  let stripePriceId = current.stripePriceId;

  // 3. If the price changed, create a matching monthly price in Stripe.
  //    Stripe prices can't be edited, so a new one is created on the same product.
  if (priceCents !== current.proPriceCents) {
    const currentPriceId = activeStripePriceId(current);
    if (!process.env.STRIPE_SECRET_KEY || !currentPriceId) {
      return { ok: false, message: 'Stripe is not set up on this site, so the price could not be changed.' };
    }
    try {
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2026-06-24.dahlia' });
      const existing = await stripe.prices.retrieve(currentPriceId);
      const productId = typeof existing.product === 'string' ? existing.product : existing.product.id;
      const created = await stripe.prices.create({
        product: productId,
        currency: 'usd',
        unit_amount: priceCents,
        recurring: { interval: 'month' },
        nickname: `Pro ${priceCents / 100} USD/month (set from admin)`,
      });
      stripePriceId = created.id;
    } catch (error: unknown) {
      console.error('Stripe price update failed:', error);
      const reason = error instanceof Error ? error.message : 'unknown error';
      return { ok: false, message: `Stripe would not accept the new price: ${reason}` };
    }
  }

  // 4. Save.
  const data = {
    pro_price_cents: priceCents,
    stripe_price_id: stripePriceId,
    free_project_limit: limit,
    contact_email: contactEmail,
    site_title: siteTitle,
    site_subtitle: siteSubtitle,
    announcement_enabled: announcementEnabled,
    announcement_text: announcementText,
    updated_by: user.email ?? null,
  };
  try {
    await prisma.siteSettings.upsert({
      where: { id: 'default' },
      update: data,
      create: { id: 'default', ...data },
    });
  } catch (error) {
    console.error('Saving site settings failed:', error);
    return { ok: false, message: 'Could not save to the database. The settings table may not have been created yet.' };
  }

  revalidatePath('/', 'layout');
  return { ok: true, message: 'Settings saved. The changes are live now.' };
}
