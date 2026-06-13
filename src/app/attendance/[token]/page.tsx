"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import { useSession, signIn } from "next-auth/react";
import Button from "@/components/ui/button";
import { Camera } from "@/components/camera";
import { Card } from "@/components/ui/card";

export default function AttendancePage() {
  const params = useParams();
  const token = params.token as string;
  const { data: session, status: authStatus } = useSession();

  const [event, setEvent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);

  useEffect(() => {
    validateEvent();
  }, [token]);

  const validateEvent = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/attendance/validate?token=${token}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Invalid attendance link");
        return;
      }

      setEvent(data.event);
      if (data.alreadySubmitted) {
        setAlreadySubmitted(true);
      }
    } catch {
      setError("Failed to validate attendance link");
    } finally {
      setLoading(false);
    }
  };

  const handleCapture = useCallback(async (blob: Blob) => {
    if (!event) return;
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("file", blob, "selfie.jpg");

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!uploadRes.ok) throw new Error("Failed to upload photo");
      const { url } = await uploadRes.json();

      const attendRes = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: event.id, selfieUrl: url }),
      });

      if (!attendRes.ok) {
        const err = await attendRes.json();
        throw new Error(err.error || "Failed to record attendance");
      }

      setSuccess(true);
      setShowCamera(false);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }, [event]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto" />
          <p className="mt-4 text-gray-600">Validating attendance link...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center">
          <div className="text-4xl mb-4">❌</div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Attendance Error</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <Button onClick={() => window.location.href = "/"} className="w-full sm:w-auto min-h-[44px]">Go Home</Button>
        </Card>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center">
          <div className="text-4xl mb-4">✅</div>
          <h2 className="text-xl font-bold text-green-600 mb-2">Attendance Recorded!</h2>
          <p className="text-gray-600 mb-2">
            Your attendance for <strong>{event?.title}</strong> has been recorded successfully.
          </p>
          <p className="text-gray-500 text-sm mb-6">
            Your selfie has been submitted as proof of attendance.
          </p>
          <Button onClick={() => window.location.href = "/student"} className="w-full sm:w-auto min-h-[44px]">Go to Dashboard</Button>
        </Card>
      </div>
    );
  }

  if (alreadySubmitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center">
          <div className="text-4xl mb-4">ℹ️</div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Already Submitted</h2>
          <p className="text-gray-600 mb-2">
            You have already submitted attendance for <strong>{event?.title}</strong>.
          </p>
          <p className="text-gray-500 text-sm mb-6">Each student can only submit once per event.</p>
          <Button onClick={() => window.location.href = "/student"} className="w-full sm:w-auto min-h-[44px]">Go to Dashboard</Button>
        </Card>
      </div>
    );
  }

  if (authStatus === "loading") {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center">
          <div className="text-4xl mb-4">🔐</div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Login Required</h2>
          <p className="text-gray-600 mb-2">
            Please sign in with your student account to record attendance for:
          </p>
          <p className="font-semibold text-gray-900 mb-6">{event?.title}</p>
          <Button onClick={() => signIn()} className="w-full sm:w-auto min-h-[44px]">Sign In</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-lg px-4 sm:px-6">
        {!showCamera ? (
          <div className="text-center">
            <div className="text-4xl mb-4">📸</div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">{event?.title}</h2>
            <p className="text-gray-600 mb-2">
              Take a selfie to record your attendance for this event.
            </p>
            <p className="text-sm text-gray-500 mb-6">
              Your photo will be used as proof of attendance.
            </p>

            <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left text-sm text-gray-600">
              <p><strong>Event:</strong> {event?.title}</p>
              <p><strong>Date:</strong> {event?.eventDate ? new Date(event.eventDate).toLocaleDateString() : ""}</p>
              <p><strong>Student:</strong> {session.user.name || session.user.email}</p>
            </div>

            <Button onClick={() => setShowCamera(true)} loading={submitting} className="w-full sm:w-auto text-base min-h-[44px]">
              Open Camera
            </Button>
          </div>
        ) : (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 text-center">Take a Selfie</h3>
            <Camera
              onCapture={handleCapture}
              onClose={() => setShowCamera(false)}
            />
            {submitting && (
              <div className="text-center mt-4">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto" />
                <p className="mt-2 text-sm text-gray-500">Submitting attendance...</p>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
