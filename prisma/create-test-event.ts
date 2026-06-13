import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const now = new Date();
  const open = new Date(now);
  open.setHours(0, 0, 0, 0);
  const close = new Date(now);
  close.setHours(23, 59, 0, 0);
  close.setDate(close.getDate() + 7);

  const event = await prisma.event.create({
    data: {
      title: "Test Selfie Event",
      description: "An event for testing the selfie attendance feature",
      eventDate: now,
      attendanceOpen: open,
      attendanceClose: close,
      requiredForClearance: true,
    },
  });

  console.log(
    JSON.stringify({
      id: event.id,
      title: event.title,
      qrCodeToken: event.qrCodeToken,
    })
  );

  await prisma.$disconnect();
}

main();
