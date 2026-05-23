/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState, useEffect } from "react";
import { Camera, RefreshCw, X, AlertCircle, Upload } from "lucide-react";

interface CameraScannerProps {
  onCapture: (base64Data: string, mimeType: string) => void;
  onClose: () => void;
}

export function CameraScanner({ onCapture, onClose }: CameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("environment");
  const [isReady, setIsReady] = useState(false);

  // Initialize and request webcam stream
  useEffect(() => {
    let active = true;

    async function startCamera() {
      // Clean up previous streams first
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      setIsReady(false);
      setError(null);

      try {
        const constraints: MediaStreamConstraints = {
          video: {
            facingMode: facingMode,
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        };

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        
        if (active) {
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            // Native play
            videoRef.current.onloadedmetadata = () => {
              if (active) {
                videoRef.current?.play().then(() => {
                  setIsReady(true);
                }).catch((err) => {
                  console.error("Video play failed:", err);
                  setError("Could not play camera live feed. Tap to retry.");
                });
              }
            };
          }
        }
      } catch (err: any) {
        console.error("Camera access failed:", err);
        if (active) {
          if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
            setError("Camera access was denied. Please grant camera permissions or upload an image file instead.");
          } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
            setError("No camera was found on your device. Please upload an image file instead.");
          } else {
            setError(`Could not access camera: ${err.message || 'Unknown error'}`);
          }
        }
      }
    }

    startCamera();

    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, [facingMode]);

  // Flip the camera (front vs back)
  const toggleFacingMode = () => {
    setFacingMode((prev) => (prev === "user" ? "environment" : "user"));
  };

  // Capture the photo from live stream
  const captureSnapshot = () => {
    if (!videoRef.current || !isReady) return;

    try {
      const video = videoRef.current;
      const canvas = document.createElement("canvas");
      // Use actual video sizing for high resolutions
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;

      const context = canvas.getContext("2d");
      if (context) {
        // If front camera, mirror the image for natural user logic
        if (facingMode === "user") {
          context.translate(canvas.width, 0);
          context.scale(-1, 1);
        }
        
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Extract as JPEG with balanced quality
        const jpegUrl = canvas.toDataURL("image/jpeg", 0.85);
        const base64Data = jpegUrl.replace(/^data:image\/jpeg;base64,/, "");
        onCapture(base64Data, "image/jpeg");
      }
    } catch (err) {
      console.error("Snapshot capture failure:", err);
      setError("Failed to capture image snapshot. Please reload or use file upload.");
    }
  };

  // File picker fallback as a resilient design choice
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const reader = new FileReader();
    reader.onloadend = () => {
      const resultStr = reader.result as string;
      const base64Data = resultStr.split(",")[1];
      onCapture(base64Data, file.type || "image/jpeg");
    };
    reader.readAsDataURL(file);
  };

  return (
    <div id="camera_container" className="fixed inset-0 bg-neutral-950/95 z-50 flex flex-col justify-between p-4 md:p-6 animate-fade-in">
      {/* Header Bar */}
      <div className="flex justify-between items-center w-full max-w-lg mx-auto mb-2 text-white">
        <div>
          <h3 className="font-sans font-semibold text-lg tracking-tight">Camera Scanner</h3>
          <p className="text-neutral-400 text-xs">Align your plate or bowl inside the frame</p>
        </div>
        <button
          id="close_camera_btn"
          onClick={onClose}
          className="p-2 rounded-full hover:bg-neutral-800 transition text-neutral-300 hover:text-white"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      {/* Camera Live Feed Window */}
      <div className="relative flex-1 flex items-center justify-center w-full max-w-lg mx-auto bg-neutral-900 border border-neutral-800 rounded-3xl overflow-hidden aspect-[4/3] md:aspect-video my-2 shadow-2xl">
        {error ? (
          <div id="camera_error" className="p-6 text-center max-w-xs flex flex-col items-center">
            <AlertCircle className="w-12 h-12 text-amber-500 mb-4" />
            <p className="text-neutral-200 text-sm font-medium mb-4">{error}</p>
            <label className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs px-4 py-2.5 rounded-xl cursor-pointer transition shadow shadow-emerald-950">
              <Upload className="w-4 h-4" />
              Upload Meal Photo Instead
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover ${facingMode === "user" ? "scale-x-[-1]" : ""}`}
            />
            
            {/* Elegant HUD scanning target frame */}
            <div className="absolute inset-0 pointer-events-none border-2 border-transparent flex items-center justify-center">
              <div className="w-[70%] h-[70%] border-2 border-emerald-500/60 border-dashed rounded-2xl relative">
                {/* HUD bracket corners */}
                <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-emerald-400 rounded-tl-md"></div>
                <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-emerald-400 rounded-tr-md"></div>
                <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-emerald-400 rounded-bl-md"></div>
                <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-emerald-400 rounded-br-md"></div>
                
                {/* Decorative visual pulses */}
                <span className="absolute top-[10%] left-4 text-[10px] text-emerald-400/80 font-mono tracking-widest uppercase">AUTO DETECT</span>
                <span className="absolute bottom-[10%] right-4 text-[9px] text-neutral-400/60 font-mono">1080P ANALYZER</span>
              </div>
            </div>

            {!isReady && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-neutral-900/90 text-neutral-300">
                <RefreshCw className="w-8 h-8 animate-spin text-emerald-500 mb-2" />
                <p className="font-mono text-xs">COMMUNICATING FEED...</p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Control Triggers Bar */}
      <div className="flex flex-col gap-3 items-center w-full max-w-lg mx-auto py-2">
        <div className="flex items-center justify-center gap-12 w-full">
          {/* Flip camera control */}
          <button
            id="flip_camera_btn"
            onClick={toggleFacingMode}
            disabled={!!error}
            className={`p-3.5 rounded-full ${
              error ? "bg-neutral-900 text-neutral-600 cursor-not-allowed" : "bg-neutral-800 text-neutral-200 hover:bg-neutral-700 active:scale-95"
            } transition`}
            title="Switch front/back camera"
          >
            <RefreshCw className="w-5 h-5" />
          </button>

          {/* Trigger Capture Button */}
          <button
            id="shutter_btn"
            onClick={captureSnapshot}
            disabled={!isReady || !!error}
            className={`p-5 rounded-full transition-all duration-300 ${
              isReady && !error
                ? "bg-white text-black hover:scale-105 active:scale-90 border-4 border-emerald-500"
                : "bg-neutral-800 text-neutral-600 cursor-not-allowed border-4 border-neutral-900"
            }`}
            title="Scan Meal"
          >
            <Camera className="w-8 h-8" />
          </button>

          {/* Resilient File Upload in Control Bar */}
          <label
            id="camera_file_upload_label"
            className="p-3.5 rounded-full bg-neutral-800 text-neutral-200 hover:bg-neutral-700 active:scale-95 cursor-pointer transition flex items-center justify-center"
            title="Upload photo file instead"
          >
            <Upload className="w-5 h-5" />
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>
        
        <p className="text-[11px] text-neutral-500 text-center uppercase tracking-wider font-mono">
          Press shutter circle to analyze food
        </p>
      </div>
    </div>
  );
}
