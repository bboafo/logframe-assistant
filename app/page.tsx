"use client";

import { createClient } from '@/utils/supabase/client';
import Link from 'next/link';
import React, { useState, useRef, useEffect } from 'react';
import { CheckCircle, Loader2, ArrowDown, FileSpreadsheet, FileText, Sparkles, UploadCloud, Type, Building2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Define the shape of our matrix data
type LogframeRow = {
  description: string;
  indicators: string;
  verification: string;
  assumptions: string;
};

type LogframeMatrix = {
  goal: LogframeRow;
  outcome: LogframeRow;
  outputs: LogframeRow;
  activities: LogframeRow;
};

const emptyRow: LogframeRow = { description: '', indicators: '', verification: '', assumptions: '' };

export default function LogframeAssistant() {
  // --- AUTH STATE ---
  const [user, setUser] = useState<any>(null);
  const supabase = createClient();

  useEffect(() => {
    const getUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user || null);
    };
    getUser();
  }, [supabase]);

  // --- STATE MANAGEMENT ---
  const [inputMethod, setInputMethod] = useState<'manual' | 'upload'>('manual');
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [problem, setProblem] = useState('');
  const [rootCause, setRootCause] = useState('');
  const [targetGroup, setTargetGroup] = useState('');
  const [donor, setDonor] = useState('General NGO');
  
  // The new 16-cell matrix state
  const [matrix, setMatrix] = useState<LogframeMatrix>({
    goal: { ...emptyRow },
    outcome: { ...emptyRow },
    outputs: { ...emptyRow },
    activities: { ...emptyRow }
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [isDesignComplete, setIsDesignComplete] = useState(false);

  // --- HELPER: CONVERT FILE FOR GEMINI ---
  const fileToGenerativePart = async (file: File) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64Data = (reader.result as string).split(',')[1];
        resolve({
          inlineData: { data: base64Data, mimeType: file.type }
        });
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  // --- MATRIX UPDATE HANDLER ---
  const handleMatrixChange = (level: keyof LogframeMatrix, field: keyof LogframeRow, value: string) => {
    setMatrix(prev => ({
      ...prev,
      [level]: {
        ...prev[level],
        [field]: value
      }
    }));
  };

  // --- REAL AI GENERATION LOGIC ---
  const handleGenerateLogframe = async () => {
    if (inputMethod === 'manual' && (!problem || !rootCause || !targetGroup)) {
      alert("Please define the Problem, Root Cause, and Target Group first.");
      return;
    }
    if (inputMethod === 'upload' && !file) {
      alert("Please upload a Concept Note first.");
      return;
    }
    
    setIsGenerating(true);
    setIsDesignComplete(false);

    try {
      const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
      if (!apiKey) throw new Error("API key is missing!");
      
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

      const baseInstructions = `
        Act as an expert Grant Writer and M&E Specialist for ${donor}.
        Build a complete 4x4 Logical Framework Matrix.
        Ensure you strictly use ${donor} terminology. The tone must be formal, measurable, and objective.
        For every level (Goal, Outcome, Outputs, Activities), you MUST provide the Description, Indicators, Means of Verification, and Risks/Assumptions.
      `;

      const jsonFormat = `
        Respond ONLY with a JSON object exactly like this, with no markdown:
        {
          "problem": "Extracted or provided problem",
          "rootCause": "Extracted or provided root cause",
          "targetGroup": "Extracted or provided target group",
          "goal": { "description": "...", "indicators": "...", "verification": "...", "assumptions": "..." },
          "outcome": { "description": "...", "indicators": "...", "verification": "...", "assumptions": "..." },
          "outputs": { "description": "...", "indicators": "...", "verification": "...", "assumptions": "..." },
          "activities": { "description": "...", "indicators": "...", "verification": "...", "assumptions": "..." }
        }
      `;

      let promptText = "";
      let promptArgs: any[] = [];

      if (inputMethod === 'manual') {
        promptText = `
          ${baseInstructions}
          Context: Problem: ${problem} | Root Cause: ${rootCause} | Target Group: ${targetGroup}
          ${jsonFormat}
        `;
        promptArgs = [promptText];
      } else if (inputMethod === 'upload' && file) {
        const filePart = await fileToGenerativePart(file);
        promptText = `
          ${baseInstructions}
          Read the attached document. Identify the core problem, primary root cause, and target group, then build the matrix.
          ${jsonFormat}
        `;
        promptArgs = [filePart, promptText];
      }

      const result = await model.generateContent(promptArgs);
      const rawText = result.response.text();
      
      const cleanText = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
      const aiData = JSON.parse(cleanText);

      if (inputMethod === 'upload') {
        setProblem(aiData.problem || problem);
        setRootCause(aiData.rootCause || rootCause);
        setTargetGroup(aiData.targetGroup || targetGroup);
      }
      
      const newMatrix = {
        goal: aiData.goal || emptyRow,
        outcome: aiData.outcome || emptyRow,
        outputs: aiData.outputs || emptyRow,
        activities: aiData.activities || emptyRow
      };

      setMatrix(newMatrix);
      setIsDesignComplete(true);
      
      // Note: Auto-save was removed from here. The user must click the "Save" button to save it.

    } catch (error: any) {
      console.error("AI Error:", error);
      if (error.message && error.message.includes("429")) {
        alert("Whoops! We've hit the AI speed limit. Please wait about 60 seconds and try again.");
      } else if (error.message && error.message.includes("503")) {
        alert("Google's AI servers are currently busy. Please wait a minute and try again.");
      } else {
        alert("There was an error generating the matrix. Check your API key or file format.");
      }
    } finally {
      setIsGenerating(false);
    }
  };

  // --- SAVE TO DATABASE FUNCTION ---
  const saveToDashboard = async () => {
    if (!user) {
      alert("Great matrix! Please log in or create a free account to save it to your dashboard.");
      return;
    }

    try {
      const response = await fetch('/api/projects/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `Project for ${targetGroup || 'Unknown'}`,
          sector: "General M&E",
          donorFormat: donor,
          rootCause: rootCause || "Not specified",
          matrixJson: matrix,
        }),
      });

      const data = await response.json();

      if (data.success) {
        alert("✅ Successfully saved to your Dashboard!");
      } else {
        console.error("Save failed:", data.error);
        alert("Error saving: " + data.error);
      }
    } catch (error) {
      console.error("Network error:", error);
      alert("Network error: Could not connect to the database.");
    }
  };

  // --- EXPORT FUNCTIONS ---
  const exportToExcel = () => {
    const data = [
      ["Level", "Project Summary / Description", "Indicators", "Means of Verification", "Risks / Assumptions"],
      ["GOAL", matrix.goal.description, matrix.goal.indicators, matrix.goal.verification, matrix.goal.assumptions],
      ["OUTCOME", matrix.outcome.description, matrix.outcome.indicators, matrix.outcome.verification, matrix.outcome.assumptions],
      ["OUTPUTS", matrix.outputs.description, matrix.outputs.indicators, matrix.outputs.verification, matrix.outputs.assumptions],
      ["ACTIVITIES", matrix.activities.description, matrix.activities.indicators, matrix.activities.verification, matrix.activities.assumptions]
    ];
    
    const ws = XLSX.utils.aoa_to_sheet(data);
    ws['!cols'] = [{ wch: 15 }, { wch: 45 }, { wch: 45 }, { wch: 45 }, { wch: 45 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Logframe_Matrix");
    XLSX.writeFile(wb, `${donor}_Logframe.xlsx`);
  };

  const exportToPDF = () => {
    try {
      const doc = new jsPDF('landscape'); 
      doc.setFontSize(18);
      doc.text(`${donor} Logframe Matrix`, 14, 22);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

      const tableData = [
        ["GOAL", matrix.goal.description, matrix.goal.indicators, matrix.goal.verification, matrix.goal.assumptions],
        ["OUTCOME", matrix.outcome.description, matrix.outcome.indicators, matrix.outcome.verification, matrix.outcome.assumptions],
        ["OUTPUTS", matrix.outputs.description, matrix.outputs.indicators, matrix.outputs.verification, matrix.outputs.assumptions],
        ["ACTIVITIES", matrix.activities.description, matrix.activities.indicators, matrix.activities.verification, matrix.activities.assumptions]
      ];

      autoTable(doc, {
        startY: 35,
        head: [['LEVEL', 'DESCRIPTION', 'INDICATORS', 'MEANS OF VERIFICATION', 'ASSUMPTIONS']],
        body: tableData,
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: { fillColor: [41, 128, 185], textColor: 255, fontStyle: 'bold' },
        columnStyles: {
          0: { cellWidth: 25, fontStyle: 'bold' },
          1: { cellWidth: 'auto' },
          2: { cellWidth: 'auto' },
          3: { cellWidth: 'auto' },
          4: { cellWidth: 'auto' }
        }
      });

      doc.save(`${donor || 'Project'}_Logframe_Matrix.pdf`);
    } catch (error) {
      console.error('PDF Export Error:', error);
      alert('Failed to generate PDF.');
    }
};

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.type === 'application/pdf' || selectedFile.type === 'text/plain') {
        setFile(selectedFile);
      } else {
        alert("Please upload a PDF or TXT file.");
      }
    }
  };

  // --- UI COMPONENTS ---
  const renderTableRow = (level: keyof LogframeMatrix, label: string) => (
    <tr className="border-b hover:bg-slate-50 transition-colors">
      <td className="p-4 align-top border-r bg-blue-50/30 text-blue-900 font-bold uppercase text-sm tracking-wider w-32">
        {label}
      </td>
      <td className="p-2 align-top border-r w-1/4">
        <textarea 
          className="w-full h-full min-h-[120px] p-2 resize-y text-sm text-gray-700 bg-transparent outline-none focus:bg-white focus:ring-1 focus:ring-blue-400 rounded"
          value={matrix[level].description}
          onChange={(e) => handleMatrixChange(level, 'description', e.target.value)}
        />
      </td>
      <td className="p-2 align-top border-r w-1/4">
        <textarea 
          className="w-full h-full min-h-[120px] p-2 resize-y text-sm text-gray-700 bg-transparent outline-none focus:bg-white focus:ring-1 focus:ring-blue-400 rounded"
          value={matrix[level].indicators}
          onChange={(e) => handleMatrixChange(level, 'indicators', e.target.value)}
        />
      </td>
      <td className="p-2 align-top border-r w-1/4">
        <textarea 
          className="w-full h-full min-h-[120px] p-2 resize-y text-sm text-gray-700 bg-transparent outline-none focus:bg-white focus:ring-1 focus:ring-blue-400 rounded"
          value={matrix[level].verification}
          onChange={(e) => handleMatrixChange(level, 'verification', e.target.value)}
        />
      </td>
      <td className="p-2 align-top w-1/4">
        <textarea 
          className="w-full h-full min-h-[120px] p-2 resize-y text-sm text-gray-700 bg-transparent outline-none focus:bg-white focus:ring-1 focus:ring-blue-400 rounded"
          value={matrix[level].assumptions}
          onChange={(e) => handleMatrixChange(level, 'assumptions', e.target.value)}
        />
      </td>
    </tr>
  );

  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-8 font-sans pb-32">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* HEADER WITH AUTH */}
        <div className="bg-slate-900 rounded-xl p-6 text-white shadow-lg sticky top-0 z-50 flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold">Logframe Logic Assistant</h1>
            <p className="text-slate-300 mt-1 text-sm">Full Matrix Generator</p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 bg-slate-800 p-2 rounded-lg border border-slate-700">
              <Building2 className="w-4 h-4 text-slate-400" />
              <select 
                value={donor} 
                onChange={(e) => setDonor(e.target.value)}
                className="bg-transparent text-white outline-none text-sm font-bold cursor-pointer"
              >
                <option value="General NGO" className="text-gray-800">General NGO</option>
                <option value="USAID" className="text-gray-800">USAID Format</option>
                <option value="United Nations (UNDP)" className="text-gray-800">United Nations</option>
                <option value="European Union (EU)" className="text-gray-800">European Union</option>
              </select>
            </div>
            
            {/* NEW: Dynamic Login/Dashboard Button */}
            {user ? (
              <Link href="/dashboard" className="text-blue-400 text-sm font-bold hover:text-blue-300 transition-colors">
                Dashboard &rarr;
              </Link>
            ) : (
              <Link href="/login" className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-md font-bold transition-colors">
                Log In
              </Link>
            )}
          </div>
        </div>

        {/* INPUT SECTION */}
        <div className="bg-white rounded-xl shadow-md p-6 md:p-8 border-t-4 border-blue-600">
          <h2 className="text-xl font-bold text-gray-800 mb-6">Provide Project Context</h2>
          
          <div className="flex space-x-2 mb-6 bg-gray-100 p-1 rounded-lg w-full md:w-96">
            <button onClick={() => setInputMethod('manual')} disabled={isGenerating} className={`flex-1 flex items-center justify-center py-2 px-4 rounded-md text-sm font-bold transition-colors ${inputMethod === 'manual' ? 'bg-white text-blue-700 shadow' : 'text-gray-500 hover:text-gray-700'}`}>
              <Type className="w-4 h-4 mr-2" /> Manual Entry
            </button>
            <button onClick={() => setInputMethod('upload')} disabled={isGenerating} className={`flex-1 flex items-center justify-center py-2 px-4 rounded-md text-sm font-bold transition-colors ${inputMethod === 'upload' ? 'bg-white text-blue-700 shadow' : 'text-gray-500 hover:text-gray-700'}`}>
              <UploadCloud className="w-4 h-4 mr-2" /> Upload Note
            </button>
          </div>

          <div className="space-y-6">
            {inputMethod === 'manual' ? (
              <>
                <textarea className="w-full p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none h-20 text-gray-800 text-sm" placeholder="Describe the core problem..." value={problem} onChange={(e) => setProblem(e.target.value)} disabled={isGenerating} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <select className="w-full p-3 border border-gray-300 rounded-lg bg-white text-gray-800 text-sm" value={rootCause} onChange={(e) => setRootCause(e.target.value)} disabled={isGenerating}>
                    <option value="">Select Root Cause...</option>
                    <option value="economic">Economic (Poverty, Markets)</option>
                    <option value="institutional">Institutional (Governance)</option>
                    <option value="behavioral">Behavioral (Social Norms)</option>
                    <option value="infrastructure">Infrastructure (Physical)</option>
                    <option value="policy">Policy (Laws, Regulations)</option>
                  </select>
                  <input type="text" className="w-full p-3 border border-gray-300 rounded-lg text-gray-800 text-sm" placeholder="Target Group..." value={targetGroup} onChange={(e) => setTargetGroup(e.target.value)} disabled={isGenerating} />
                </div>
              </>
            ) : (
              <div className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${file ? 'border-green-500 bg-green-50' : 'border-gray-300 hover:border-blue-500 bg-gray-50'}`}>
                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".pdf,.txt" className="hidden" />
                <UploadCloud className={`mx-auto h-10 w-10 mb-3 ${file ? 'text-green-500' : 'text-gray-400'}`} />
                {file ? (
                  <div>
                    <p className="font-bold text-green-700 mb-1">File Attached</p>
                    <p className="text-xs text-green-600">{file.name}</p>
                    <button onClick={() => setFile(null)} disabled={isGenerating} className="mt-3 text-xs text-red-500 hover:text-red-700 font-bold">Remove File</button>
                  </div>
                ) : (
                  <div>
                    <p className="font-bold text-gray-700 mb-1">Upload Concept Note</p>
                    <button onClick={() => fileInputRef.current?.click()} className="mt-2 bg-white border border-gray-300 text-gray-700 text-sm font-bold py-2 px-4 rounded hover:bg-gray-50">Browse Files</button>
                  </div>
                )}
              </div>
            )}
            
            <button onClick={handleGenerateLogframe} disabled={isGenerating} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg flex justify-center items-center shadow-md transition-colors">
              {isGenerating ? <><Loader2 className="animate-spin mr-2"/> Generating Matrix...</> : <><Sparkles className="mr-2 w-5 h-5"/> Generate 4x4 Matrix</>}
            </button>
          </div>
        </div>

        {/* MATRIX SECTION */}
        {isDesignComplete && (
          <div className="space-y-6 animate-in fade-in duration-700">
            <div className="flex justify-center -my-2 relative z-0"><ArrowDown className="text-gray-400 w-8 h-8" /></div>

            <div className="bg-white rounded-xl shadow-xl overflow-hidden border border-gray-200">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1000px] text-left border-collapse">
                  <thead>
                    <tr className="bg-blue-900 text-white text-sm">
                      <th className="p-4 font-bold border-r border-blue-800">LEVEL</th>
                      <th className="p-4 font-bold border-r border-blue-800">Project Summary / Description</th>
                      <th className="p-4 font-bold border-r border-blue-800">Indicators</th>
                      <th className="p-4 font-bold border-r border-blue-800">Means of Verification</th>
                      <th className="p-4 font-bold">Risks / Assumptions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {renderTableRow('goal', 'Goal')}
                    {renderTableRow('outcome', 'Outcome')}
                    {renderTableRow('outputs', 'Outputs')}
                    {renderTableRow('activities', 'Activities')}
                  </tbody>
                </table>
              </div>
            </div>

            {/* EXPORT PANEL WITH SAVE BUTTON */}
            <div className="bg-slate-100 border border-slate-300 rounded-xl p-6 flex flex-col md:flex-row justify-between items-center shadow-inner mt-4 gap-4">
              <div className="flex items-center text-slate-700">
                <CheckCircle className="text-green-600 w-6 h-6 mr-2" />
                <span className="font-bold">Matrix generated. You can edit the cells directly before exporting.</span>
              </div>
              <div className="flex space-x-3 w-full md:w-auto">
                 {/* NEW: Save to Dashboard Button */}
                 <button onClick={saveToDashboard} className="flex-1 md:flex-none flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-bold shadow transition-colors text-sm"><UploadCloud className="mr-2 w-4 h-4" /> Save</button>
                 <button onClick={exportToExcel} className="flex-1 md:flex-none flex items-center justify-center bg-emerald-700 hover:bg-emerald-800 text-white px-6 py-2 rounded-lg font-bold shadow transition-colors text-sm"><FileSpreadsheet className="mr-2 w-4 h-4" /> Excel</button>
                 <button onClick={exportToPDF} className="flex-1 md:flex-none flex items-center justify-center bg-slate-700 hover:bg-slate-800 text-white px-6 py-2 rounded-lg font-bold shadow transition-colors text-sm"><FileText className="mr-2 w-4 h-4" /> PDF</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}