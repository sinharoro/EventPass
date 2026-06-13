"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { studentSchema, studentEditSchema, StudentInput, StudentEditInput } from "@/lib/validations";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/badge";

interface Student {
  id: number;
  studentId: string;
  firstName: string;
  lastName: string;
  email: string;
  course: string | null;
  yearLevel: string | null;
  section: string | null;
  createdAt: string;
  _count: { attendance: number };
  clearance: { status: string } | null;
}

export default function AdminStudentsPage() {
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [csvResult, setCsvResult] = useState<string | null>(null);

  const createForm = useForm<StudentInput>({ resolver: zodResolver(studentSchema) });
  const editForm = useForm<StudentEditInput>({ resolver: zodResolver(studentEditSchema) });

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/students?search=${search}`);
      const data = await res.json();
      setStudents(data);
    } catch {
      setMessage({ type: "error", text: "Failed to fetch students" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStudents(); }, [search]);

  const handleCreate = async (data: StudentInput) => {
    setSubmitLoading(true);
    try {
      const res = await fetch("/api/admin/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error);
      }
      setMessage({ type: "success", text: "Student created successfully" });
      setShowCreate(false);
      createForm.reset();
      fetchStudents();
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleEdit = async (data: StudentEditInput) => {
    if (!editingStudent) return;
    setSubmitLoading(true);
    try {
      const res = await fetch(`/api/admin/students/${editingStudent.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to update student");
      setMessage({ type: "success", text: "Student updated successfully" });
      setEditingStudent(null);
      fetchStudents();
    } catch {
      setMessage({ type: "error", text: "Failed to update student" });
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this student? This action cannot be undone.")) return;
    try {
      await fetch(`/api/admin/students/${id}`, { method: "DELETE" });
      setMessage({ type: "success", text: "Student deleted successfully" });
      fetchStudents();
    } catch {
      setMessage({ type: "error", text: "Failed to delete student" });
    }
  };

  const openEdit = (student: Student) => {
    setEditingStudent(student);
    editForm.reset({
      studentId: student.studentId,
      firstName: student.firstName,
      lastName: student.lastName,
      email: student.email,
      course: student.course || "",
      yearLevel: student.yearLevel || "",
      section: student.section || "",
      password: "",
    });
  };

  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/admin/students/csv", { method: "POST", body: formData });
      const result = await res.json();
      setCsvResult(`Created: ${result.created}, Errors: ${result.errors}`);
      fetchStudents();
    } catch {
      setCsvResult("Import failed");
    }
    e.target.value = "";
  };

  return (
    <div>
      {message && (
        <div className={`mb-4 px-4 py-3 rounded-lg text-sm ${
          message.type === "success" ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-700 border border-red-200"
        }`}>
          {message.text}
          <button onClick={() => setMessage(null)} className="float-right font-bold">&times;</button>
        </div>
      )}

      {csvResult && (
        <div className="mb-4 px-4 py-3 rounded-lg text-sm bg-blue-50 text-blue-700 border border-blue-200">
          {csvResult}
          <button onClick={() => setCsvResult(null)} className="float-right font-bold">&times;</button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-0 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Student Management</h1>
          <p className="text-gray-500 mt-1">Manage student accounts</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 w-full sm:w-auto">
          <label className="cursor-pointer w-full sm:w-auto">
            <Button variant="secondary" className="w-full sm:w-auto text-xs sm:text-sm" onClick={() => document.getElementById("csv-upload")?.click()}>Import CSV</Button>
            <input id="csv-upload" type="file" accept=".csv" onChange={handleCsvImport} className="hidden" />
          </label>
          <Button className="w-full sm:w-auto text-xs sm:text-sm" onClick={() => setShowCreate(true)}>+ Add Student</Button>
        </div>
      </div>

      <div className="mb-4">
        <Input
          placeholder="Search by name, student ID, or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500">Student ID</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500">Name</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500 hidden sm:table-cell">Email</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500 hidden md:table-cell">Course</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500 hidden md:table-cell">Year</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500 hidden sm:table-cell">Events</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500 hidden sm:table-cell">Clearance</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-500">Loading...</td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-500">No students found</td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr key={student.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-900">{student.studentId}</td>
                    <td className="py-2 px-2 sm:py-3 sm:px-4 text-gray-900">{student.firstName} {student.lastName}</td>
                    <td className="py-2 px-2 sm:py-3 sm:px-4 text-gray-600 hidden sm:table-cell">{student.email}</td>
                    <td className="py-2 px-2 sm:py-3 sm:px-4 text-gray-600 hidden md:table-cell">{student.course || "-"}</td>
                    <td className="py-2 px-2 sm:py-3 sm:px-4 text-gray-600 hidden md:table-cell">{student.yearLevel || "-"}</td>
                    <td className="py-2 px-2 sm:py-3 sm:px-4 hidden sm:table-cell">{student._count.attendance}</td>
                    <td className="py-2 px-2 sm:py-3 sm:px-4 hidden sm:table-cell">
                      {student.clearance ? (
                        <Badge variant={student.clearance.status === "CLEARED" ? "success" : "danger"}>
                          {student.clearance.status}
                        </Badge>
                      ) : (
                        <Badge variant="warning">N/A</Badge>
                      )}
                    </td>
                    <td className="py-2 px-2 sm:py-3 sm:px-4">
                      <div className="flex gap-1 sm:gap-2">
                        <Button size="sm" variant="ghost" onClick={() => openEdit(student)}>
                          <svg className="h-4 w-4 sm:mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          <span className="hidden sm:inline">Edit</span>
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => handleDelete(student.id)}>
                          <svg className="h-4 w-4 sm:mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                          <span className="hidden sm:inline">Delete</span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal isOpen={showCreate} onClose={() => { setShowCreate(false); createForm.reset(); }} title="Add Student">
        <form onSubmit={createForm.handleSubmit(handleCreate)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Student ID" {...createForm.register("studentId")} error={createForm.formState.errors.studentId?.message} />
            <Input label="Email" type="email" {...createForm.register("email")} error={createForm.formState.errors.email?.message} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="First Name" {...createForm.register("firstName")} error={createForm.formState.errors.firstName?.message} />
            <Input label="Last Name" {...createForm.register("lastName")} error={createForm.formState.errors.lastName?.message} />
          </div>
          <Input label="Password" type="password" {...createForm.register("password")} error={createForm.formState.errors.password?.message} />
          <div className="grid grid-cols-3 gap-4">
            <Input label="Course" {...createForm.register("course")} />
            <Input label="Year Level" {...createForm.register("yearLevel")} />
            <Input label="Section" {...createForm.register("section")} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => { setShowCreate(false); createForm.reset(); }}>Cancel</Button>
            <Button type="submit" loading={submitLoading}>Create Student</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={!!editingStudent} onClose={() => setEditingStudent(null)} title="Edit Student">
        <form onSubmit={editForm.handleSubmit(handleEdit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Student ID" {...editForm.register("studentId")} />
            <Input label="Email" type="email" {...editForm.register("email")} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="First Name" {...editForm.register("firstName")} />
            <Input label="Last Name" {...editForm.register("lastName")} />
          </div>
          <Input label="New Password (leave blank to keep current)" type="password" {...editForm.register("password")} />
          <div className="grid grid-cols-3 gap-4">
            <Input label="Course" {...editForm.register("course")} />
            <Input label="Year Level" {...editForm.register("yearLevel")} />
            <Input label="Section" {...editForm.register("section")} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setEditingStudent(null)}>Cancel</Button>
            <Button type="submit" loading={submitLoading}>Update Student</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
