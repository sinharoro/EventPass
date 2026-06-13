import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET() {
  const session = await auth();
  if (!session || session.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const students = await prisma.user.findMany({
    where: { role: "STUDENT" },
    include: { clearance: true },
    orderBy: { lastName: "asc" },
  });

  const csv = [
    "Student ID,First Name,Last Name,Email,Course,Year Level,Section,Required Events,Attended Events,Status",
    ...students.map((s) =>
      [
        s.studentId,
        s.firstName,
        s.lastName,
        s.email,
        s.course || "",
        s.yearLevel || "",
        s.section || "",
        s.clearance?.totalRequiredEvents || 0,
        s.clearance?.totalAttendedEvents || 0,
        s.clearance?.status || "NOT_CLEARED",
      ].join(",")
    ),
  ].join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="clearance-report-${new Date().toISOString().split("T")[0]}.csv"`,
    },
  });
}
