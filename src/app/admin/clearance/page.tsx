"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Input from "@/components/ui/input";
import Button from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

interface StudentClearance {
  id: number;
  studentId: string;
  firstName: string;
  lastName: string;
  email: string;
  course: string | null;
  yearLevel: string | null;
  section: string | null;
  clearance: {
    totalRequiredEvents: number;
    totalAttendedEvents: number;
    status: string;
  } | null;
}

export default function AdminClearancePage() {
  const [students, setStudents] = useState<StudentClearance[]>([]);
  const [searchStudentId, setSearchStudentId] = useState("");
  const [searchName, setSearchName] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState<StudentClearance | null>(null);

  const fetchClearance = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchStudentId) params.set("studentId", searchStudentId);
      if (searchName) params.set("name", searchName);
      const res = await fetch(`/api/clearance?${params}`);
      const data = await res.json();
      setStudents(data);
    } catch {
      console.error("Failed to fetch clearance data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchClearance(); }, [searchStudentId, searchName]);

  const handleViewDetails = (student: StudentClearance) => {
    setSelectedStudent(student);
  };

  const totalCleared = students.filter((s) => s.clearance?.status === "CLEARED").length;
  const totalNotCleared = students.filter((s) => !s.clearance || s.clearance.status === "NOT_CLEARED").length;

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Clearance Management</h1>
          <p className="text-gray-500 mt-1">Verify student clearances</p>
        </div>
        <a href="/api/clearance/export" target="_blank" rel="noopener noreferrer">
          <Button variant="secondary">Export CSV</Button>
        </a>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-6">
        <Card>
          <p className="text-sm text-gray-500">Total Students</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{students.length}</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-500">Cleared</p>
          <p className="text-3xl font-bold text-green-600 mt-1">{totalCleared}</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-500">Not Cleared</p>
          <p className="text-3xl font-bold text-red-600 mt-1">{totalNotCleared}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <Input
          label="Search by Student ID"
          placeholder="Enter student ID..."
          value={searchStudentId}
          onChange={(e) => setSearchStudentId(e.target.value)}
        />
        <Input
          label="Search by Name"
          placeholder="Enter first or last name..."
          value={searchName}
          onChange={(e) => setSearchName(e.target.value)}
        />
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500">Student ID</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500">Name</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500 hidden md:table-cell">Course</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500">Required Events</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500">Attended</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500 hidden sm:table-cell">Percentage</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500">Status</th>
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
                students.map((student) => {
                  const required = student.clearance?.totalRequiredEvents || 0;
                  const attended = student.clearance?.totalAttendedEvents || 0;
                  const percentage = required > 0 ? Math.round((attended / required) * 100) : 0;
                  const isCleared = student.clearance?.status === "CLEARED";

                  return (
                    <tr key={student.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-900">{student.studentId}</td>
                      <td className="py-2 px-2 sm:py-3 sm:px-4 text-gray-900">{student.firstName} {student.lastName}</td>
                      <td className="py-2 px-2 sm:py-3 sm:px-4 text-gray-600 hidden md:table-cell">{student.course || "-"}</td>
                      <td className="py-2 px-2 sm:py-3 sm:px-4">{required}</td>
                      <td className="py-2 px-2 sm:py-3 sm:px-4">{attended}</td>
                      <td className="py-2 px-2 sm:py-3 sm:px-4 hidden sm:table-cell">{percentage}%</td>
                      <td className="py-2 px-2 sm:py-3 sm:px-4">
                        <Badge variant={isCleared ? "success" : "danger"}>
                          {isCleared ? "CLEARED" : "NOT CLEARED"}
                        </Badge>
                      </td>
                      <td className="py-2 px-2 sm:py-3 sm:px-4">
                        <Button size="sm" variant="ghost" onClick={() => handleViewDetails(student)}>
                          Details
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal isOpen={!!selectedStudent} onClose={() => setSelectedStudent(null)} title="Clearance Details">
        {selectedStudent && (
          <div className="space-y-6">
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="text-sm font-medium text-gray-500 mb-2">Student Information</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-500">Name</p>
                  <p className="text-sm font-medium text-gray-900">{selectedStudent.firstName} {selectedStudent.lastName}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Student ID</p>
                  <p className="text-sm font-medium text-gray-900">{selectedStudent.studentId}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Course</p>
                  <p className="text-sm text-gray-900">{selectedStudent.course || "-"}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Year Level</p>
                  <p className="text-sm text-gray-900">{selectedStudent.yearLevel || "-"}</p>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="text-sm font-medium text-gray-500 mb-2">Clearance Summary</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-500">Required Events</p>
                  <p className="text-2xl font-bold text-gray-900">{selectedStudent.clearance?.totalRequiredEvents || 0}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Attended Events</p>
                  <p className="text-2xl font-bold text-gray-900">{selectedStudent.clearance?.totalAttendedEvents || 0}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Missing Events</p>
                  <p className="text-2xl font-bold text-red-600">
                    {Math.max(0, (selectedStudent.clearance?.totalRequiredEvents || 0) - (selectedStudent.clearance?.totalAttendedEvents || 0))}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Attendance Rate</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {selectedStudent.clearance && selectedStudent.clearance.totalRequiredEvents > 0
                      ? Math.round((selectedStudent.clearance.totalAttendedEvents / selectedStudent.clearance.totalRequiredEvents) * 100)
                      : 0}%
                  </p>
                </div>
              </div>
            </div>

            <div className="text-center">
              {selectedStudent.clearance?.status === "CLEARED" ? (
                <Badge variant="success" >CLEARED</Badge>
              ) : (
                <Badge variant="danger">NOT CLEARED</Badge>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
