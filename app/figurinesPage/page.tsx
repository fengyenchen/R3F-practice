"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, RotateCcw, Video } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import Figurines from "./Figurines";

// ============================================================
// Figurines Data
// ============================================================

const figurines = [
  {
    id: "white-fox",
    name: "WHITE FOX",
    type: "Character Model",
    software: "Blender",
    year: "2026",
    modelPath: "/figurines_fox.glb",
  },
  {
    id: "wild-boar",
    name: "WILD BOAR",
    type: "Character Model",
    software: "Blender",
    year: "2026",
    modelPath: "/figurines_boar.glb",
  },
];

// ============================================================
// Page
// ============================================================

export default function FigurePage() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [autoRotate, setAutoRotate] = useState(false);
  const [isRecording, setIsRecording] = useState(false);

  // R3F 原本的 Canvas
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // 錄影用的合成 Canvas
  const recordingCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordingAnimationRef = useRef<number | null>(null);
  const recordingStreamRef = useRef<MediaStream | null>(null);

  const currentFigure = figurines[currentIndex];

  // ========================================================
  // Previous
  // ========================================================

  const previousFigure = () => {
    setCurrentIndex((current) =>
      current === 0 ? figurines.length - 1 : current - 1,
    );
    setAutoRotate(false);
  };

  // ========================================================
  // Next
  // ========================================================

  const nextFigure = () => {
    setCurrentIndex((current) =>
      current === figurines.length - 1 ? 0 : current + 1,
    );
    setAutoRotate(false);
  };

  // ========================================================
  // Draw Recording Canvas
  // ========================================================

  const drawRecordingFrame = useCallback(() => {
    const sourceCanvas = canvasRef.current;
    const recordingCanvas = recordingCanvasRef.current;

    if (!sourceCanvas || !recordingCanvas) {
      return;
    }

    const ctx = recordingCanvas.getContext("2d");
    if (!ctx) {
      return;
    }

    const width = recordingCanvas.width;
    const height = recordingCanvas.height;

    // Background (跟網頁的 #f3f1eb 一樣)
    ctx.fillStyle = "#f3f1eb";
    ctx.fillRect(0, 0, width, height);

    // R3F Canvas
    ctx.drawImage(sourceCanvas, 0, 0, width, height);

    // Continue drawing
    recordingAnimationRef.current = requestAnimationFrame(drawRecordingFrame);
  }, [currentFigure]);

  // ========================================================
  // Stop Recording
  // ========================================================

  const stopRecording = useCallback(() => {
    if (recordingAnimationRef.current !== null) {
      cancelAnimationFrame(recordingAnimationRef.current);
      recordingAnimationRef.current = null;
    }

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }

    mediaRecorderRef.current = null;
    setIsRecording(false);
    setAutoRotate(false);
  }, []);

  // ========================================================
  // Start 360 Recording
  // ========================================================

  const start360Recording = () => {
    if (isRecording) {
      return;
    }

    const sourceCanvas = canvasRef.current;
    const recordingCanvas = recordingCanvasRef.current;

    if (!sourceCanvas || !recordingCanvas) {
      console.error("Canvas not found.");
      return;
    }

    // Recording Resolution (CSS 尺寸避免 DPR=2 導致輸出過大)
    const rect = sourceCanvas.getBoundingClientRect();
    recordingCanvas.width = Math.round(rect.width);
    recordingCanvas.height = Math.round(rect.height);

    drawRecordingFrame();

    // Capture composited Canvas
    const stream = recordingCanvas.captureStream(60);
    recordingStreamRef.current = stream;

    // Codec
    const supportedMimeType = MediaRecorder.isTypeSupported(
      "video/webm;codecs=vp9",
    )
      ? "video/webm;codecs=vp9"
      : MediaRecorder.isTypeSupported("video/webm;codecs=vp8")
        ? "video/webm;codecs=vp8"
        : "video/webm";

    // MediaRecorder
    const recorder = new MediaRecorder(stream, {
      mimeType: supportedMimeType,
      videoBitsPerSecond: 25_000_000,
    });

    recordedChunksRef.current = [];

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        recordedChunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      const blob = new Blob(recordedChunksRef.current, {
        type: supportedMimeType,
      });

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");

      anchor.href = url;
      anchor.download = `${currentFigure.id}-360-${Date.now()}.webm`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      recordingStreamRef.current?.getTracks().forEach((track) => track.stop());
      recordingStreamRef.current = null;

      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);
    };

    recorder.start(100);
    mediaRecorderRef.current = recorder;

    setAutoRotate(false);
    setIsRecording(true);
  };

  // ========================================================
  // 360 Finished
  // ========================================================

  const handle360Complete = useCallback(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        stopRecording();
      });
    });
  }, [stopRecording]);

  // ========================================================
  // Render
  // ========================================================

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#f3f1eb] text-[#171717]">
      {/* R3F VIEWER */}
      <Figurines
        key={currentFigure.id}
        modelPath={currentFigure.modelPath}
        autoRotate={autoRotate}
        canvasRef={canvasRef}
        isRecording={isRecording}
        on360Complete={handle360Complete}
      />

      {/* HIDDEN RECORDING CANVAS */}
      <canvas
        ref={recordingCanvasRef}
        className="pointer-events-none fixed -z-50 opacity-0"
      />

      {/* MODEL INFORMATION */}
      <div className="pointer-events-none absolute bottom-6 left-6 z-10 md:bottom-10 md:left-10">
        <div className="mb-2 text-[10px] uppercase tracking-[0.18em] opacity-40 md:text-xs">
          {currentFigure.type}
        </div>
        <h1 className="text-2xl font-medium tracking-[-0.035em] md:text-4xl">
          {currentFigure.name}
        </h1>
        <div className="mt-2 flex gap-2 text-xs opacity-45">
          <span>{currentFigure.software}</span>
          <span>·</span>
          <span>{currentFigure.year}</span>
        </div>
      </div>

      {/* NORMAL UI */}
      {!isRecording && (
        <>
          {/* Back */}
          <div className="absolute left-6 top-6 z-10 md:left-10 md:top-10">
            <Link
              href="/"
              className="group flex items-center gap-2 text-xs uppercase tracking-[0.14em] transition-opacity hover:opacity-50"
            >
              <ChevronLeft
                size={15}
                strokeWidth={1.5}
                className="transition-transform group-hover:-translate-x-1"
              />
              Back
            </Link>
          </div>

          {/* Counter */}
          <div className="absolute right-6 top-6 z-10 text-xs tracking-[0.16em] md:right-10 md:top-10">
            {String(currentIndex + 1).padStart(2, "0")}
            <span className="mx-2 opacity-30">/</span>
            {String(figurines.length).padStart(2, "0")}
          </div>

          {/* Previous */}
          <button
            type="button"
            onClick={previousFigure}
            aria-label="Previous figurine"
            className="absolute left-5 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-black/10 bg-white/30 backdrop-blur-sm transition hover:bg-white/70 md:left-10"
          >
            <ChevronLeft size={18} strokeWidth={1.3} />
          </button>

          {/* Next */}
          <button
            type="button"
            onClick={nextFigure}
            aria-label="Next figurine"
            className="absolute right-5 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-black/10 bg-white/30 backdrop-blur-sm transition hover:bg-white/70 md:right-10"
          >
            <ChevronRight size={18} strokeWidth={1.3} />
          </button>

          {/* Controls */}
          <div className="absolute bottom-6 right-6 z-10 flex gap-2 md:bottom-10 md:right-10">
            {/* Rotate */}
            <button
              type="button"
              onClick={() => setAutoRotate((current) => !current)}
              className={`flex h-10 cursor-pointer items-center gap-2 rounded-full border px-4 text-xs uppercase tracking-[0.08em] transition ${
                autoRotate
                  ? "border-black bg-black text-white"
                  : "border-black/10 bg-white/30 hover:bg-white/70"
              }`}
            >
              <RotateCcw size={13} strokeWidth={1.5} />
              <span className="hidden md:inline">Rotate</span>
            </button>

            {/* 360 Rec */}
            <button
              type="button"
              onClick={start360Recording}
              className="flex h-10 cursor-pointer items-center gap-2 rounded-full bg-black px-4 text-xs uppercase tracking-[0.08em] text-white transition hover:bg-black/75"
            >
              <Video size={13} strokeWidth={1.5} />
              <span className="hidden md:inline">Rec</span>
            </button>
          </div>

          {/* Interaction hint */}
          <div className="pointer-events-none absolute bottom-11 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap text-[10px] uppercase tracking-[0.15em] opacity-25 md:block">
            Drag to rotate · Scroll to zoom
          </div>
        </>
      )}

      {/* RECORDING STATUS */}
      {isRecording && (
        <div className="pointer-events-none absolute bottom-6 right-6 z-20 flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] md:bottom-10 md:right-10">
          <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
          Recording
        </div>
      )}
    </main>
  );
}
