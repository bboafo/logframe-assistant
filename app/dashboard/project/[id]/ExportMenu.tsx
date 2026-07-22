"use client";

import { useState } from "react";
import { FileText, FileSpreadsheet, File as FilePdf, Loader2 } from "lucide-react";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function ExportMenu({ projectId }: { projectId: string }) {
  const [isExporting, setIsExporting] = useState<string | null>(null);

  const handleExport = async (format: 'pdf' | 'excel' | 'word') => {
    setIsExporting(format);
    try {
      // ----------------------------------------------------
      // 1. PDF HANDLING (Client-side generation)
      // ----------------------------------------------------
      if (format === 'pdf') {
        // Fetch the raw matrix data from the backend
        const response = await fetch(`/api/projects/${projectId}/export?format=json`);
        if (!response.ok) throw new Error("Failed to fetch data for PDF");
        
        const data = await response.json();
        const { title, matrix } = data;

        // Generate the PDF right here in the browser
        const doc = new jsPDF('landscape'); 
        doc.setFontSize(18);
        doc.text(`${title} Logframe Matrix`, 14, 22);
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

        doc.save(`${title.replace(/\s+/g, '_')}_Logframe.pdf`);
        setIsExporting(null);
        return; // Stop here so it doesn't run the Excel/Word code below
      }

      // ----------------------------------------------------
      // 2. EXCEL & WORD HANDLING (Server-side API)
      // ----------------------------------------------------
      const response = await fetch(`/api/projects/${projectId}/export?format=${format}`);
      
      if (!response.ok) throw new Error("Export failed");
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Logframe_Project_${projectId}.${format === 'excel' ? 'xlsx' : 'docx'}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

    } catch (error) {
      console.error("Failed to export:", error);
      alert("Something went wrong with the export. Check the console for details.");
    } finally {
      setIsExporting(null);
    }
  };

  return (
    <div className="flex gap-3">
      <button 
        onClick={() => handleExport('pdf')}
        disabled={isExporting !== null}
        className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 px-4 py-2 rounded-md text-sm font-medium transition-colors shadow-sm disabled:opacity-50"
      >
        {isExporting === 'pdf' ? <Loader2 size={16} className="animate-spin" /> : <FilePdf size={16} className="text-red-500" />}
        PDF
      </button>

      <button 
        onClick={() => handleExport('excel')}
        disabled={isExporting !== null}
        className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 px-4 py-2 rounded-md text-sm font-medium transition-colors shadow-sm disabled:opacity-50"
      >
        {isExporting === 'excel' ? <Loader2 size={16} className="animate-spin" /> : <FileSpreadsheet size={16} className="text-green-600" />}
        Excel
      </button>

      <button 
        onClick={() => handleExport('word')}
        disabled={isExporting !== null}
        className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 px-4 py-2 rounded-md text-sm font-medium transition-colors shadow-sm disabled:opacity-50"
      >
        {isExporting === 'word' ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} className="text-blue-600" />}
        Word
      </button>
    </div>
  );
}