import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { createClient } from '@/utils/supabase/server'; 

export const maxDuration = 60; 

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized. You must create an account to generate a logframe.' },
        { status: 401 }
      );
    }

    const { title, sector, donorFormat, rootCause, notes, fileBase64, fileMimeType } = await request.json();

    if (!title) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // ✨ USING THE CORRECT MODEL: gemini-2.5-flash
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const notesBlock = notes && notes.trim() !== "" 
      ? `\nADDITIONAL PROJECT NOTES / CONTEXT PROVIDED BY USER:\n"""\n${notes}\n"""\nPlease integrate the specific details, constraints, and ideas from these notes into the Logframe where appropriate.\n` 
      : "";

    const prompt = `
      You are an expert in international development and project management. 
      Create a comprehensive Logical Framework (Logframe) matrix for a project with the following details:
      
      Project Title: ${title}
      Sector: ${sector}
      Root Cause Addressed: ${rootCause}
      Target Donor/Format: ${donorFormat}
      ${notesBlock}
      ${fileBase64 ? "Also review the attached document to extract the core problem, root cause, and context." : ""}

      You must output ONLY valid JSON. The JSON must exactly match the following structure. 
      Do not include markdown blocks, just the raw JSON object.

      {
        "goal": {
          "description": "The high-level impact the project contributes to",
          "indicators": "How the goal will be measured",
          "verification": "Sources of data for indicators",
          "assumptions": "External factors necessary for long-term success"
        },
        "outcome": {
          "description": "The specific effect or change expected from the project",
          "indicators": "How the outcome will be measured",
          "verification": "Sources of data",
          "assumptions": "Factors necessary to achieve the goal"
        },
        "outputs": {
          "description": "The tangible deliverables produced by the project activities",
          "indicators": "How outputs will be measured",
          "verification": "Sources of data",
          "assumptions": "Factors necessary to achieve the outcome"
        },
        "activities": {
          "description": "The main tasks required to deliver the outputs",
          "indicators": "Resources or budget needed",
          "verification": "Project records or financial reports",
          "assumptions": "Factors necessary to produce the outputs"
        }
      }
    `;

    const parts: any[] = [{ text: prompt }];
    
    // ✨ THE INDESTRUCTIBLE SANITIZER ✨
    if (fileBase64) {
      // 1. Strip the data URI prefix if the browser accidentally left it in
      let pureBase64 = fileBase64.replace(/^data:.*,/, '');
      
      // 2. Convert URL-safe Base64 to standard Base64
      pureBase64 = pureBase64.replace(/-/g, '+').replace(/_/g, '/');
      
      // 3. Destroy EVERY character that isn't valid in a Base64 string
      pureBase64 = pureBase64.replace(/[^A-Za-z0-9+/]/g, '');
      
      // 4. Calculate and enforce perfectly even padding at the end of the string
      const pad = pureBase64.length % 4;
      if (pad !== 0) {
        pureBase64 += '='.repeat(4 - pad);
      }

      // 5. Ensure the MIME type perfectly matches Google's strict regex requirements
      let safeMimeType = fileMimeType || 'application/pdf';
      if (!/^[-\w]+\/[-\w+.]+$/.test(safeMimeType)) {
        safeMimeType = 'application/pdf';
      }

      // 6. Only attach it if there is actually data left after cleaning
      if (pureBase64.length > 0) {
        parts.push({
          inlineData: { data: pureBase64, mimeType: safeMimeType }
        });
      }
    }

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: parts }],
      generationConfig: {
        responseMimeType: "application/json",
      }
    });

    const responseText = result.response.text();
    const matrixJson = JSON.parse(responseText);

    return NextResponse.json({ success: true, matrixJson });
    
  } catch (error: any) {
    console.error('Gemini API Error Details:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to generate logframe' },
      { status: 500 }
    );
  }
}