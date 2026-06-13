import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(now);
  end.setHours(23, 59, 0, 0);
  end.setDate(end.getDate() + 30);

  const event = await prisma.event.create({
    data: {
      title: "Friendly Test Event",
      description: "Test event for trying out the selfie attendance feature",
      eventDate: now,
      attendanceOpen: start,
      attendanceClose: end,
      requiredForClearance: false,
    },
  });

  console.log(`Event created: ${event.title}`);
  console.log(`Attendance link:`);
  console.log(`https://seclusion-applicant-smartly.ngrok-free.dev/attendance/${event.qrCodeToken}`);

  await prisma.$disconnect();
}

main();
