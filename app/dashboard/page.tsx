import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { FileText, PlusCircle, LogOut, ArrowRight } from 'lucide-react';
import UpgradeButton from './UpgradeButton';
import { formatPrice, getSiteSettings } from '@/lib/settings';

export default async function DashboardPage() {
  // 1. Verify the user's session via Supabase
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  
  // If they aren't logged in, kick them back to the login page
  if (error || !user || !user.email) {
    redirect('/login');
  }

  // 2. Fetch their full profile from your Prisma database to check their plan
  const dbUser = await prisma.user.findUnique({
    where: { email: user?.email ?? '' }
  });

  // 3. Create a simple boolean we can use in our HTML
  const isPro = dbUser?.plan === 'pro';
  let projects: any[] = [];
  if (dbUser) {
    projects = await prisma.project.findMany({
      where: { user_id: dbUser.id },
      orderBy: { created_at: 'desc' },
      include: {
        logframes: true, // Pulls in the associated matrices
      },
    });
  }
  const settings = await getSiteSettings();
  const priceLabel = formatPrice(settings.proPriceCents);
  const freeLimit = settings.freeProjectLimit;
  const hasReachedLimit = !isPro && projects.length >= freeLimit;
  const handleUpgrade = async () => {
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
      });
      const data = await response.json();

      if (data.url) {
        // Redirect the user to the Stripe Checkout page
        window.location.href = data.url; 
      } else {
        console.error("Checkout error:", data.error);
        alert("Could not start checkout. Check console for details.");
      }
    } catch (error) {
      console.error("Network error:", error);
    }
  };
  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navigation */}
      <nav className="bg-white border-b border-slate-200 px-8 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-slate-800">Logframe Assistant</h1>
        {/* Conditional Pro Badge / Upgrade Button */}
        {isPro ? (
          <div className="bg-purple-100 text-purple-800 text-sm font-bold px-4 py-2 rounded-lg border border-purple-200 flex items-center gap-2 shadow-sm">
            ✨ Pro Member
          </div>
        ) : (
          <UpgradeButton priceLabel={priceLabel} />
        )}
        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-500">{user.email}</span>
          <form action="/auth/signout" method="post">
            <button className="text-sm text-slate-500 hover:text-slate-800 flex items-center gap-2 transition-colors">
              <LogOut size={16} />
              Sign Out
            </button>
          </form>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-8 py-12">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-3xl font-bold text-slate-900">Your Projects</h2>
          
          {/* 2. ✨ NEW CONDITIONAL UI */}
          {hasReachedLimit ? (
            <div className="flex items-center gap-4 bg-red-50 border border-red-200 px-4 py-2 rounded-lg">
              <span className="text-sm text-red-600 font-medium">
                Free limit reached ({projects.length}/{freeLimit})
              </span>
              {/* We can reuse your exact upgrade button component right here! */}
              <UpgradeButton priceLabel={priceLabel} />
            </div>
          ) : (
            <Link 
              href="/dashboard/new" /* 👈 FIXED HREF */
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium transition-colors"
            >
              <PlusCircle size={18} />
              New Logframe
            </Link>
          )}
        </div>

        {/* Project Grid */}
        {projects.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed border-slate-300 p-12 text-center">
            <FileText className="mx-auto h-12 w-12 text-slate-400 mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">No projects yet</h3>
            <p className="text-slate-500 mb-6">Create your first Logframe matrix to see it here.</p>
            <Link href="/dashboard/new" className="text-blue-600 hover:text-blue-700 font-medium"> {/* 👈 FIXED HREF */}
              Get started &rarr;
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <div key={project.id} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-4">
                    <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                      {project.donor_format.toUpperCase()}
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(project.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-800 mb-2 leading-tight line-clamp-2">
                    {project.title}
                  </h3>
                  <p className="text-sm text-slate-500 mb-6 line-clamp-2">
                    Sector: {project.sector}
                  </p>
                </div>
                
                <Link 
                  href={`/dashboard/project/${project.id}`}
                  className="flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 mt-4 pt-4 border-t border-slate-100"
                >
                  View Matrix <ArrowRight size={16} />
                </Link>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}