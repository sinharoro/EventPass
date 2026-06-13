import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function StudentClearancePage() {
  const session = await auth();
  if (!session || session.user?.role !== "STUDENT") redirect("/login");

  const userId = parseInt(session.user.id);
  const [user, clearance, requiredEventsList] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.clearance.findUnique({ where: { userId } }),
    prisma.event.findMany({
      where: { requiredForClearance: true },
      orderBy: { eventDate: "asc" },
    }),
  ]);

  if (!user) redirect("/login");

  const attendedEvents = await prisma.attendance.findMany({
    where: {
      userId,
      event: { requiredForClearance: true },
      status: "VERIFIED",
    },
    include: { event: true },
  });

  const attendedEventIds = new Set(attendedEvents.map((a) => a.eventId));
  const missingEvents = requiredEventsList.filter((e) => !attendedEventIds.has(e.id));

  const required = clearance?.totalRequiredEvents || 0;
  const attended = clearance?.totalAttendedEvents || 0;
  const percentage = required > 0 ? Math.round((attended / required) * 100) : 0;
  const isCleared = clearance?.status === "CLEARED";

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Clearance Status</h1>
        <p className="text-gray-500 mt-1">Track your clearance progress</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Card>
          <p className="text-sm text-gray-500">Status</p>
          <div className="mt-2">
            {isCleared ? (
              <Badge variant="success">CLEARED</Badge>
            ) : (
              <Badge variant="danger">NOT CLEARED</Badge>
            )}
          </div>
        </Card>
        <Card>
          <p className="text-sm text-gray-500">Attendance Rate</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{percentage}%</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-500">Progress</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{attended}/{required}</p>
        </Card>
      </div>

      {required > 0 && (
        <div className="mb-6">
          <div className="w-full bg-gray-200 rounded-full h-4">
            <div
              className={`h-4 rounded-full ${isCleared ? "bg-green-500" : "bg-blue-500"} transition-all`}
              style={{ width: `${Math.min(percentage, 100)}%` }}
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card title="Required Events" subtitle="Events needed for clearance">
          {requiredEventsList.length === 0 ? (
            <p className="text-gray-500 text-sm">No required events set</p>
          ) : (
            <ul className="space-y-3">
              {requiredEventsList.map((event) => {
                const attended = attendedEventIds.has(event.id);
                return (
                  <li key={event.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{event.title}</p>
                      <p className="text-xs text-gray-500">{event.eventDate.toLocaleDateString()}</p>
                    </div>
                    <Badge variant={attended ? "success" : "danger"}>
                      {attended ? "Attended" : "Missing"}
                    </Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card title="Missing Events" subtitle="Events you still need to attend" >
          {missingEvents.length === 0 ? (
            <p className="text-green-600 text-sm font-medium">You have attended all required events!</p>
          ) : (
            <ul className="space-y-3">
              {missingEvents.map((event) => (
                <li key={event.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{event.title}</p>
                    <p className="text-xs text-gray-500">{event.eventDate.toLocaleDateString()}</p>
                  </div>
                  <Badge variant="danger">Missing</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
