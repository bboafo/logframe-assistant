"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2, UploadCloud, Type, Sparkles, FileText } from "lucide-react";

export default function NewProjectPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'manual' | 'upload'>('manual');
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");
  
  const [fileName, setFileName] = useState("");
  const [fileData, setFileData] = useState<{base64: string, mimeType: string} | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");
    setFileName(file.name);

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64Data = (reader.result as string).split(',')[1];
      setFileData({ base64: base64Data, mimeType: file.type });
    };
    
    reader.onerror = () => {
      setError("Failed to read the file. Please ensure it is a valid document.");
    }
    
    reader.readAsDataURL(file);
  };

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsGenerating(true);
    setError("");

    let payload;

    if (mode === 'manual') {
      const formData = new FormData(event.currentTarget);
      payload = {
        title: formData.get("title"),
        sector: formData.get("sector"),
        donorFormat: formData.get("donorFormat"),
        rootCause: formData.get("rootCause"),
        notes: "", 
        fileBase64: null,
        fileMimeType: null,
      };
    } else {
      if (!fileData) {
        setError("Please upload a valid concept note or PDF first.");
        setIsGenerating(false);
        return;
      }
      payload = {
        title: fileName.replace(/\.[^/.]+$/, "") || "Imported Project",
        sector: "Auto-detected from notes",
        donorFormat: "Standard Matrix",
        rootCause: "Auto-detected from notes",
        notes: "",
        fileBase64: fileData.base64,
        fileMimeType: fileData.mimeType,
      };
    }

    try {
      // 1. Generate AI Matrix via secure backend API
      const aiResponse = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const aiData = await aiResponse.json();
      
      if (!aiResponse.ok) {
        throw new Error(aiData.error || "Failed to generate logframe from AI.");
      }

      // 2. Save to Database (Stripping out the file data so we don't crash Prisma)
      const dbPayload = {
        title: payload.title,
        sector: payload.sector,
        donorFormat: payload.donorFormat,
        rootCause: payload.rootCause,
        notes: payload.notes,
        matrixJson: aiData.matrixJson
      };

      // ✨ FIX: Updated the endpoint to match the actual route used by the homepage!
      const dbResponse = await fetch('/api/projects/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dbPayload)
      });

      // ✨ NEW: The X-Ray Error Catcher
      // This will read the exact text returned by the server so we aren't guessing in the dark!
      const rawText = await dbResponse.text();
      let dbData;
      
      try {
        dbData = JSON.parse(rawText);
      } catch (parseError) {
        console.error("Database Server Crash Response:", rawText);
        throw new Error(`DB Error (${dbResponse.status}): ${rawText.substring(0, 100)}...`);
      }

      if (!dbResponse.ok) {
        throw new Error(dbData.error || "Failed to save project to the database.");
      }

      // 3. Redirect to Project Page
      router.push(`/dashboard/project/${dbData.projectId}`);
      
    } catch (err: any) {
      console.error("Project Creation Error:", err);
      setError(err.message || "An unexpected error occurred. Please try again.");
    } finally {
      setIsGenerating(false); 
    } 
  }

  return (
    <div className="max-w-4xl mx-auto p-8 pb-20">
      <Link href="/dashboard" className="text-slate-500 hover:text-slate-800 flex items-center gap-2 mb-8 text-sm font-medium transition-colors w-fit">
        <ArrowLeft size={16} /> Back to Dashboard
      </Link>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
        
        <div className="mb-8 border-b border-slate-100 pb-6">
          <h1 className="text-2xl font-bold text-slate-900 mb-1">Provide Project Context</h1>
          <p className="text-slate-500 text-sm">Choose how you want to provide information for your logical framework.</p>
        </div>

        <div className="bg-slate-100 p-1 rounded-lg inline-flex mb-8">
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`flex items-center gap-2 px-6 py-2 rounded-md text-sm font-medium transition-all ${
              mode === 'manual' 
                ? 'bg-white shadow-sm text-slate-900' 
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Type size={16} /> Manual Entry
          </button>
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`flex items-center gap-2 px-6 py-2 rounded-md text-sm font-medium transition-all ${
              mode === 'upload' 
                ? 'bg-white shadow-sm text-blue-600' 
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <UploadCloud size={16} /> Upload Note
          </button>
        </div>
        
        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6 border border-red-200 text-sm font-medium flex items-center gap-2">
            <span className="block w-2 h-2 bg-red-600 rounded-full"></span>
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="flex flex-col gap-6">
          
          {mode === 'manual' && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 flex flex-col gap-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Project Title</label>
                <input 
                  name="title" 
                  placeholder="e.g., Galamsey Water Treatment Initiative" 
                  required={mode === 'manual'}
                  className="w-full border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all" 
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Sector</label>
                  <input 
                    name="sector" 
                    placeholder="e.g., Environmental Economics, Water Management" 
                    required={mode === 'manual'}
                    className="w-full border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all" 
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Target Donor / Format</label>
                  <input 
                    name="donorFormat" 
                    placeholder="e.g., USAID, JICA, World Bank" 
                    required={mode === 'manual'}
                    className="w-full border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all" 
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Root Cause Addressed</label>
                <textarea 
                  name="rootCause" 
                  placeholder="Describe the main problem you are trying to solve (e.g., heavy metal pollution in local rivers)..." 
                  required={mode === 'manual'}
                  rows={4}
                  className="w-full border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none" 
                />
              </div>
            </div>
          )}

          {mode === 'upload' && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <label className="relative border-2 border-dashed border-slate-300 rounded-xl p-16 flex flex-col items-center justify-center text-center bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer group">
                <input 
                  type="file" 
                  className="absolute inset-0 opacity-0 cursor-pointer" 
                  accept=".pdf,.txt,.md,.csv" 
                  onChange={handleFileUpload} 
                />
                
                {fileName ? (
                  <FileText className="h-12 w-12 text-blue-500 mb-4 group-hover:scale-110 transition-transform" />
                ) : (
                  <UploadCloud className="h-12 w-12 text-slate-400 mb-4 group-hover:scale-110 transition-transform" />
                )}
                
                <h3 className="text-lg font-bold text-slate-700 mb-1">
                  {fileName ? 'Document Ready' : 'Upload Concept Note'}
                </h3>
                
                <p className="text-sm text-slate-500 mb-6 max-w-sm">
                  {fileName 
                    ? `Selected: ${fileName} (Click to change)` 
                    : "Upload a PDF or text document containing your raw project ideas or research notes."}
                </p>
                
                <div className="bg-white border border-slate-200 px-6 py-2 rounded-md text-sm font-medium text-slate-700 shadow-sm flex items-center gap-2 group-hover:border-blue-300 group-hover:text-blue-700 transition-colors">
                  Browse Files
                </div>
              </label>
            </div>
          )}
          
          <button 
            type="submit" 
            disabled={isGenerating}
            className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold p-4 rounded-lg mt-6 transition-all disabled:opacity-70 disabled:cursor-not-allowed text-lg shadow-sm w-full"
          >
            {isGenerating ? (
              <>
                <Loader2 className="animate-spin" size={20} />
                Analyzing and Generating...
              </>
            ) : (
              <>
                <Sparkles size={20} />
                Generate 4x4 Matrix
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}