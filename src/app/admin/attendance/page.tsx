"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import { formatDateTime } from "@/lib/utils";

interface AttendanceRecord {
  id: number;
  selfiePhoto: string;
  submittedAt: string;
  status: string;
  user: { firstName: string; lastName: string; studentId: string; course: string | null; yearLevel: string | null };
  event: { title: string; eventDate: string };
}

interface EventOption {
  id: number;
  title: string;
}

export default function AdminAttendancePage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [events, setEvents] = useState<EventOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterEvent, setFilterEvent] = useState("");
  const [filterCourse, setFilterCourse] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [page, setPage] = useState(1);
  const [reviewRecord, setReviewRecord] = useState<AttendanceRecord | null>(null);
  const [updating, setUpdating] = useState(false);
  const pageSize = 20;

  useEffect(() => {
    fetch("/api/admin/events")
      .then((r) => r.json())
      .then(setEvents)
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterEvent) params.set("eventId", filterEvent);
    if (filterCourse) params.set("course", filterCourse);
    if (filterYear) params.set("yearLevel", filterYear);
    fetch(`/api/attendance?${params}`)
      .then((r) => r.json())
      .then(setRecords)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [filterEvent, filterCourse, filterYear]);

  const handleStatusUpdate = async (id: number, newStatus: string) => {
    setUpdating(true);
    try {
      const res = await fetch(`/api/admin/attendance/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error("Failed to update");
      setRecords((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: newStatus } : r))
      );
      if (reviewRecord?.id === id) {
        setReviewRecord({ ...reviewRecord, status: newStatus });
      }
    } catch {
      alert("Failed to update attendance status");
    } finally {
      setUpdating(false);
    }
  };

  const filtered = records.filter((r) => {
    if (filterCourse && r.user.course !== filterCourse) return false;
    if (filterYear && r.user.yearLevel !== filterYear) return false;
    return true;
  });

  const paginated = filtered.slice(0, page * pageSize);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Attendance Records</h1>
        <p className="text-gray-500 mt-1">Review selfies and verify attendance</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Event</label>
          <select
            value={filterEvent}
            onChange={(e) => setFilterEvent(e.target.value)}
            className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Events</option>
            {events.map((e) => (
              <option key={e.id} value={e.id}>{e.title}</option>
            ))}
          </select>
        </div>
        <Input label="Filter by Course" placeholder="e.g. BSIT" value={filterCourse} onChange={(e) => setFilterCourse(e.target.value)} />
        <Input label="Filter by Year Level" placeholder="e.g. 3rd Year" value={filterYear} onChange={(e) => setFilterYear(e.target.value)} />
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500">Student</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500">ID</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500 hidden sm:table-cell">Course</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500">Event</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500 hidden sm:table-cell">Date</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500">Status</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500">Review</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-500">Loading...</td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-500">No attendance records found</td>
                </tr>
              ) : (
                paginated.map((record) => (
                  <tr key={record.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-900">{record.user.firstName} {record.user.lastName}</td>
                    <td className="py-2 px-2 sm:py-3 sm:px-4 text-gray-600">{record.user.studentId}</td>
                    <td className="py-2 px-2 sm:py-3 sm:px-4 text-gray-600 hidden sm:table-cell">{record.user.course || "-"}</td>
                    <td className="py-2 px-2 sm:py-3 sm:px-4 text-gray-900">{record.event.title}</td>
                    <td className="py-2 px-2 sm:py-3 sm:px-4 text-gray-600 hidden sm:table-cell">{formatDateTime(record.submittedAt)}</td>
                    <td className="py-2 px-2 sm:py-3 sm:px-4">
                      <Badge variant={record.status === "VERIFIED" ? "success" : "warning"}>{record.status}</Badge>
                    </td>
                    <td className="py-2 px-2 sm:py-3 sm:px-4">
                      <Button size="sm" variant="ghost" onClick={() => setReviewRecord(record)}>
                        Review
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {filtered.length > pageSize && (
          <div className="px-4 py-3 border-t border-gray-200 text-center">
            <button
              onClick={() => setPage((p) => p + 1)}
              className="text-sm text-blue-600 hover:text-blue-800 font-medium"
            >
              Load More ({filtered.length - paginated.length} remaining)
            </button>
          </div>
        )}
      </Card>

      <Modal isOpen={!!reviewRecord} onClose={() => setReviewRecord(null)} title="Review Selfie">
        {reviewRecord && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-500 text-xs">Student</p>
                <p className="font-medium">{reviewRecord.user.firstName} {reviewRecord.user.lastName}</p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">Student ID</p>
                <p className="font-medium">{reviewRecord.user.studentId}</p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">Event</p>
                <p className="font-medium">{reviewRecord.event.title}</p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">Submitted</p>
                <p className="font-medium">{formatDateTime(reviewRecord.submittedAt)}</p>
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Selfie Photo</p>
              <div className="bg-gray-100 rounded-lg overflow-hidden">
                <img
                  src={reviewRecord.selfiePhoto}
                  alt="Attendance selfie"
                  className="w-full max-h-96 object-contain mx-auto"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-gray-200">
              <div>
                <p className="text-sm text-gray-500">Current Status</p>
                <Badge variant={reviewRecord.status === "VERIFIED" ? "success" : "warning"}>
                  {reviewRecord.status}
                </Badge>
              </div>
              <div className="flex gap-3">
                {reviewRecord.status !== "VERIFIED" && (
                  <Button
                    onClick={() => handleStatusUpdate(reviewRecord.id, "VERIFIED")}
                    loading={updating}
                    variant="primary"
                  >
                    Verify Attendance
                  </Button>
                )}
                {reviewRecord.status !== "PENDING" && (
                  <Button
                    onClick={() => handleStatusUpdate(reviewRecord.id, "PENDING")}
                    loading={updating}
                    variant="danger"
                  >
                    Mark as Pending
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
