import { NextResponse } from "next/server";
import { z } from "zod";

const bookingSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(30),
  email: z.string().trim().email().max(254),
  vehicle: z.string().trim().min(2).max(120),
  registration: z.string().trim().max(30).optional().default(""),
  service: z.string().trim().min(2).max(100),
  date: z.string().max(20).optional().default(""),
  details: z.string().trim().min(10).max(3000),
});

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    if (rawBody.length > 16_384) {
      return NextResponse.json({ error: "The request is too large. Please shorten the details and try again." }, { status: 413 });
    }
    const payload: unknown = JSON.parse(rawBody);
    const parsed = bookingSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please check the form fields and try again." }, { status: 400 });
    }

    const apiKey = process.env.RESEND_API_KEY;
    const recipient = process.env.BOOKING_TO_EMAIL;
    const sender = process.env.BOOKING_FROM_EMAIL;
    if (!apiKey || !recipient || !sender) {
      return NextResponse.json(
        { error: "Online booking is not configured yet. Please contact the workshop directly." },
        { status: 503 },
      );
    }

    const booking = parsed.data;
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: sender,
        to: [recipient],
        reply_to: booking.email,
        subject: `Service request — ${booking.vehicle}`,
        text: [
          `Name: ${booking.name}`,
          `Phone: ${booking.phone}`,
          `Email: ${booking.email}`,
          `Vehicle: ${booking.vehicle}`,
          `Registration: ${booking.registration || "Not supplied"}`,
          `Service: ${booking.service}`,
          `Preferred date: ${booking.date || "Not specified"}`,
          "",
          "Details:",
          booking.details,
        ].join("\n"),
      }),
    });

    if (!response.ok) {
      return NextResponse.json({ error: "We could not send your request right now. Please try again later." }, { status: 502 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid request. Please try again." }, { status: 400 });
  }
}
