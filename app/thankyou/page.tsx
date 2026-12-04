"use client";

import { useEffect, useRef, useState } from "react";
import * as htmlToImage from "html-to-image";
import { Download, Camera as CameraIcon, ArrowLeft, Upload, Check, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";

// Update this path when the final photographer thank-you card image is added
const THANK_YOU_CARD_IMAGE = "/images/thankyoucard/sample-thankyou.jpeg";

export default function ThankYouCardPage() {
  const [view, setView] = useState<'card' | 'interactive'>('card');
  const [imageLoaded, setImageLoaded] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const successTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (successTimeoutRef.current) {
        clearTimeout(successTimeoutRef.current);
      }
    };
  }, []);

  const handleDownload = async () => {
    if (isDownloading) return;

    let objectUrl: string | null = null;
    try {
      setIsDownloading(true);
      setDownloadError(null);

      const response = await fetch(THANK_YOU_CARD_IMAGE);
      if (!response.ok) {
        throw new Error("Failed to load thank-you card image");
      }

      const blob = await response.blob();
      objectUrl = URL.createObjectURL(blob);

      const extension = THANK_YOU_CARD_IMAGE.split(".").pop()?.toLowerCase() || "jpeg";
      const link = document.createElement("a");
      link.download = `thank-you-isuru-dilma.${extension}`;
      link.href = objectUrl;
      link.click();

      setDownloadSuccess(true);
      if (successTimeoutRef.current) {
        clearTimeout(successTimeoutRef.current);
      }
      successTimeoutRef.current = setTimeout(() => setDownloadSuccess(false), 3000);
    } catch {
      setDownloadError("Failed to download the card. Please try again.");
    } finally {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
      setIsDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f5f0] flex flex-col items-center justify-center p-4 sm:p-6 md:p-8">
      {view === 'card' ? (
        <div className="w-full max-w-md flex flex-col items-center fade-in">
          {/* Header */}
          <div className="text-center mb-6">
            <h1
              className="text-3xl sm:text-4xl text-[#2f2a24] font-normal"
              style={{ fontFamily: "'Courgette', cursive" }}
            >
              Thank You Card
            </h1>
          </div>

          {/* CARD CONTAINER */}
          <div
            className={`w-full bg-[#fcf8ee] shadow-2xl relative overflow-hidden rounded-lg border border-[#eadfce]/60 ${
              imageLoaded ? "" : "aspect-[5/8]"
            }`}
          >
            {!imageLoaded && (
              <div
                className="absolute inset-0 bg-[#f5ede3] flex items-center justify-center"
                aria-hidden="true"
              >
                <span className="text-xs uppercase tracking-[0.2em] text-[#b08d57]/80 font-medium">
                  Loading card...
                </span>
              </div>
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={THANK_YOU_CARD_IMAGE}
              alt="Isuru & Dilma Thank You Card"
              className="relative z-10 w-full h-auto block select-none"
              loading="eager"
              fetchPriority="high"
              onLoad={() => setImageLoaded(true)}
            />
          </div>

          {/* Action Buttons */}
          <div className="mt-8 flex flex-col sm:flex-row items-center gap-3 w-full justify-center">
            <Button 
              size="lg" 
              onClick={handleDownload}
              disabled={isDownloading}
              className="w-full sm:w-auto rounded-full px-8 bg-[#b08d57] hover:bg-[#9a7847] text-white shadow-lg cursor-pointer transition-all flex items-center justify-center gap-2"
            >
              {isDownloading ? (
                "Preparing Download..."
              ) : downloadSuccess ? (
                <>
                  <Check className="w-4 h-4 text-white" /> Downloaded!
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" /> Download Card (Print Quality)
                </>
              )}
            </Button>

            <Button
              variant="outline"
              size="lg"
              onClick={() => setView('interactive')}
              className="w-full sm:w-auto rounded-full px-6 border-[#eadfce] text-[#7a6755] hover:text-[#2f2a24] hover:bg-[#f5ede3] text-xs font-medium"
            >
              <CameraIcon className="w-3.5 h-3.5 mr-1.5 text-[#b08d57]" />
              Guest Photo Upload Card
            </Button>
          </div>
          {downloadError && (
            <p className="mt-3 text-xs text-red-600 text-center" role="alert">
              {downloadError}
            </p>
          )}
        </div>
      ) : (
        /* ==============================================================
           INTERACTIVE CARD (Guest Photo Upload)
           ============================================================== */
        <InteractiveCard onBack={() => setView('card')} />
      )}
    </div>
  );
}

// ----------------------------------------------------------------------
// INTERACTIVE CARD COMPONENT
// ----------------------------------------------------------------------
function InteractiveCard({ onBack }: { onBack: () => void }) {
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setUploadedImage(event.target?.result as string);
        setDownloadError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDownload = async () => {
    if (!cardRef.current || isGenerating) return;
    try {
      setIsGenerating(true);
      setDownloadError(null);
      // Wait one animation frame so floating controls hide before capturing
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => resolve());
      });
      const dataUrl = await htmlToImage.toPng(cardRef.current, {
        pixelRatio: 3,
        backgroundColor: "#fcf8ee",
      });
      const link = document.createElement("a");
      link.download = "my-thank-you-card.png";
      link.href = dataUrl;
      link.click();
    } catch {
      setDownloadError("Failed to generate the card. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="w-full max-w-md flex flex-col items-center fade-in">
      <div className="w-full flex justify-between items-center mb-6">
        <Button onClick={onBack} variant="ghost" className="text-[#8a7a6a] hover:text-[#2f2a24] hover:bg-[#f5f1eb] -ml-4">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Card
        </Button>
        <span className="text-xs uppercase tracking-widest text-[#7a6755] font-semibold">Guest Memory</span>
      </div>

      <div 
        ref={cardRef}
        className="w-full bg-[#fcf8ee] shadow-2xl relative overflow-hidden rounded-lg border border-[#eadfce]/80"
        style={{ aspectRatio: "5/7" }}
      >
        <div className="grid grid-cols-2 grid-rows-2 gap-2.5 sm:gap-3 h-full w-full p-2.5 sm:p-3 bg-[#fcf8ee] select-none">
          {/* Top-Left: Couple Portrait Photo */}
          <div className="w-full h-full relative overflow-hidden rounded-sm bg-[#f5ede3] border border-[#f0e6d8]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img 
              src="/images/thankyoucard/thankyouimage2.jpg" 
              alt="Isuru & Dilma"
              className="object-cover w-full h-full object-center"
            />
          </div>

          {/* Top-Right: Vertical Letter-by-Letter "Thank you" Text */}
          <div
            className="w-full h-full flex flex-col items-center justify-center text-center text-[#1a1612] text-xl sm:text-2xl leading-[1.08] font-normal"
            style={{ fontFamily: "'Yellowtail', cursive" }}
            aria-label="Thank you"
          >
            {["T", "h", "a", "n", "k"].map((letter, index) => (
              <span key={`thank-${index}`}>{letter}</span>
            ))}
            <div className="h-2 sm:h-2.5" aria-hidden="true" />
            {["y", "o", "u"].map((letter, index) => (
              <span key={`you-${index}`}>{letter}</span>
            ))}
          </div>

          {/* Bottom-Left: Couple Name & Wedding Date */}
          <div className="w-full h-full flex flex-col items-center justify-center text-center px-2">
            <span
              className="text-[#1a1612] text-xl sm:text-2xl leading-tight font-medium"
              style={{ fontFamily: "'Courgette', cursive" }}
            >
              Isuru &amp; Dilma
            </span>
            <span className="text-[11px] sm:text-xs tracking-[0.16em] sm:tracking-[0.2em] uppercase text-[#1a1612] mt-2.5 font-medium whitespace-nowrap">
              28 January 2027
            </span>
          </div>

          {/* Bottom-Right: Guest Portrait Upload Slot */}
          <div className="w-full h-full relative bg-[#f7f2e7] flex flex-col items-center justify-center overflow-hidden rounded-sm border border-[#eadfce]">
              {uploadedImage ? (
                <div className="w-full h-full relative cursor-move select-none overflow-hidden">
                  <TransformWrapper
                    initialScale={1}
                    minScale={1}
                    maxScale={4}
                    centerOnInit={true}
                    limitToBounds={true}
                  >
                    {({ zoomIn, zoomOut, resetTransform }) => (
                      <>
                        <TransformComponent
                          wrapperStyle={{ width: "100%", height: "100%" }}
                          contentStyle={{ width: "100%", height: "100%" }}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img 
                            src={uploadedImage} 
                            alt="Guest Photo"
                            className="object-cover w-full h-full pointer-events-none select-none"
                          />
                        </TransformComponent>

                        {/* Floating adjustment controls (auto-hidden during PNG download) */}
                        {!isGenerating && (
                          <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between pointer-events-auto bg-black/65 backdrop-blur-md px-2 py-1 rounded-full text-white shadow-lg z-20">
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => zoomOut()}
                                className="p-1 hover:bg-white/20 rounded-full transition text-white"
                                title="Zoom Out"
                              >
                                <ZoomOut className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => zoomIn()}
                                className="p-1 hover:bg-white/20 rounded-full transition text-white"
                                title="Zoom In"
                              >
                                <ZoomIn className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => resetTransform()}
                                className="px-1.5 py-0.5 text-[9px] uppercase font-semibold tracking-wider hover:bg-white/20 rounded-md transition text-[#f5ede3]"
                                title="Reset to Fit Frame"
                              >
                                Fit
                              </button>
                            </div>

                            <label className="flex items-center gap-1 cursor-pointer hover:text-[#f5ede3] text-[10px] font-medium pl-1.5 border-l border-white/20">
                              <CameraIcon className="w-3 h-3 text-[#b08d57]" />
                              <span>Change</span>
                              <input 
                                type="file" 
                                accept="image/*" 
                                className="hidden" 
                                onChange={handleImageUpload}
                              />
                            </label>
                          </div>
                        )}

                        {/* Floating hint */}
                        {!isGenerating && (
                          <div className="absolute top-1.5 left-0 w-full flex justify-center pointer-events-none z-10 px-1.5">
                            <span className="bg-black/50 text-white text-[8.5px] sm:text-[9px] px-2 py-0.5 rounded-full uppercase tracking-wider backdrop-blur-sm text-center">
                              Drag &amp; zoom
                            </span>
                          </div>
                        )}
                      </>
                    )}
                  </TransformWrapper>
                </div>
              ) : (
                <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer hover:bg-[#f5f1eb] transition group p-3">
                  <div className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center mb-2 group-hover:scale-110 transition-transform border border-[#eadfce]">
                    <Upload className="w-4 h-4 text-[#b08d57]" />
                  </div>
                  <span className="text-[#8a7a6a] text-[10px] sm:text-xs uppercase tracking-widest text-center leading-relaxed">
                    Tap to upload<br/>your photo
                  </span>
                  <input 
                    type="file" 
                    accept="image/*" 
                    className="hidden" 
                    onChange={handleImageUpload}
                  />
                </label>
              )}
          </div>
        </div>
      </div>

      <div className="mt-8 flex flex-col items-center">
        <Button 
          size="lg" 
          onClick={handleDownload}
          disabled={!uploadedImage || isGenerating}
          className="rounded-full px-8 bg-[#b08d57] hover:bg-[#9a7847] text-white shadow-lg cursor-pointer transition-all"
        >
          {isGenerating ? "Generating..." : <><Download className="w-4 h-4 mr-2" /> Download Photo Card</>}
        </Button>
        {!uploadedImage && (
          <p className="text-xs text-center text-[#8a7a6a] mt-3 max-w-xs">
            Please upload a portrait photo from the wedding to generate your custom memory card.
          </p>
        )}
        {downloadError && (
          <p className="text-xs text-center text-red-600 mt-3" role="alert">
            {downloadError}
          </p>
        )}
      </div>
    </div>
  );
}
