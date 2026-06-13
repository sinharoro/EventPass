import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export default async function StudentAttendanceHistory() {
  const session = await auth();
  if (!session || session.user?.role !== "STUDENT") redirect("/login");

  const userId = parseInt(session.user.id);
  const records = await prisma.attendance.findMany({
    where: { userId },
    include: { event: true },
    orderBy: { submittedAt: "desc" },
  });

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Attendance History</h1>
        <p className="text-gray-500 mt-1">View all your attendance records</p>
      </div>

      <Card>
        {records.length === 0 ? (
          <div className="text-center py-12 px-4">
            <p className="text-gray-500">No attendance records yet.</p>
            <p className="text-gray-400 text-sm mt-1">Scan an event QR code to record your attendance.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500">Event</th>
                  <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500 hidden sm:table-cell">Date</th>
                  <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500 hidden sm:table-cell">Submitted At</th>
                  <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500">Status</th>
                  <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500">Selfie</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-900">{record.event.title}</td>
                    <td className="py-2 px-2 sm:py-3 sm:px-4 text-gray-600 hidden sm:table-cell">{formatDateTime(record.event.eventDate)}</td>
                    <td className="py-2 px-2 sm:py-3 sm:px-4 text-gray-600 hidden sm:table-cell">{formatDateTime(record.submittedAt)}</td>
                    <td className="py-2 px-2 sm:py-3 sm:px-4">
                      <Badge variant={record.status === "VERIFIED" ? "success" : "warning"}>{record.status}</Badge>
                    </td>
                    <td className="py-2 px-2 sm:py-3 sm:px-4">
                      <a
                        href={record.selfiePhoto}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800 text-xs"
                      >
                        View Photo
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
