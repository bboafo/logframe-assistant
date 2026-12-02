'use client';

import { useActionState, useState } from 'react';
import { CheckCircle2, AlertCircle, Save } from 'lucide-react';
import { saveSiteSettings, type SaveState } from './actions';
import type { SiteSettings } from '@/lib/settings';

const inputClass =
  'w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500';

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
      <div>
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        <p className="text-sm text-slate-500">{description}</p>
      </div>
      {children}
    </section>
  );
}

function Field({ label, help, htmlFor, children }: { label: string; help?: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-slate-700">{label}</label>
      {children}
      {help && <p className="text-xs text-slate-500">{help}</p>}
    </div>
  );
}

export default function SettingsForm({ settings }: { settings: SiteSettings }) {
  const [state, formAction, isPending] = useActionState<SaveState, FormData>(saveSiteSettings, null);
  const [bannerOn, setBannerOn] = useState(settings.announcementEnabled);

  return (
    <form action={formAction} className="space-y-6">
      <Section title="Pricing & plans" description="What Pro costs and what free users can do.">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Field
            label="Pro price (US dollars per month)"
            htmlFor="pro_price"
            help="Changing this creates a new price in Stripe. Existing subscribers keep paying their old price."
          >
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">$</span>
              <input
                id="pro_price"
                name="pro_price"
                inputMode="decimal"
                defaultValue={(settings.proPriceCents / 100).toString()}
                className={`${inputClass} pl-7`}
                required
              />
            </div>
          </Field>
          <Field
            label="Free plan project limit"
            htmlFor="free_project_limit"
            help="How many logframes a free user can save before they must upgrade."
          >
            <input
              id="free_project_limit"
              name="free_project_limit"
              type="number"
              min={0}
              max={1000}
              defaultValue={settings.freeProjectLimit}
              className={inputClass}
              required
            />
          </Field>
        </div>
      </Section>

      <Section title="Homepage" description="The heading at the top of the logframe generator.">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Field label="Title" htmlFor="site_title">
            <input id="site_title" name="site_title" defaultValue={settings.siteTitle} className={inputClass} required maxLength={80} />
          </Field>
          <Field label="Subtitle" htmlFor="site_subtitle">
            <input id="site_subtitle" name="site_subtitle" defaultValue={settings.siteSubtitle} className={inputClass} maxLength={120} />
          </Field>
        </div>
      </Section>

      <Section title="Announcement banner" description="A message shown at the top of the homepage and dashboard, for example a discount or planned downtime.">
        <label className="flex items-center gap-3 cursor-pointer w-fit">
          <input
            type="checkbox"
            name="announcement_enabled"
            checked={bannerOn}
            onChange={(e) => setBannerOn(e.target.checked)}
            className="h-5 w-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span className="text-sm font-semibold text-slate-700">Show the banner</span>
        </label>
        <Field label="Banner text" htmlFor="announcement_text">
          <textarea
            id="announcement_text"
            name="announcement_text"
            rows={2}
            maxLength={300}
            defaultValue={settings.announcementText}
            placeholder="e.g. Pro is now only $10/month!"
            className={inputClass}
          />
        </Field>
      </Section>

      <Section title="Contact" description="Where messages from the Contact page are sent.">
        <Field label="Contact email" htmlFor="contact_email" help="Shown on the Contact page, and contact form messages are delivered here.">
          <input id="contact_email" name="contact_email" type="email" defaultValue={settings.contactEmail} className={inputClass} required />
        </Field>
      </Section>

      <div className="sticky bottom-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 text-white rounded-2xl p-4 shadow-lg">
        <div className="text-sm min-h-5" aria-live="polite">
          {state ? (
            <span className={`flex items-center gap-2 ${state.ok ? 'text-emerald-300' : 'text-red-300'}`}>
              {state.ok ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
              {state.message}
            </span>
          ) : (
            <span className="text-slate-400">Changes go live as soon as you save.</span>
          )}
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-600 px-6 py-2.5 rounded-lg font-bold transition-colors"
        >
          <Save size={18} />
          {isPending ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}
