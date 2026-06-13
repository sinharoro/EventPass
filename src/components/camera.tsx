"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import Button from "./ui/button";

interface CameraProps {
  onCapture: (blob: Blob) => void;
  onClose: () => void;
}

export function Camera({ onCapture, onClose }: CameraProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [captured, setCaptured] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const startCamera = useCallback(async () => {
    try {
      setLoading(true);
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = mediaStream;
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      setError("Unable to access camera. Please ensure camera permissions are granted.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    startCamera();
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, [startCamera]);

  const capturePhoto = useCallback(() => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
        setCaptured(dataUrl);
      }
    }
  }, []);

  const retake = useCallback(() => {
    setCaptured(null);
  }, []);

  const confirmPhoto = useCallback(async () => {
    if (captured) {
      const blob = await fetch(captured).then((r) => r.blob());
      onCapture(blob);
    }
  }, [captured, onCapture]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setStream(null);
    }
  }, []);

  const handleClose = useCallback(() => {
    stopCamera();
    onClose();
  }, [stopCamera, onClose]);

  if (error) {
    return (
      <div className="text-center p-8">
        <p className="text-red-600 mb-4">{error}</p>
        <Button variant="secondary" onClick={handleClose}>Close</Button>
      </div>
    );
  }

  if (loading && !stream) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative">
        {!captured ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full mx-auto rounded-lg bg-black"
          />
        ) : (
          <img src={captured} alt="Captured" className="w-full mx-auto rounded-lg" />
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>
      <div className="flex flex-col sm:flex-row justify-center gap-3">
        {!captured ? (
          <>
            <Button onClick={capturePhoto} disabled={!stream} className="w-full sm:w-auto min-h-[44px]">
              Take Selfie
            </Button>
            <Button variant="secondary" onClick={handleClose} className="w-full sm:w-auto min-h-[44px]">
              Cancel
            </Button>
          </>
        ) : (
          <>
            <Button onClick={confirmPhoto} className="w-full sm:w-auto min-h-[44px]">
              Confirm & Submit
            </Button>
            <Button variant="secondary" onClick={retake} className="w-full sm:w-auto min-h-[44px]">
              Retake
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
