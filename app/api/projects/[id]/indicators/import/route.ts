import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectId } = await params;
    console.log('\n--- STARTING INDICATOR IMPORT ---');
    console.log('Project ID:', projectId);

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        logframes: {
          orderBy: { generated_at: 'desc' },
          take: 1,
        },
      },
    });

    if (!project || project.logframes.length === 0) {
      console.error('Error: Project or Logframe not found in DB');
      return NextResponse.json({ error: 'Project or Logframe not found' }, { status: 404 });
    }

    const logframe = project.logframes[0];
    const matrix = logframe.matrix_json as any;
    
    console.log('Successfully fetched logframe ID:', logframe.id);
    console.log('Available keys in matrix_json:', Object.keys(matrix || {}));

    const indicatorsData: any[] = [];

    const extractIndicators = (level: string, data: any) => {
      console.log(`Checking ${level}... Has data? ${!!data}. Has indicators? ${!!data?.indicators}`);
      if (!data || !data.indicators) return;
      
      let indicatorsList: string[] = [];
      
      if (Array.isArray(data.indicators)) {
        indicatorsList = data.indicators;
      } else if (typeof data.indicators === 'string') {
        indicatorsList = data.indicators
          .split('\n')
          .map((i: string) => i.replace(/^[\-\•\*\d\.]+\s*/, '').trim())
          .filter((i: string) => i.length > 0);
      }

      indicatorsList.forEach((indicatorText) => {
        indicatorsData.push({
          projectId: projectId, // ✨ THIS IS THE FIX
          logframe_id: logframe.id,
          level: level,
          name: indicatorText,
          means_of_verification: typeof data.verification === 'string' ? data.verification.trim() : null,
        });
      });
    };

    // Try extracting
    extractIndicators('Goal', matrix?.goal);
    extractIndicators('Outcome', matrix?.outcome);
    extractIndicators('Output', matrix?.outputs);
    extractIndicators('Activity', matrix?.activities);

    console.log(`Total indicators extracted: ${indicatorsData.length}`);

    if (indicatorsData.length === 0) {
      console.error('Error: No indicators found. The JSON structure might be different than expected.');
      // Let's log the exact JSON so we can see its real structure
      console.log('Full JSON Dump:', JSON.stringify(matrix, null, 2));
      return NextResponse.json({ error: 'No indicators found in logframe to import' }, { status: 400 });
    }

    await prisma.indicator.deleteMany({
      where: { logframe_id: logframe.id }
    });

    const createdIndicators = await prisma.indicator.createMany({
      data: indicatorsData,
    });

    console.log('--- IMPORT SUCCESSFUL --- \n');
    return NextResponse.json({ 
      message: 'Indicators imported successfully', 
      count: createdIndicators.count 
    }, { status: 200 });

  } catch (error) {
    console.error('--- IMPORT FATAL ERROR ---');
    console.error(error);
    return NextResponse.json({ error: 'Failed to import indicators' }, { status: 500 });
  }
}