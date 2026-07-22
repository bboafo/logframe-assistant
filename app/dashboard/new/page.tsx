"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2, UploadCloud, Type, Sparkles } from "lucide-react";

export default function NewProjectPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'manual' | 'upload'>('manual');
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");
  
  // State for the file upload mode
  const [fileContent, setFileContent] = useState("");
  const [fileName, setFileName] = useState("");

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result;
      if (typeof text === 'string') {
        setFileContent(text);
      }
    };
    reader.readAsText(file);
  };

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsGenerating(true);
    setError("");

    let data;

    // Determine the payload based on the active tab
    if (mode === 'manual') {
      const formData = new FormData(event.currentTarget);
      data = {
        title: formData.get("title"),
        sector: formData.get("sector"),
        donorFormat: formData.get("donorFormat"),
        rootCause: formData.get("rootCause"),
        notes: "", 
      };
    } else {
      if (!fileContent) {
        setError("Please upload a concept note first.");
        setIsGenerating(false);
        return;
      }
      // If uploading, we use the filename as a temporary title and send the text as notes
      data = {
        title: fileName.replace(/\.[^/.]+$/, "") || "Imported Project", // Removes file extension
        sector: "Auto-detected from notes",
        donorFormat: "Standard Matrix",
        rootCause: "Auto-detected from notes",
        notes: fileContent,
      };
    }

    try {
      // 1. Generate AI Matrix
      const aiResponse = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      
      const aiData = await aiResponse.json();
      
      if (!aiResponse.ok) {
        throw new Error(aiData.error || "Failed to generate logframe");
      }

      // 2. Save to Database
      const dbResponse = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          matrixJson: aiData.matrixJson
        })
      });

      const dbData = await dbResponse.json();

      if (!dbResponse.ok) {
        throw new Error(dbData.error || "Failed to save project");
      }

      // 3. Redirect to Project Page
      router.push(`/dashboard/project/${dbData.projectId}`);
      
    } catch (err: any) {
      console.error("Error creating project:", err);
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-8 pb-20">
      <Link href="/dashboard" className="text-slate-500 hover:text-slate-800 flex items-center gap-2 mb-8 text-sm font-medium transition-colors">
        <ArrowLeft size={16} /> Back to Dashboard
      </Link>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
        
        {/* Header section matching your screenshot theme */}
        <div className="mb-8 border-b border-slate-100 pb-6">
          <h1 className="text-2xl font-bold text-slate-900 mb-1">Provide Project Context</h1>
          <p className="text-slate-500 text-sm">Choose how you want to provide information for your logical framework.</p>
        </div>

        {/* The Toggle / Segmented Control */}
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
          <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6 border border-red-200 text-sm font-medium">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="flex flex-col gap-6">
          
          {/* TAB 1: MANUAL ENTRY */}
          {mode === 'manual' && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 flex flex-col gap-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Project Title</label>
                <input 
                  name="title" 
                  placeholder="e.g., Clean Water Initiative" 
                  required={mode === 'manual'}
                  className="w-full border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all" 
                />
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Sector</label>
                  <input 
                    name="sector" 
                    placeholder="e.g., Environment, Education" 
                    required={mode === 'manual'}
                    className="w-full border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all" 
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Target Donor / Format</label>
                  <input 
                    name="donorFormat" 
                    placeholder="e.g., USAID, EU, World Bank" 
                    required={mode === 'manual'}
                    className="w-full border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all" 
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Root Cause Addressed</label>
                <textarea 
                  name="rootCause" 
                  placeholder="Describe the main problem you are trying to solve..." 
                  required={mode === 'manual'}
                  rows={4}
                  className="w-full border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none" 
                />
              </div>
            </div>
          )}

          {/* TAB 2: UPLOAD NOTE (Matching your screenshot) */}
          {mode === 'upload' && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="border-2 border-dashed border-slate-300 rounded-xl p-16 flex flex-col items-center justify-center text-center bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer relative">
                <input 
                  type="file" 
                  className="absolute inset-0 opacity-0 cursor-pointer" 
                  accept=".txt,.md,.csv" 
                  onChange={handleFileUpload} 
                />
                
                <UploadCloud className="h-12 w-12 text-slate-400 mb-4" />
                <h3 className="text-lg font-bold text-slate-700 mb-1">Upload Concept Note</h3>
                <p className="text-sm text-slate-500 mb-6 max-w-sm">
                  {fileName 
                    ? `Selected: ${fileName} (Click to change)` 
                    : "Upload a text document containing your raw project ideas, research, or notes."}
                </p>
                
                <div className="bg-white border border-slate-200 px-6 py-2 rounded-md text-sm font-medium text-slate-700 shadow-sm flex items-center gap-2">
                  Browse Files
                </div>
              </div>
            </div>
          )}
          
          {/* Unified Submit Button */}
          <button 
            type="submit" 
            disabled={isGenerating}
            className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold p-4 rounded-lg mt-6 transition-colors disabled:opacity-70 disabled:cursor-not-allowed text-lg shadow-sm"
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