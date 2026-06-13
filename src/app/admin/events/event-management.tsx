"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { eventSchema, EventInput } from "@/lib/validations";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

type EventWithCount = {
  id: number;
  title: string;
  description: string | null;
  eventDate: string;
  attendanceOpen: string;
  attendanceClose: string;
  qrCodeToken: string;
  requiredForClearance: boolean;
  createdAt: string;
  _count: { attendance: number };
};

export default function EventManagement({ events: initialEvents }: { events: EventWithCount[] }) {
  const router = useRouter();
  const [events, setEvents] = useState(initialEvents);
  const [showCreate, setShowCreate] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventWithCount | null>(null);
  const [showQR, setShowQR] = useState<EventWithCount | null>(null);
const [qrBaseUrl, setQrBaseUrl] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const form = useForm<EventInput>({
    resolver: zodResolver(eventSchema),
    defaultValues: { requiredForClearance: false },
  });

  const editForm = useForm<EventInput>({
    resolver: zodResolver(eventSchema),
  });

  const resetForm = () => {
    form.reset({ title: "", description: "", eventDate: "", attendanceOpen: "", attendanceClose: "", requiredForClearance: false });
  };

  const handleCreate = async (data: EventInput) => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create event");
      setMessage({ type: "success", text: "Event created successfully" });
      setShowCreate(false);
      resetForm();
      router.refresh();
    } catch {
      setMessage({ type: "error", text: "Failed to create event" });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async (data: EventInput) => {
    if (!editingEvent) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/events/${editingEvent.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to update event");
      setMessage({ type: "success", text: "Event updated successfully" });
      setEditingEvent(null);
      router.refresh();
    } catch {
      setMessage({ type: "error", text: "Failed to update event" });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this event?")) return;
    try {
      const res = await fetch(`/api/admin/events/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete event");
      setMessage({ type: "success", text: "Event deleted successfully" });
      setEvents(events.filter((e) => e.id !== id));
      router.refresh();
    } catch {
      setMessage({ type: "error", text: "Failed to delete event" });
    }
  };

  const openEdit = (event: EventWithCount) => {
    setEditingEvent(event);
    editForm.reset({
      title: event.title,
      description: event.description || "",
      eventDate: event.eventDate.slice(0, 16),
      attendanceOpen: event.attendanceOpen.slice(0, 16),
      attendanceClose: event.attendanceClose.slice(0, 16),
      requiredForClearance: event.requiredForClearance,
    });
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

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Event Management</h1>
          <p className="text-gray-500 mt-1">Create, edit, and manage events</p>
        </div>
        <Button onClick={() => setShowCreate(true)}>+ Create Event</Button>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500">Title</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500">Date</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500 hidden md:table-cell">Attendance Window</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500 hidden sm:table-cell">Attendees</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500 hidden sm:table-cell">Clearance</th>
                <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-500">
                    No events yet. Create your first event to get started.
                  </td>
                </tr>
              ) : (
                events.map((event) => (
                  <tr key={event.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-900">{event.title}</td>
                    <td className="py-2 px-2 sm:py-3 sm:px-4 text-gray-600">{formatDateTime(event.eventDate)}</td>
                    <td className="py-2 px-2 sm:py-3 sm:px-4 text-gray-600 hidden md:table-cell">
                      {formatDateTime(event.attendanceOpen)} - {formatDateTime(event.attendanceClose)}
                    </td>
                    <td className="py-2 px-2 sm:py-3 sm:px-4 hidden sm:table-cell">{event._count.attendance}</td>
                    <td className="py-2 px-2 sm:py-3 sm:px-4 hidden sm:table-cell">
                      {event.requiredForClearance ? <Badge variant="success">Required</Badge> : <Badge variant="info">Optional</Badge>}
                    </td>
                    <td className="py-2 px-2 sm:py-3 sm:px-4">
                      <div className="flex gap-1 sm:gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setShowQR(event)} className="p-1.5 sm:px-3 sm:py-1.5">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V4zM3 16a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H4a1 1 0 01-1-1v-4zm10-1h4v4h-4v-4zm3-3h2v2h-2v-2zm-5 0h2v2h-2v-2zm3-3h2v2h-2v-2z" /></svg>
                          <span className="hidden sm:inline sm:ml-1.5">QR</span>
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => openEdit(event)} className="p-1.5 sm:px-3 sm:py-1.5">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                          <span className="hidden sm:inline sm:ml-1.5">Edit</span>
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => handleDelete(event.id)} className="p-1.5 sm:px-3 sm:py-1.5">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                          <span className="hidden sm:inline sm:ml-1.5">Delete</span>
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

      <Modal isOpen={showCreate} onClose={() => { setShowCreate(false); resetForm(); }} title="Create Event">
        <form onSubmit={form.handleSubmit(handleCreate)} className="space-y-4">
          <Input label="Title" {...form.register("title")} error={form.formState.errors.title?.message} />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea {...form.register("description")} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" rows={3} />
          </div>
          <Input label="Event Date & Time" type="datetime-local" {...form.register("eventDate")} error={form.formState.errors.eventDate?.message} />
          <Input label="Attendance Open" type="datetime-local" {...form.register("attendanceOpen")} error={form.formState.errors.attendanceOpen?.message} />
          <Input label="Attendance Close" type="datetime-local" {...form.register("attendanceClose")} error={form.formState.errors.attendanceClose?.message} />
          <label className="flex items-center gap-2">
            <input type="checkbox" {...form.register("requiredForClearance")} className="rounded border-gray-300" />
            <span className="text-sm text-gray-700">Required for Clearance</span>
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => { setShowCreate(false); resetForm(); }}>Cancel</Button>
            <Button type="submit" loading={loading}>Create Event</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={!!editingEvent} onClose={() => setEditingEvent(null)} title="Edit Event">
        <form onSubmit={editForm.handleSubmit(handleEdit)} className="space-y-4">
          <Input label="Title" {...editForm.register("title")} error={editForm.formState.errors.title?.message} />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea {...editForm.register("description")} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" rows={3} />
          </div>
          <Input label="Event Date & Time" type="datetime-local" {...editForm.register("eventDate")} />
          <Input label="Attendance Open" type="datetime-local" {...editForm.register("attendanceOpen")} />
          <Input label="Attendance Close" type="datetime-local" {...editForm.register("attendanceClose")} />
          <label className="flex items-center gap-2">
            <input type="checkbox" {...editForm.register("requiredForClearance")} className="rounded border-gray-300" />
            <span className="text-sm text-gray-700">Required for Clearance</span>
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setEditingEvent(null)}>Cancel</Button>
            <Button type="submit" loading={loading}>Update Event</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={!!showQR} onClose={() => { setShowQR(null); setQrBaseUrl(""); }} title="Event QR Code">
        {showQR && (
          <div className="text-center space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 text-left mb-1">Base URL</label>
              <input
                type="text"
                value={qrBaseUrl || (typeof window !== "undefined" ? (process.env.NEXT_PUBLIC_APP_URL || window.location.origin) : "")}
                onChange={(e) => setQrBaseUrl(e.target.value)}
                className="block w-full rounded-lg border border-gray-300 px-3 py-1.5 text-xs shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600"
                placeholder="https://your-domain.com"
              />
            </div>
            <div className="bg-white p-4 inline-block rounded-lg border border-gray-200">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(
                  `${qrBaseUrl || (typeof window !== "undefined" ? (process.env.NEXT_PUBLIC_APP_URL || window.location.origin) : "")}/attendance/${showQR.qrCodeToken}`
                )}`}
                alt="QR Code"
                className="mx-auto"
              />
            </div>
            <p className="text-sm font-medium text-gray-900">{showQR.title}</p>
            <p className="text-xs text-gray-500 break-all">
              {`${qrBaseUrl || (typeof window !== "undefined" ? (process.env.NEXT_PUBLIC_APP_URL || window.location.origin) : "")}/attendance/${showQR.qrCodeToken}`}
            </p>
            <div className="flex justify-center gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  navigator.clipboard.writeText(
                    `${qrBaseUrl || (typeof window !== "undefined" ? (process.env.NEXT_PUBLIC_APP_URL || window.location.origin) : "")}/attendance/${showQR.qrCodeToken}`
                  );
                }}
              >
                Copy Link
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
