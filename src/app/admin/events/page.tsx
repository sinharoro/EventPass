import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import EventManagement from "./event-management";

export default async function AdminEventsPage() {
  const session = await auth();
  if (!session || session.user?.role !== "ADMIN") redirect("/login");

  const events = await prisma.event.findMany({
    orderBy: { eventDate: "desc" },
    include: {
      _count: { select: { attendance: true } },
    },
  });

  const formattedEvents = events.map((e) => ({
    ...e,
    eventDate: e.eventDate.toISOString(),
    attendanceOpen: e.attendanceOpen.toISOString(),
    attendanceClose: e.attendanceClose.toISOString(),
    createdAt: e.createdAt.toISOString(),
  }));

  return <EventManagement events={formattedEvents} />;
}
