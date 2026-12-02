import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';
import Link from 'next/link';
import { LayoutDashboard, PlusCircle, Settings, ShieldAlert } from 'lucide-react';
import { getSiteSettings, isAdminEmail } from '@/lib/settings';
import AnnouncementBanner from '../AnnouncementBanner';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 1. Initialize Supabase on the server
  const supabase = await createClient();
  
  // 2. Check for a logged-in user before rendering anything
  const { data: { user } } = await supabase.auth.getUser();

  // 3. If they are not logged in, instantly bounce them!
  if (!user) {
    redirect('/signup?message=Please create an account to access the Logframe Generator.');
  }

  const settings = await getSiteSettings();

  // 4. If they ARE logged in, render the layout with navigation
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AnnouncementBanner enabled={settings.announcementEnabled} text={settings.announcementText} />
      
      {/* ✨ TOP NAVIGATION BAR */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            
            {/* Logo / Brand Name */}
            <div className="flex items-center">
              <Link href="/dashboard" className="text-xl font-bold text-blue-600 tracking-tight">
                Northspark
              </Link>
            </div>
            
            {/* Navigation Links */}
            <div className="flex items-center space-x-2">
              <Link 
                href="/dashboard" 
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
              >
                <LayoutDashboard size={18} />
                <span className="hidden sm:inline">Dashboard</span>
              </Link>

              <Link 
                href="/dashboard/new" 
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
              >
                <PlusCircle size={18} />
                <span className="hidden sm:inline">New Logframe</span>
              </Link>
              
              <Link 
                href="/dashboard/settings" 
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
              >
                <Settings size={18} />
                <span className="hidden sm:inline">Settings</span>
              </Link>
              <Link 
  href="/contact" 
  className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
>
  <span className="hidden sm:inline">Contact</span>
</Link>
              {/* ✨ SECRET ADMIN BUTTON: Only renders if the user email matches your .env file */}
              {/* Convert the env string to an array and check for a match */}
  {isAdminEmail(user.email) && (
                <div className="pl-4 ml-2 border-l border-slate-200">
                  <Link 
                    href="/admin" 
                    className="flex items-center gap-2 px-3 py-2 text-sm font-bold text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors"
                  >
                    <ShieldAlert size={18} />
                    <span className="hidden sm:inline">Admin</span>
                  </Link>
                </div>
              )}
            </div>

          </div>
        </div>
      </nav>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 w-full">
        {children}
      </main>
      
    </div>
  );
}