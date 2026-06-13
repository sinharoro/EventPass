import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Create admin account
  const adminPasswordHash = await bcrypt.hash("admin123", 10);
  const admin = await prisma.user.upsert({
    where: { email: "admin@eventpass.com" },
    update: {},
    create: {
      studentId: "ADMIN-001",
      firstName: "Admin",
      lastName: "User",
      email: "admin@eventpass.com",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
    },
  });
  console.log(`Admin created: ${admin.email}`);

  // Create sample students
  const studentPasswordHash = await bcrypt.hash("student123", 10);
  const sampleStudents = [
    { studentId: "2024-0001", firstName: "Juan", lastName: "Dela Cruz", email: "juan@eventpass.com", course: "BSIT", yearLevel: "3rd Year", section: "A" },
    { studentId: "2024-0002", firstName: "Maria", lastName: "Santos", email: "maria@eventpass.com", course: "BSCS", yearLevel: "2nd Year", section: "B" },
    { studentId: "2024-0003", firstName: "Jose", lastName: "Rizal", email: "jose@eventpass.com", course: "BSIT", yearLevel: "4th Year", section: "A" },
    { studentId: "2024-0004", firstName: "Ana", lastName: "Garcia", email: "ana@eventpass.com", course: "BSCS", yearLevel: "1st Year", section: "C" },
    { studentId: "2024-0005", firstName: "Pedro", lastName: "Penduko", email: "pedro@eventpass.com", course: "BSIT", yearLevel: "3rd Year", section: "B" },
  ];

  for (const s of sampleStudents) {
    await prisma.user.upsert({
      where: { email: s.email },
      update: {},
      create: {
        ...s,
        passwordHash: studentPasswordHash,
        role: "STUDENT",
      },
    });
  }
  console.log(`Sample students created: ${sampleStudents.length}`);

  // Create sample events
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  const nextMonth = new Date();
  nextMonth.setMonth(nextMonth.getMonth() + 1);

  const attendanceOpen1 = new Date(tomorrow);
  attendanceOpen1.setHours(8, 0, 0, 0);
  const attendanceClose1 = new Date(tomorrow);
  attendanceClose1.setHours(17, 0, 0, 0);

  const attendanceOpen2 = new Date(nextWeek);
  attendanceOpen2.setHours(9, 0, 0, 0);
  const attendanceClose2 = new Date(nextWeek);
  attendanceClose2.setHours(18, 0, 0, 0);

  const attendanceOpen3 = new Date(nextMonth);
  attendanceOpen3.setHours(8, 0, 0, 0);
  const attendanceClose3 = new Date(nextMonth);
  attendanceClose3.setHours(17, 0, 0, 0);

  const pastEvent = new Date();
  pastEvent.setDate(pastEvent.getDate() - 7);
  const pastOpen = new Date(pastEvent);
  pastOpen.setHours(8, 0, 0, 0);
  const pastClose = new Date(pastEvent);
  pastClose.setHours(17, 0, 0, 0);

  const events = [
    { title: "University Orientation 2026", description: "Welcome orientation for all students", eventDate: tomorrow, attendanceOpen: attendanceOpen1, attendanceClose: attendanceClose1, requiredForClearance: true },
    { title: "General Assembly", description: "Student body general assembly", eventDate: nextWeek, attendanceOpen: attendanceOpen2, attendanceClose: attendanceClose2, requiredForClearance: true },
    { title: "IT Summit 2026", description: "Information Technology summit with guest speakers", eventDate: nextMonth, attendanceOpen: attendanceOpen3, attendanceClose: attendanceClose3, requiredForClearance: false },
    { title: "Intramurals Opening", description: "Sports intramurals opening ceremony", eventDate: pastEvent, attendanceOpen: pastOpen, attendanceClose: pastClose, requiredForClearance: true },
  ];

  for (const e of events) {
    await prisma.event.upsert({
      where: { qrCodeToken: `seed-${e.title.toLowerCase().replace(/\s+/g, "-")}` },
      update: {},
      create: {
        ...e,
        qrCodeToken: `seed-${e.title.toLowerCase().replace(/\s+/g, "-")}`,
      },
    });
  }
  console.log(`Sample events created: ${events.length}`);

  // Create sample attendance records for past event
  const pastEventRecord = await prisma.event.findFirst({ where: { title: "Intramurals Opening" } });
  if (pastEventRecord) {
    const students = await prisma.user.findMany({ where: { role: "STUDENT" }, take: 3 });
    for (const student of students) {
      await prisma.attendance.create({
        data: {
          userId: student.id,
          eventId: pastEventRecord.id,
          selfiePhoto: "/uploads/sample-selfie.jpg",
          status: "VERIFIED",
        },
      }).catch(() => {}); // Skip if already exists
    }
  }

  // Calculate and create clearance records
  const requiredEvents = await prisma.event.count({ where: { requiredForClearance: true } });
  const students = await prisma.user.findMany({ where: { role: "STUDENT" } });

  for (const student of students) {
    const attendedRequired = await prisma.attendance.count({
      where: {
        userId: student.id,
        event: { requiredForClearance: true },
      },
    });

    await prisma.clearance.upsert({
      where: { userId: student.id },
      update: {
        totalRequiredEvents: requiredEvents,
        totalAttendedEvents: attendedRequired,
        status: attendedRequired >= requiredEvents ? "CLEARED" : "NOT_CLEARED",
      },
      create: {
        userId: student.id,
        totalRequiredEvents: requiredEvents,
        totalAttendedEvents: attendedRequired,
        status: attendedRequired >= requiredEvents ? "CLEARED" : "NOT_CLEARED",
      },
    });
  }
  console.log(`Clearance records created for ${students.length} students`);

  console.log("Seeding complete!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
