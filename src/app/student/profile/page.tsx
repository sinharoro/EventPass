import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

export default async function StudentProfilePage() {
  const session = await auth();
  if (!session || session.user?.role !== "STUDENT") redirect("/login");

  const userId = parseInt(session.user.id);
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) redirect("/login");

  return (
    <div>
      <div className="mb-4 sm:mb-6">
        <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
        <p className="text-gray-500 mt-1">Your account information</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
        <div className="lg:col-span-1">
          <Card>
            <div className="text-center">
              {user.profilePhoto ? (
                <img
                  src={user.profilePhoto}
                  alt="Profile"
                  className="w-32 h-32 rounded-full mx-auto object-cover border-4 border-gray-200"
                />
              ) : (
                <div className="w-32 h-32 rounded-full mx-auto bg-blue-100 flex items-center justify-center border-4 border-blue-200">
                  <span className="text-3xl font-bold text-blue-600">
                    {user.firstName.charAt(0)}{user.lastName.charAt(0)}
                  </span>
                </div>
              )}
              <h2 className="mt-4 text-xl font-bold text-gray-900">{user.firstName} {user.lastName}</h2>
              <p className="text-sm text-gray-500">{user.studentId}</p>
              <div className="mt-3">
                <Badge variant="info">STUDENT</Badge>
              </div>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card title="Account Details">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
              <div>
                <p className="text-xs text-gray-500">First Name</p>
                <p className="text-sm font-medium text-gray-900 mt-1">{user.firstName}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Last Name</p>
                <p className="text-sm font-medium text-gray-900 mt-1">{user.lastName}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Student ID</p>
                <p className="text-sm font-medium text-gray-900 mt-1">{user.studentId}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Email</p>
                <p className="text-sm font-medium text-gray-900 mt-1">{user.email}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Course</p>
                <p className="text-sm font-medium text-gray-900 mt-1">{user.course || "Not set"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Year Level</p>
                <p className="text-sm font-medium text-gray-900 mt-1">{user.yearLevel || "Not set"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Section</p>
                <p className="text-sm font-medium text-gray-900 mt-1">{user.section || "Not set"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Member Since</p>
                <p className="text-sm font-medium text-gray-900 mt-1">{formatDate(user.createdAt)}</p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
