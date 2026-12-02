import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import Link from "next/link";
import { Users, FileText, Activity, BarChart3, Sparkles, ArrowLeft, SlidersHorizontal } from "lucide-react";
import { prisma } from "@/lib/prisma"; 

export const dynamic = 'force-dynamic';

export default async function SuperAdminDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Split the string into an array of allowed emails
  const allowedAdmins = process.env.ADMIN_EMAILS?.split(',') || [];
  
  if (!user || !user.email || !allowedAdmins.includes(user.email)) {
    redirect("/dashboard");
  }

  // 1. Fetch Top-Level Metrics
  const totalProjects = await prisma.project.count(); 
  const totalUsers = await prisma.user.count();

  // 2. Fetch Detailed Data (The 10 most recent users and projects)
  const recentUsers = await prisma.user.findMany({
    orderBy: { created_at: 'desc' },
    take: 10,
  });

  const recentProjects = await prisma.project.findMany({
    orderBy: { created_at: 'desc' },
    include: {
      user: { select: { email: true } } // Pulls the email of the person who created it
    },
    take: 10,
  });

  return (
    <div className="min-h-screen bg-slate-50 p-8 pb-20">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* ✨ FEATURE 3: Back to Dashboard Button */}
        <Link href="/dashboard" className="text-slate-500 hover:text-slate-800 flex items-center gap-2 text-sm font-medium transition-colors w-fit">
          <ArrowLeft size={16} /> Back to Dashboard
        </Link>

        {/* Header */}
        <div className="flex items-center justify-between bg-slate-900 rounded-2xl p-8 text-white shadow-lg">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <Sparkles className="text-blue-400" /> Northspark Command Center
            </h1>
            <p className="text-slate-400 mt-2">Welcome back, Admin. Here is your live platform data.</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/admin/settings"
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-lg text-sm font-bold transition-colors"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Site settings
            </Link>
            <div className="flex items-center gap-2 bg-slate-800 px-4 py-2 rounded-lg border border-slate-700 text-sm font-medium">
              <Activity className="w-4 h-4 text-emerald-400" />
              System Online
            </div>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-slate-500 font-medium">Total Logframes</h3>
              <div className="p-2 bg-blue-50 rounded-lg text-blue-600"><FileText size={20} /></div>
            </div>
            <p className="text-4xl font-bold text-slate-900">{totalProjects}</p>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-slate-500 font-medium">Registered Users</h3>
              <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600"><Users size={20} /></div>
            </div>
            <p className="text-4xl font-bold text-slate-900">{totalUsers}</p>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-slate-500 font-medium">Platform Health</h3>
              <div className="p-2 bg-purple-50 rounded-lg text-purple-600"><BarChart3 size={20} /></div>
            </div>
            <p className="text-4xl font-bold text-slate-900">100%</p>
          </div>
        </div>

        {/* ✨ FEATURE 4: Detailed User & Project Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* USERS TABLE */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50">
              <h2 className="text-lg font-bold text-slate-900">Recent Users</h2>
              <p className="text-sm text-slate-500">Latest accounts created.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-500">
                    <th className="p-4 font-medium">Email</th>
                    <th className="p-4 font-medium">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="p-4 font-medium text-slate-900 truncate max-w-[200px]">{u.email}</td>
                      <td className="p-4 text-slate-500">{new Date(u.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                  {recentUsers.length === 0 && (
                    <tr><td colSpan={2} className="p-8 text-center text-slate-500">No users yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* PROJECTS TABLE */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50">
              <h2 className="text-lg font-bold text-slate-900">Recent Logframes</h2>
              <p className="text-sm text-slate-500">Latest projects generated.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-500">
                    <th className="p-4 font-medium">Title</th>
                    <th className="p-4 font-medium">Creator</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentProjects.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="p-4 font-medium text-slate-900 truncate max-w-[200px]">{p.title}</td>
                      <td className="p-4 text-slate-500 truncate max-w-[150px]">{p.user?.email || "Unknown"}</td>
                    </tr>
                  ))}
                  {recentProjects.length === 0 && (
                    <tr><td colSpan={2} className="p-8 text-center text-slate-500">No projects yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}