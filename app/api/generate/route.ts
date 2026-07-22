import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function POST(request: Request) {
  try {
    // ✨ NEW: Destructure `notes` from the request body
    const { title, sector, donorFormat, rootCause, notes } = await request.json();

    if (!title || !sector) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    // ✨ NEW: Conditionally add the notes block to the prompt if provided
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

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
      }
    });

    const responseText = result.response.text();
    const matrixJson = JSON.parse(responseText);

    return NextResponse.json({ success: true, matrixJson });
    
  } catch (error: any) {
    console.error('Gemini API Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to generate logframe' },
      { status: 500 }
    );
  }
}