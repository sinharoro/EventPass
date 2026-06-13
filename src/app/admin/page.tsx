import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { StatsCard } from "@/components/ui/card";

async function getStats() {
  const totalStudents = await prisma.user.count({ where: { role: "STUDENT" } });
  const totalEvents = await prisma.event.count();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const attendanceToday = await prisma.attendance.count({
    where: {
      submittedAt: { gte: today, lt: tomorrow },
    },
  });
  const cleared = await prisma.clearance.count({ where: { status: "CLEARED" } });
  const notCleared = await prisma.clearance.count({ where: { status: "NOT_CLEARED" } });

  return { totalStudents, totalEvents, attendanceToday, cleared, notCleared };
}

export default async function AdminDashboard() {
  const session = await auth();
  if (!session || session.user?.role !== "ADMIN") redirect("/login");

  const stats = await getStats();

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-500 mt-1">Welcome to EventPass administration panel</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatsCard label="Total Students" value={stats.totalStudents} icon="👥" color="blue" />
        <StatsCard label="Total Events" value={stats.totalEvents} icon="📅" color="purple" />
        <StatsCard label="Attendance Today" value={stats.attendanceToday} icon="✅" color="green" />
        <StatsCard label="Students Cleared" value={stats.cleared} icon="🎓" color="green" />
        <StatsCard label="Not Yet Cleared" value={stats.notCleared} icon="⏳" color="red" />
      </div>
    </div>
  );
}
