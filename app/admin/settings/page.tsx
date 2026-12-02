import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, SlidersHorizontal } from 'lucide-react';
import { createClient } from '@/utils/supabase/server';
import { getSiteSettings, isAdminEmail } from '@/lib/settings';
import SettingsForm from './SettingsForm';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) {
    redirect('/dashboard');
  }

  const settings = await getSiteSettings();

  return (
    <div className="min-h-screen bg-slate-50 p-8 pb-20">
      <div className="max-w-4xl mx-auto space-y-6">
        <Link href="/admin" className="text-slate-500 hover:text-slate-800 flex items-center gap-2 text-sm font-medium transition-colors w-fit">
          <ArrowLeft size={16} /> Back to Admin
        </Link>

        <div>
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
            <SlidersHorizontal className="text-blue-600" /> Site settings
          </h1>
          <p className="text-slate-500 mt-2">
            Edit prices, limits and text on the site. No code needed.
            {settings.updatedAt && (
              <> Last saved {settings.updatedAt.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
                {settings.updatedBy ? ` by ${settings.updatedBy}` : ''}.</>
            )}
          </p>
        </div>

        <SettingsForm settings={settings} />
      </div>
    </div>
  );
}
