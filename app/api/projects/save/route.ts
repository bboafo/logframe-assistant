import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createClient } from '@/utils/supabase/server';
import { getSiteSettings } from '@/lib/settings';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { title, sector, donorFormat, rootCause, matrixJson } = body;

    // 1. SECURE AUTH CHECK: Ask Supabase who is currently logged in
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user || !user.email) {
      return NextResponse.json(
        { success: false, error: "Unauthorized. Please log in to save." }, 
        { status: 401 }
      );
    }

    // 2. SYNC DATABASES: Ensure the user profile exists in Prisma, or create it!
    const dbUser = await prisma.user.upsert({
      where: { email: user.email },
      update: {}, // If they exist, do nothing
      create: {   // If they don't exist, create their profile row
        email: user.email,
        plan: 'free', 
      },
    });

    // 2.5 ✨ THE INVISIBLE WALL: Check plan and project count
    const projectCount = await prisma.project.count({
      where: { user_id: dbUser.id }
    });

    const { freeProjectLimit } = await getSiteSettings();
    if (dbUser.plan !== 'pro' && projectCount >= freeProjectLimit) {
      return NextResponse.json(
        { success: false, error: "Free tier limit reached. Please upgrade to Pro." }, 
        { status: 403 }
      );
    }

    // 3. Create the project linked directly to their secure internal ID
    const project = await prisma.project.create({
      data: {
        user_id: dbUser.id,
        title,
        sector,
        donor_format: donorFormat,
        root_cause: rootCause,
        status: 'draft',
      },
    });

    // 4. Store the initial version of the generated Logframe matrix
    const logframe = await prisma.logframe.create({
      data: {
        project_id: project.id,
        version: 1,
        matrix_json: matrixJson,
      },
    });

    return NextResponse.json({
      success: true,
      projectId: project.id,
      logframeId: logframe.id,
    });
  } catch (error: any) {
    console.error('Database persistence error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}