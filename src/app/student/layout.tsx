import StudentSidebar from "@/components/student/sidebar";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-gray-50">
      <StudentSidebar />
      <main className="flex-1 pt-14 lg:pt-0 p-4 lg:p-8 overflow-auto">
        {children}
      </main>
    </div>
  );
}
