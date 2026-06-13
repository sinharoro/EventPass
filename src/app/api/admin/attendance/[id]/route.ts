import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session || session.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id: idStr } = await params;
    const id = parseInt(idStr);
    const body = await request.json();
    const { status } = body;

    if (!status || !["VERIFIED", "PENDING"].includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const attendance = await prisma.attendance.update({
      where: { id },
      data: { status },
    });

    // Recalculate clearance for the student
    const userId = attendance.userId;
    const requiredEvents = await prisma.event.count({ where: { requiredForClearance: true } });
    const attendedRequired = await prisma.attendance.count({
      where: {
        userId,
        event: { requiredForClearance: true },
        status: "VERIFIED",
      },
    });

    await prisma.clearance.upsert({
      where: { userId },
      update: {
        totalRequiredEvents: requiredEvents,
        totalAttendedEvents: attendedRequired,
        status: attendedRequired >= requiredEvents ? "CLEARED" : "NOT_CLEARED",
      },
      create: {
        userId,
        totalRequiredEvents: requiredEvents,
        totalAttendedEvents: attendedRequired,
        status: attendedRequired >= requiredEvents ? "CLEARED" : "NOT_CLEARED",
      },
    });

    return NextResponse.json(attendance);
  } catch (error) {
    console.error("Update attendance error:", error);
    return NextResponse.json({ error: "Failed to update attendance" }, { status: 500 });
  }
}
