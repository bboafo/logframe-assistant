import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { getSiteSettings } from '@/lib/settings';

export async function POST(req: Request) {
  try {
    const { name, email, subject, message } = await req.json();

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: 'Name, email, and message are required.' },
        { status: 400 }
      );
    }

    // Configure Google Workspace SMTP transporter
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.SMTP_USER, // e.g. support@northspark.org or your admin workspace email
        pass: process.env.SMTP_APP_PASSWORD, // 16-character Google App Password
      },
    });

    const mailOptions = {
      from: `"Northspark Contact Form" <${process.env.SMTP_USER}>`,
      to: (await getSiteSettings()).contactEmail,
      replyTo: email,
      subject: `[Northspark Contact] ${subject} - ${name}`,
      text: `New message from Northspark contact form:\n\nName: ${name}\nEmail: ${email}\nCategory: ${subject}\n\nMessage:\n${message}`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 24px; color: #1e293b; max-width: 600px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
          <h2 style="color: #0f172a; margin-top: 0; border-bottom: 2px solid #3b82f6; padding-bottom: 10px;">
            New Inquiry via Northspark
          </h2>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 14px;">
            <tr>
              <td style="padding: 8px 0; font-weight: 600; color: #64748b; width: 100px;">From:</td>
              <td style="padding: 8px 0; color: #0f172a;">${name} (<a href="mailto:${email}" style="color: #2563eb;">${email}</a>)</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; font-weight: 600; color: #64748b;">Category:</td>
              <td style="padding: 8px 0; color: #0f172a;"><strong>${subject}</strong></td>
            </tr>
          </table>
          <div style="margin-top: 16px;">
            <p style="font-weight: 600; color: #64748b; margin-bottom: 8px; font-size: 14px;">Message Body:</p>
            <div style="background-color: #f8fafc; padding: 16px; border-radius: 8px; border: 1px solid #e2e8f0; font-size: 14px; line-height: 1.6; color: #334155; white-space: pre-wrap;">${message}</div>
          </div>
          <hr style="margin-top: 24px; border: none; border-top: 1px solid #e2e8f0;" />
          <p style="font-size: 12px; color: #94a3b8; margin-bottom: 0;">
            Sent automatically from <a href="https://northspark.org" style="color: #94a3b8;">northspark.org</a>. You can hit reply directly to respond to the sender.
          </p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error: unknown) {
    const err = error as Error;
    console.error('Contact email dispatch failed:', err);
    return NextResponse.json(
      { error: err.message || 'Failed to dispatch email.' },
      { status: 500 }
    );
  }
}