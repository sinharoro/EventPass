import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function POST(request: Request) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized - please login first" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { eventId, selfieUrl } = body;

    if (!eventId || !selfieUrl) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const event = await prisma.event.findUnique({ where: { id: parseInt(eventId) } });
    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    const now = new Date();
    if (now < event.attendanceOpen) {
      return NextResponse.json({ error: "Attendance has not opened yet" }, { status: 400 });
    }
    if (now > event.attendanceClose) {
      return NextResponse.json({ error: "Attendance window has closed" }, { status: 400 });
    }

    const existing = await prisma.attendance.findUnique({
      where: { userId_eventId: { userId: parseInt(session.user.id), eventId: parseInt(eventId) } },
    });
    if (existing) {
      return NextResponse.json({ error: "You have already submitted attendance for this event" }, { status: 400 });
    }

    const attendance = await prisma.attendance.create({
      data: {
        userId: parseInt(session.user.id),
        eventId: parseInt(eventId),
        selfiePhoto: selfieUrl,
        status: "PENDING",
      },
    });

    // Update or create clearance record
    const requiredEvents = await prisma.event.count({ where: { requiredForClearance: true } });
    const attendedRequired = await prisma.attendance.count({
      where: {
        userId: parseInt(session.user.id),
        event: { requiredForClearance: true },
        status: "VERIFIED",
      },
    });

    await prisma.clearance.upsert({
      where: { userId: parseInt(session.user.id) },
      update: {
        totalRequiredEvents: requiredEvents,
        totalAttendedEvents: attendedRequired,
        status: attendedRequired >= requiredEvents ? "CLEARED" : "NOT_CLEARED",
      },
      create: {
        userId: parseInt(session.user.id),
        totalRequiredEvents: requiredEvents,
        totalAttendedEvents: attendedRequired,
        status: attendedRequired >= requiredEvents ? "CLEARED" : "NOT_CLEARED",
      },
    });

    return NextResponse.json(attendance);
  } catch (error) {
    console.error("Attendance error:", error);
    return NextResponse.json({ error: "Failed to record attendance" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const eventId = searchParams.get("eventId");

  const where: any = {};
  if (session.user.role === "STUDENT") {
    where.userId = parseInt(session.user.id);
  }
  if (eventId) {
    where.eventId = parseInt(eventId);
  }

  const records = await prisma.attendance.findMany({
    where,
    include: {
      event: { select: { title: true, eventDate: true } },
      user: { select: { firstName: true, lastName: true, studentId: true, course: true, yearLevel: true } },
    },
    orderBy: { submittedAt: "desc" },
  });

  return NextResponse.json(records);
}
