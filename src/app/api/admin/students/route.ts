import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import bcrypt from "bcryptjs";

export async function POST(request: Request) {
  const session = await auth();
  if (!session || session.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { studentId, firstName, lastName, email, password, course, yearLevel, section } = body;

    const existingUser = await prisma.user.findFirst({
      where: { OR: [{ studentId }, { email }] },
    });
    if (existingUser) {
      return NextResponse.json({ error: "Student ID or email already exists" }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        studentId,
        firstName,
        lastName,
        email,
        passwordHash,
        role: "STUDENT",
        course,
        yearLevel,
        section,
      },
    });

    return NextResponse.json({ id: user.id, studentId: user.studentId, firstName: user.firstName, lastName: user.lastName, email: user.email });
  } catch (error) {
    console.error("Create student error:", error);
    return NextResponse.json({ error: "Failed to create student" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const session = await auth();
  if (!session || session.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search") || "";

  const students = await prisma.user.findMany({
    where: {
      role: "STUDENT",
      OR: search
        ? [
            { firstName: { contains: search } },
            { lastName: { contains: search } },
            { studentId: { contains: search } },
            { email: { contains: search } },
          ]
        : undefined,
    },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { attendance: true } },
      clearance: true,
    },
  });

  return NextResponse.json(students);
}
