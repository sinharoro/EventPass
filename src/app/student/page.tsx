import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card, StatsCard } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import Link from "next/link";

export default async function StudentDashboard() {
  const session = await auth();
  if (!session || session.user?.role !== "STUDENT") redirect("/login");

  const userId = parseInt(session.user.id);

  const [user, clearance, upcomingEvents, attendanceRecords] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.clearance.findUnique({ where: { userId } }),
    prisma.event.findMany({
      where: { eventDate: { gte: new Date() } },
      orderBy: { eventDate: "asc" },
      take: 5,
    }),
    prisma.attendance.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { submittedAt: "desc" },
      take: 5,
    }),
  ]);

  if (!user) redirect("/login");

  const requiredEvents = clearance?.totalRequiredEvents || 0;
  const attendedEvents = clearance?.totalAttendedEvents || 0;
  const missingEvents = Math.max(0, requiredEvents - attendedEvents);
  const percentage = requiredEvents > 0 ? Math.round((attendedEvents / requiredEvents) * 100) : 0;
  const isCleared = clearance?.status === "CLEARED";

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Student Dashboard</h1>
        <p className="text-gray-500 mt-1">Welcome, {user.firstName} {user.lastName}</p>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
        <StatsCard label="Required Events" value={requiredEvents} icon="📋" color="blue" />
        <StatsCard label="Attended Events" value={attendedEvents} icon="✅" color="green" />
        <StatsCard label="Missing Events" value={missingEvents} icon="❌" color="red" />
        <StatsCard label="Attendance Rate" value={`${percentage}%`} icon="📊" color="purple" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card title="Clearance Status" subtitle="Your current clearance standing">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Status</p>
              <Badge variant={isCleared ? "success" : "danger"}>{isCleared ? "CLEARED" : "NOT CLEARED"}</Badge>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-500">Progress</p>
              <p className="text-lg font-bold text-gray-900">{attendedEvents}/{requiredEvents}</p>
            </div>
          </div>
          {requiredEvents > 0 && (
            <div className="mt-4">
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div
                  className={`h-2.5 rounded-full ${isCleared ? "bg-green-500" : "bg-blue-500"}`}
                  style={{ width: `${Math.min(percentage, 100)}%` }}
                />
              </div>
            </div>
          )}
        </Card>

        <Card title="Upcoming Events" subtitle="Events you can attend">
          {upcomingEvents.length === 0 ? (
            <p className="text-gray-500 text-sm">No upcoming events</p>
          ) : (
            <ul className="space-y-3">
              {upcomingEvents.map((event) => (
                <li key={event.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{event.title}</p>
                    <p className="text-xs text-gray-500">{formatDate(event.eventDate)}</p>
                  </div>
                  <Badge variant={event.requiredForClearance ? "success" : "info"}>
                    {event.requiredForClearance ? "Required" : "Optional"}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6">
        <Card title="Recent Attendance" subtitle="Your latest attendance records">
          {attendanceRecords.length === 0 ? (
            <p className="text-gray-500 text-sm">No attendance records yet. Scan a QR code to attend an event.</p>
          ) : (
            <ul className="space-y-3">
              {attendanceRecords.map((record) => (
                <li key={record.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{record.event.title}</p>
                    <p className="text-xs text-gray-500">{formatDate(record.submittedAt)}</p>
                  </div>
                  <Badge variant={record.status === "VERIFIED" ? "success" : "warning"}>{record.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
