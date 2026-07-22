import { createClient } from '@/utils/supabase/server';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Building2, CheckCircle, FileText, Target } from 'lucide-react';
import ExportMenu from './ExportMenu';
import ImportIndicatorsButton from './ImportIndicatorsButton';

export const dynamic = 'force-dynamic';

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  // Await the params to extract the ID safely
  const { id } = await params;

  // Verify User Session
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user || !user.email) {
    redirect('/login');
  }

  // Fetch User from DB
  const dbUser = await prisma.user.findUnique({
    where: { email: user.email },
  });

  if (!dbUser) redirect('/login');

  // Fetch the Specific Project (✨ Added indicators: true)
  const project = await prisma.project.findFirst({
    where: { 
      id: id, 
      user_id: dbUser.id 
    },
    include: {
      logframes: {
        orderBy: { generated_at: 'desc' },
        take: 1,
      },
      indicators: true, // ✨ Pulls the newly imported indicators from the DB
    }
  });

  // Handle 404
  if (!project || project.logframes.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center">
        <FileText className="w-16 h-16 text-slate-300 mb-4" />
        <h1 className="text-2xl font-bold text-slate-800">Project Not Found</h1>
        <p className="text-slate-500 mb-6">This project may have been deleted or you don't have access.</p>
        <Link href="/dashboard" className="text-blue-600 font-medium hover:underline">
          &larr; Return to Dashboard
        </Link>
      </div>
    );
  }

  const logframe = project.logframes[0];
  const matrix = logframe.matrix_json as any;

  const renderRow = (level: string, data: any) => (
    <tr className="border-b bg-white">
      <td className="p-4 align-top border-r bg-blue-50/30 text-blue-900 font-bold uppercase text-sm tracking-wider w-32">
        {level}
      </td>
      <td className="p-4 align-top border-r w-1/4 text-sm text-slate-700 whitespace-pre-wrap">{data?.description}</td>
      <td className="p-4 align-top border-r w-1/4 text-sm text-slate-700 whitespace-pre-wrap">{data?.indicators}</td>
      <td className="p-4 align-top border-r w-1/4 text-sm text-slate-700 whitespace-pre-wrap">{data?.verification}</td>
      <td className="p-4 align-top w-1/4 text-sm text-slate-700 whitespace-pre-wrap">{data?.assumptions}</td>
    </tr>
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Top Navigation */}
      <nav className="bg-white border-b border-slate-200 px-8 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="text-slate-400 hover:text-slate-800 transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="text-xl font-bold text-slate-800">Project Details</h1>
        </div>
        <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 border border-blue-200">
          <Building2 size={12} className="mr-2" />
          {project.donor_format}
        </span>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-8 py-8">
        
        {/* Project Header Info */}
        <div className="bg-white rounded-xl border border-slate-200 p-8 shadow-sm mb-8">
          
          <div className="flex justify-between items-start mb-4">
            <h2 className="text-3xl font-bold text-slate-900">{project.title}</h2>
            <div className="flex items-center gap-3">
              <ImportIndicatorsButton projectId={project.id} />
              <ExportMenu projectId={project.id} />
            </div>
          </div>

          <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm text-slate-500">
            <p><strong>Sector:</strong> {project.sector}</p>
            <p><strong>Root Cause:</strong> {project.root_cause}</p>
            <p><strong>Status:</strong> <span className="text-amber-600 font-medium uppercase">{project.status}</span></p>
            <p><strong>Created:</strong> {new Date(project.created_at).toLocaleDateString()}</p>
          </div>
        </div>

        {/* Matrix Display */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-slate-200 mb-8">
          <div className="bg-slate-900 p-4 text-white flex justify-between items-center">
            <h3 className="font-bold flex items-center gap-2">
              <CheckCircle size={18} className="text-green-400" /> 
              Saved Logical Framework (v{logframe.version})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-600 text-sm border-b border-slate-200">
                  <th className="p-4 font-bold border-r">LEVEL</th>
                  <th className="p-4 font-bold border-r">Project Summary / Description</th>
                  <th className="p-4 font-bold border-r">Indicators</th>
                  <th className="p-4 font-bold border-r">Means of Verification</th>
                  <th className="p-4 font-bold">Risks / Assumptions</th>
                </tr>
              </thead>
              <tbody>
                {renderRow('Goal', matrix?.goal)}
                {renderRow('Outcome', matrix?.outcome)}
                {renderRow('Outputs', matrix?.outputs)}
                {renderRow('Activities', matrix?.activities)}
              </tbody>
            </table>
          </div>
        </div>

        {/* ✨ NEW: Performance Indicators Display */}
        {project.indicators && project.indicators.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Target className="text-blue-600" size={24} />
              Imported Performance Indicators
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {project.indicators.map((indicator: any) => (
                <div key={indicator.id} className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-bold rounded uppercase">
                      {indicator.level}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 font-medium">
                    {indicator.description || indicator.name}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

      </main>
    </div>
  );
}