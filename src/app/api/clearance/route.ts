import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(request: Request) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const studentId = searchParams.get("studentId") || "";
  const name = searchParams.get("name") || "";

  if (session.user.role === "STUDENT") {
    const clearance = await prisma.clearance.findUnique({
      where: { userId: parseInt(session.user.id) },
      include: { user: true },
    });
    return NextResponse.json(clearance ? [clearance] : []);
  }

  const where: any = { role: "STUDENT" };
  if (studentId) {
    where.studentId = { contains: studentId };
  }
  if (name) {
    where.OR = [
      { firstName: { contains: name } },
      { lastName: { contains: name } },
    ];
  }

  const students = await prisma.user.findMany({
    where,
    include: { clearance: true },
    orderBy: { lastName: "asc" },
  });

  return NextResponse.json(students);
}
