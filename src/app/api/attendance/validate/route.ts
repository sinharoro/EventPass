import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");

  if (!token) {
    return NextResponse.json({ error: "Invalid token" }, { status: 400 });
  }

  const event = await prisma.event.findUnique({ where: { qrCodeToken: token } });

  if (!event) {
    return NextResponse.json({ error: "Event not found or invalid QR code" }, { status: 404 });
  }

  const now = new Date();
  if (now < event.attendanceOpen) {
    return NextResponse.json({ error: "Attendance for this event has not opened yet" }, { status: 400 });
  }
  if (now > event.attendanceClose) {
    return NextResponse.json({ error: "Attendance window for this event has closed" }, { status: 400 });
  }

  let alreadySubmitted = false;
  const session = await auth();
  if (session) {
    const existing = await prisma.attendance.findUnique({
      where: { userId_eventId: { userId: parseInt(session.user.id), eventId: event.id } },
    });
    alreadySubmitted = !!existing;
  }

  return NextResponse.json({
    event: {
      id: event.id,
      title: event.title,
      description: event.description,
      eventDate: event.eventDate.toISOString(),
    },
    alreadySubmitted,
  });
}
