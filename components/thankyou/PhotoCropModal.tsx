"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";

type PhotoCropModalProps = {
  imageSrc: string;
  targetAspect: number;
  onCancel: () => void;
  onApply: (croppedDataUrl: string) => void;
};

/**
 * WhatsApp-style interactive photo crop modal that lets users drag and zoom
 * anywhere on the full image to choose the exact crop inside the target frame.
 */
export default function PhotoCropModal({
  imageSrc,
  targetAspect,
  onCancel,
  onApply,
}: PhotoCropModalProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  const [stageSize, setStageSize] = useState({ w: 320, h: 360 });
  const [natSize, setNatSize] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isApplying, setIsApplying] = useState(false);

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(
    new Map()
  );
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ w: rect.width, h: rect.height });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { frameW, frameH } = useMemo(() => {
    const pad = 28;
    const availW = Math.max(160, stageSize.w - pad);
    const availH = Math.max(160, stageSize.h - pad);

    if (availW / availH > targetAspect) {
      return { frameW: availH * targetAspect, frameH: availH };
    }
    return { frameW: availW, frameH: availW / targetAspect };
  }, [stageSize, targetAspect]);

  const baseScale = useMemo(() => {
    if (!natSize) return 1;
    return Math.max(frameW / natSize.w, frameH / natSize.h);
  }, [natSize, frameW, frameH]);

  const clampOffset = useCallback(
    (x: number, y: number, nextZoom: number) => {
      if (!natSize) return { x: 0, y: 0 };
      const currentScale = baseScale * nextZoom;
      const maxX = Math.max(0, (natSize.w * currentScale - frameW) / 2);
      const maxY = Math.max(0, (natSize.h * currentScale - frameH) / 2);
      return {
        x: Math.min(maxX, Math.max(-maxX, x)),
        y: Math.min(maxY, Math.max(-maxY, y)),
      };
    },
    [natSize, baseScale, frameW, frameH]
  );

  const handleZoomChange = (nextZoom: number) => {
    const clampedZoom = Math.min(3, Math.max(1, nextZoom));
    setZoom(clampedZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, clampedZoom));
  };

  const handleReset = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartRef.current = { dist, zoom };
    } else {
      pinchStartRef.current = null;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const prevPoint = activePointersRef.current.get(e.pointerId);
    if (!prevPoint) return;

    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinchStartRef.current.dist > 0) {
        const nextZoom = Math.min(
          3,
          Math.max(
            1,
            pinchStartRef.current.zoom * (dist / pinchStartRef.current.dist)
          )
        );
        setZoom(nextZoom);
        setOffset((prev) => clampOffset(prev.x, prev.y, nextZoom));
      }
      return;
    }

    if (activePointersRef.current.size === 1) {
      const dx = e.clientX - prevPoint.x;
      const dy = e.clientY - prevPoint.y;
      setOffset((prev) => clampOffset(prev.x + dx, prev.y + dy, zoom));
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
  };

  const handleApplyCrop = () => {
    const imgEl = imgRef.current;
    if (!imgEl || !natSize || isApplying) return;

    setIsApplying(true);
    try {
      const currentScale = baseScale * zoom;
      const sw = Math.min(natSize.w, frameW / currentScale);
      const sh = Math.min(natSize.h, frameH / currentScale);
      const rawSx = natSize.w / 2 - (frameW / 2 + offset.x) / currentScale;
      const rawSy = natSize.h / 2 - (frameH / 2 + offset.y) / currentScale;
      const sx = Math.max(0, Math.min(natSize.w - sw, rawSx));
      const sy = Math.max(0, Math.min(natSize.h - sh, rawSy));

      const outW = Math.min(2000, Math.max(1000, Math.round(sw)));
      const outH = Math.max(1, Math.round(outW / targetAspect));

      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        onApply(imageSrc);
        return;
      }

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, outW, outH);
      ctx.drawImage(imgEl, sx, sy, sw, sh, 0, 0, outW, outH);

      onApply(canvas.toDataURL("image/jpeg", 0.94));
    } finally {
      setIsApplying(false);
    }
  };

  const displayW = natSize ? natSize.w * baseScale * zoom : frameW;
  const displayH = natSize ? natSize.h * baseScale * zoom : frameH;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex flex-col justify-between p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Adjust and crop photo"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between text-white max-w-2xl w-full mx-auto">
        <div>
          <h2 className="text-base sm:text-lg font-medium">
            Adjust &amp; Crop Photo
          </h2>
          <p className="text-xs text-white/65">
            Drag to position &bull; Pinch or use slider to zoom
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="p-2 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition cursor-pointer"
          aria-label="Close cropper"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Interactive Crop Stage */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUpOrCancel}
        onPointerCancel={handlePointerUpOrCancel}
        className="flex-1 min-h-[260px] w-full max-w-2xl mx-auto my-3 relative flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing touch-none select-none rounded-lg"
      >
        <div
          className="relative"
          style={{ width: frameW, height: frameH }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imgRef}
            src={imageSrc}
            alt="Crop preview"
            draggable={false}
            onLoad={(e) => {
              const el = e.currentTarget;
              setNatSize({ w: el.naturalWidth, h: el.naturalHeight });
              setOffset({ x: 0, y: 0 });
              setZoom(1);
            }}
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              width: displayW,
              height: displayH,
              maxWidth: "none",
              maxHeight: "none",
              transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
            }}
            className="pointer-events-none select-none"
          />

          {/* Darkened outer mask + WhatsApp-style 3x3 crop grid */}
          <div
            className="absolute inset-0 pointer-events-none border-2 border-white/95"
            style={{ boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.68)" }}
          >
            <div className="w-full h-full grid grid-cols-3 grid-rows-3">
              {Array.from({ length: 9 }).map((_, idx) => (
                <div key={idx} className="border border-white/25" />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="max-w-md w-full mx-auto space-y-4">
        <div className="flex items-center gap-3 bg-white/10 rounded-full px-4 py-2 text-white">
          <button
            type="button"
            onClick={() => handleZoomChange(zoom - 0.15)}
            className="p-1 hover:bg-white/15 rounded-full transition cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <input
            type="range"
            min={1}
            max={3}
            step={0.02}
            value={zoom}
            onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
            aria-label="Zoom level"
            className="flex-1 accent-[#b08d57] cursor-pointer"
          />
          <button
            type="button"
            onClick={() => handleZoomChange(zoom + 0.15)}
            className="p-1 hover:bg-white/15 rounded-full transition cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="p-1 hover:bg-white/15 rounded-full transition cursor-pointer text-white/80 hover:text-white"
            title="Reset crop"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            className="flex-1 rounded-full border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleApplyCrop}
            disabled={!natSize || isApplying}
            className="flex-1 rounded-full bg-[#b08d57] hover:bg-[#9a7847] text-white cursor-pointer"
          >
            <Check className="w-4 h-4 mr-1.5" />
            {isApplying ? "Applying..." : "Apply Crop"}
          </Button>
        </div>
      </div>
    </div>
  );
}
