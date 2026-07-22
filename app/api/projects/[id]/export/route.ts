import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import ExcelJS from 'exceljs';
import { Document, Packer, Paragraph, Table, TableCell, TableRow, WidthType, TextRun, AlignmentType, ShadingType } from 'docx';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const format = searchParams.get('format');
    const { id } = await params;

    const project = await prisma.project.findUnique({
      where: { id: id },
      include: {
        logframes: {
          orderBy: { generated_at: 'desc' },
          take: 1,
        },
      },
    });

    if (!project || project.logframes.length === 0) {
      return NextResponse.json({ error: 'Project or Logframe not found' }, { status: 404 });
    }

    const matrix = project.logframes[0].matrix_json as any;

    // ==========================================
    // 1. JSON EXPORT (Sends data to frontend for PDF)
    // ==========================================
    if (format === 'json') {
      return NextResponse.json({
        title: project.title,
        matrix: matrix
      }, { status: 200 });
    }

    // ==========================================
    // 2. EXCEL EXPORT
    // ==========================================
    if (format === 'excel') {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet('Logframe Matrix');

      sheet.columns = [
        { header: 'LEVEL', key: 'level', width: 15 },
        { header: 'Description', key: 'description', width: 40 },
        { header: 'Indicators', key: 'indicators', width: 40 },
        { header: 'Means of Verification', key: 'verification', width: 40 },
        { header: 'Assumptions', key: 'assumptions', width: 40 },
      ];

      const headerRow = sheet.getRow(1);
      headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
      headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

      const rows = [
        { level: 'GOAL', ...matrix.goal },
        { level: 'OUTCOME', ...matrix.outcome },
        { level: 'OUTPUTS', ...matrix.outputs },
        { level: 'ACTIVITIES', ...matrix.activities },
      ];

      rows.forEach((rowData) => {
        const row = sheet.addRow(rowData);
        row.alignment = { vertical: 'top', wrapText: true };
        row.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0F2FE' } };
        row.getCell(1).font = { bold: true, color: { argb: 'FF1E3A8A' } };
      });

      const buffer = await workbook.xlsx.writeBuffer();

      return new NextResponse(buffer as any, {
        status: 200,
        headers: {
          'Content-Disposition': `attachment; filename="Logframe_${project.title.replace(/\s+/g, '_')}.xlsx"`,
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        },
      });
    }

    // ==========================================
    // 3. WORD EXPORT
    // ==========================================
    if (format === 'word') {
      const createCell = (text: string, isHeader = false) => {
        return new TableCell({
          children: [new Paragraph({
            children: [new TextRun({ text: text || '', bold: isHeader, font: "Calibri", size: 22 })],
            alignment: isHeader ? AlignmentType.CENTER : AlignmentType.LEFT,
          })],
          margins: { top: 150, bottom: 150, left: 150, right: 150 },
          shading: isHeader ? { fill: "F1F5F9", type: ShadingType.CLEAR, color: "auto" } : undefined,
        });
      };

      const createRow = (level: string, data: any) => {
        return new TableRow({
          children: [
            createCell(level, true), 
            createCell(data?.description),
            createCell(data?.indicators),
            createCell(data?.verification),
            createCell(data?.assumptions),
          ],
        });
      };

      const doc = new Document({
        sections: [{
          properties: {},
          children: [
            new Paragraph({
              children: [new TextRun({ text: `Logical Framework: ${project.title}`, bold: true, size: 32 })],
              spacing: { after: 400 },
            }),
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: [
                new TableRow({
                  tableHeader: true,
                  children: [
                    createCell("LEVEL", true),
                    createCell("Description", true),
                    createCell("Indicators", true),
                    createCell("Means of Verification", true),
                    createCell("Assumptions", true),
                  ],
                }),
                createRow('GOAL', matrix?.goal),
                createRow('OUTCOME', matrix?.outcome),
                createRow('OUTPUTS', matrix?.outputs),
                createRow('ACTIVITIES', matrix?.activities),
              ],
            }),
          ],
        }],
      });

      const buffer = await Packer.toBuffer(doc);

      return new NextResponse(buffer as any, {
        status: 200,
        headers: {
          'Content-Disposition': `attachment; filename="Logframe_${project.title.replace(/\s+/g, '_')}.docx"`,
          'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        },
      });
    }

    return NextResponse.json({ error: 'Invalid format requested' }, { status: 400 });

  } catch (error) {
    console.error('Export Error:', error);
    return NextResponse.json({ error: 'Failed to generate export' }, { status: 500 });
  }
}