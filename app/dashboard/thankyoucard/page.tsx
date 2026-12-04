"use client";

import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Check, Download, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

const emptySubscribe = () => () => {};

export default function ThankYouCardDashboardPage() {
  const qrUrl = useSyncExternalStore(
    emptySubscribe,
    () => `${window.location.origin}/thankyou`,
    () => ""
  );
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const qrSvgRef = useRef<SVGSVGElement>(null);
  const successTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (successTimeoutRef.current) {
        clearTimeout(successTimeoutRef.current);
      }
    };
  }, []);

  const handleDownloadQr = async () => {
    const svgElement = qrSvgRef.current;
    if (!svgElement || isDownloading) return;

    setIsDownloading(true);
    setDownloadError(null);

    let objectUrl: string | null = null;
    try {
      const svgMarkup = new XMLSerializer().serializeToString(svgElement);
      const svgBlob = new Blob([svgMarkup], {
        type: "image/svg+xml;charset=utf-8",
      });
      objectUrl = URL.createObjectURL(svgBlob);

      const pngDataUrl = await new Promise<string>((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const canvasSize = 1024;
          const padding = 80;
          const canvas = document.createElement("canvas");
          canvas.width = canvasSize;
          canvas.height = canvasSize;

          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("Canvas context unavailable"));
            return;
          }

          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvasSize, canvasSize);
          ctx.drawImage(
            img,
            padding,
            padding,
            canvasSize - padding * 2,
            canvasSize - padding * 2
          );

          resolve(canvas.toDataURL("image/png"));
        };
        img.onerror = () => reject(new Error("Failed to render QR code image"));
        img.src = objectUrl as string;
      });

      const link = document.createElement("a");
      link.download = "thank-you-card-qr.png";
      link.href = pngDataUrl;
      link.click();

      setDownloadSuccess(true);
      if (successTimeoutRef.current) {
        clearTimeout(successTimeoutRef.current);
      }
      successTimeoutRef.current = setTimeout(() => setDownloadSuccess(false), 3000);
    } catch {
      setDownloadError("Unable to download the QR code. Please try again.");
    } finally {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
      setIsDownloading(false);
    }
  };

  return (
    <div className="space-y-8 max-w-2xl">
      <section className="rounded-[1.75rem] border border-[#eadfce] bg-white p-8 shadow-sm">
        <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
          <div className="flex-1 space-y-4">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-[#b08d57]">
                Thank You Card Generator
              </p>
              <h2 className="mt-2 text-3xl font-semibold text-[#2f2a24]">
                Share with Guests
              </h2>
            </div>
            
            <p className="text-[#7a6755] leading-relaxed">
              Ask your guests to scan this QR code to access the Thank You Card generator. 
              They can upload their own photo to complete the collage and download the final memory!
            </p>

            {qrUrl && (
              <div className="pt-4">
                <Link 
                  href="/thankyou" 
                  target="_blank"
                  className="inline-flex items-center text-sm font-medium text-[#b08d57] hover:text-[#9a7847] transition"
                >
                  Preview Guest Experience <ExternalLink className="ml-1 w-4 h-4" />
                </Link>
              </div>
            )}
          </div>

          <div className="bg-[#fcfaf8] p-6 rounded-[1.5rem] border border-[#f1e7da] flex flex-col items-center gap-4">
            {qrUrl ? (
              <div className="bg-white p-4 rounded-xl shadow-sm border border-[#f1e7da]">
                <QRCodeSVG
                  ref={qrSvgRef}
                  value={qrUrl}
                  size={160}
                  fgColor="#2f2a24"
                  bgColor="#ffffff"
                  level="Q"
                />
              </div>
            ) : (
              <div className="w-[160px] h-[160px] bg-[#f5ede3] animate-pulse rounded-xl" />
            )}
            <p className="text-[10px] uppercase tracking-widest text-[#8a7a6a]">
              Scan to open
            </p>
            <Button
              type="button"
              onClick={handleDownloadQr}
              disabled={!qrUrl || isDownloading}
              className="w-full rounded-full px-5 bg-[#b08d57] hover:bg-[#9a7847] text-white shadow-sm cursor-pointer transition-all"
            >
              {isDownloading ? (
                "Preparing QR..."
              ) : downloadSuccess ? (
                <>
                  <Check className="w-4 h-4" /> Downloaded!
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" /> Download QR Code
                </>
              )}
            </Button>
            {downloadError && (
              <p className="text-xs text-red-600 text-center" role="alert">
                {downloadError}
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
