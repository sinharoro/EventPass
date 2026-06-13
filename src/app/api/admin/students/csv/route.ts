import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import bcrypt from "bcryptjs";
import { generateStudentPassword } from "@/lib/utils";

export async function POST(request: Request) {
  const session = await auth();
  if (!session || session.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;
    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const text = await file.text();
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const results = { created: 0, errors: 0, errorDetails: [] as string[] };

    for (let i = 1; i < lines.length; i++) {
      const [studentId, firstName, lastName, email, course, yearLevel, section] = lines[i].split(",").map((s) => s.trim());

      if (!studentId || !firstName || !lastName || !email) {
        results.errors++;
        results.errorDetails.push(`Row ${i + 1}: Missing required fields`);
        continue;
      }

      const existing = await prisma.user.findFirst({
        where: { OR: [{ studentId }, { email }] },
      });

      if (existing) {
        results.errors++;
        results.errorDetails.push(`Row ${i + 1}: Duplicate studentId or email`);
        continue;
      }

      const password = generateStudentPassword();
      const passwordHash = await bcrypt.hash(password, 10);

      await prisma.user.create({
        data: {
          studentId,
          firstName,
          lastName,
          email,
          passwordHash,
          role: "STUDENT",
          course: course || null,
          yearLevel: yearLevel || null,
          section: section || null,
        },
      });
      results.created++;
    }

    return NextResponse.json(results);
  } catch (error) {
    console.error("CSV import error:", error);
    return NextResponse.json({ error: "Failed to import CSV" }, { status: 500 });
  }
}
