"use client";

import { useRef, useState } from "react";
import * as htmlToImage from "html-to-image";
import { Download, Camera as CameraIcon, ArrowLeft, Upload, Check, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";

export default function ThankYouCardPage() {
  const [view, setView] = useState<'card' | 'interactive'>('card');
  const cardRef = useRef<HTMLDivElement>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const handleDownload = async () => {
    if (!cardRef.current) return;
    try {
      setIsGenerating(true);
      const dataUrl = await htmlToImage.toPng(cardRef.current, {
        pixelRatio: 3,
        backgroundColor: "#ffffff",
      });
      const link = document.createElement("a");
      link.download = "thank-you-isuru-dilma.png";
      link.href = dataUrl;
      link.click();
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 3000);
    } catch (error) {
      console.error("Failed to generate image", error);
      alert("Failed to generate the card. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f5f0] flex flex-col items-center justify-center p-4 sm:p-6 md:p-8">
      {view === 'card' ? (
        <div className="w-full max-w-md flex flex-col items-center fade-in">
          {/* Header */}
          <div className="text-center mb-6 space-y-1">
            <p className="text-xs uppercase tracking-[0.25em] text-[#b08d57] font-semibold">
              Wedding Keepsake
            </p>
            <h1 className="text-2xl sm:text-3xl font-serif text-[#2f2a24]">
              Thank You Card
            </h1>
          </div>

          {/* CARD CONTAINER (Exportable with 5:7 ratio) */}
          <div 
            ref={cardRef}
            className="w-full bg-white shadow-2xl relative overflow-hidden rounded-lg"
            style={{ aspectRatio: "5/7" }}
          >
            {/* Classic White Space Theme with Small White Border */}
            <div className="w-full h-full flex flex-col p-2 bg-white select-none">
              {/* Top: Landscape Photo 1 with rounded-sm */}
              <div className="w-full h-[43.5%] relative overflow-hidden rounded-sm bg-[#f5ede3] border border-[#f0e6d8]/80">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img 
                  src="/images/thankyoucard/thankyouimage1.jpg" 
                  alt="Isuru & Dilma"
                  className="w-full h-full object-cover object-center"
                  loading="eager"
                />
              </div>

              {/* Middle: Clean White Space with elegant text */}
              <div className="flex-1 flex flex-col items-center justify-center text-center py-2 px-3 bg-white">
                {/* First line: Thank you */}
                <h2 
                  className="text-2xl sm:text-[27px] text-[#2f2a24] tracking-normal leading-tight font-normal" 
                  style={{ fontFamily: "'Courgette', cursive" }}
                >
                  Thank you
                </h2>

                {/* Next line: Isuru & Dilma (subordinate size) */}
                <p 
                  className="text-[13px] sm:text-sm text-[#b08d57] mt-1 sm:mt-1.5 leading-tight font-medium" 
                  style={{ fontFamily: "'Courgette', cursive" }}
                >
                  Isuru & Dilma
                </p>

                {/* Next line: 28 January 2027 (delicate size) */}
                <p className="text-[9px] sm:text-[9.5px] tracking-[0.25em] sm:tracking-[0.28em] uppercase text-[#8a7a6a] mt-1 sm:mt-1.5 font-medium">
                  28 January 2027
                </p>
              </div>

              {/* Bottom: 2 Portrait Photos Side-by-Side with rounded-sm */}
              <div className="w-full h-[43.5%] flex gap-2 bg-white">
                <div className="flex-1 h-full relative overflow-hidden rounded-sm bg-[#f5ede3] border border-[#f0e6d8]/80">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img 
                    src="/images/thankyoucard/thankyouimage2.jpg" 
                    alt="Isuru & Dilma"
                    className="w-full h-full object-cover object-center"
                    loading="eager"
                  />
                </div>
                <div className="flex-1 h-full relative overflow-hidden rounded-sm bg-[#f5ede3] border border-[#f0e6d8]/80">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img 
                    src="/images/thankyoucard/thankyouimage3.jpg" 
                    alt="Isuru & Dilma"
                    className="w-full h-full object-cover object-center"
                    loading="eager"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-8 flex flex-col sm:flex-row items-center gap-3 w-full justify-center">
            <Button 
              size="lg" 
              onClick={handleDownload}
              disabled={isGenerating}
              className="w-full sm:w-auto rounded-full px-8 bg-[#b08d57] hover:bg-[#9a7847] text-white shadow-lg cursor-pointer transition-all flex items-center justify-center gap-2"
            >
              {isGenerating ? (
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

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setUploadedImage(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDownload = async () => {
    if (!cardRef.current) return;
    try {
      setIsGenerating(true);
      const dataUrl = await htmlToImage.toPng(cardRef.current, {
        pixelRatio: 3,
        backgroundColor: "#ffffff",
      });
      const link = document.createElement("a");
      link.download = "my-thank-you-card.png";
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error("Failed to generate image", error);
      alert("Failed to generate the card. Please try again.");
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
        className="w-full bg-white shadow-2xl relative overflow-hidden rounded-lg"
        style={{ aspectRatio: "5/7" }}
      >
        <div className="flex flex-col h-full w-full p-2 bg-white">
          {/* Top: Couple Photo with white border */}
          <div className="flex-[1.2] relative overflow-hidden rounded-sm bg-[#f5ede3] border border-[#f0e6d8]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img 
              src="/images/thankyoucard/thankyouimage1.jpg" 
              alt="Isuru & Dilma"
              className="object-cover w-full h-full object-center"
            />
          </div>

          {/* Middle: Names Divider */}
          <div className="py-2.5 sm:py-3 flex flex-col items-center justify-center text-center">
            <span 
              className="text-[#2f2a24] text-2xl sm:text-[27px] leading-tight font-normal"
              style={{ fontFamily: "'Courgette', cursive" }}
            >
              Thank you
            </span>
            <span 
              className="text-[#b08d57] text-[13px] sm:text-sm mt-1 sm:mt-1.5 leading-tight font-medium"
              style={{ fontFamily: "'Courgette', cursive" }}
            >
              Isuru & Dilma
            </span>
            <span className="text-[9px] sm:text-[9.5px] tracking-[0.25em] sm:tracking-[0.28em] uppercase text-[#8a7a6a] mt-1 sm:mt-1.5 font-medium">
              28 January 2027
            </span>
          </div>

          {/* Bottom: Guest Upload Slot - Exact Frame Fit */}
          <div className="flex-1 relative bg-[#fcfaf8] flex flex-col items-center justify-center overflow-hidden rounded-sm border border-[#eadfce]">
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
                        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between pointer-events-auto bg-black/65 backdrop-blur-md px-3 py-1.5 rounded-full text-white shadow-lg z-20">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => zoomOut()}
                              className="p-1 hover:bg-white/20 rounded-full transition text-white"
                              title="Zoom Out"
                            >
                              <ZoomOut className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => zoomIn()}
                              className="p-1 hover:bg-white/20 rounded-full transition text-white"
                              title="Zoom In"
                            >
                              <ZoomIn className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => resetTransform()}
                              className="px-2 py-0.5 text-[10px] uppercase font-semibold tracking-wider hover:bg-white/20 rounded-md transition text-[#f5ede3]"
                              title="Reset to Fit Frame"
                            >
                              Fit
                            </button>
                          </div>

                          <label className="flex items-center gap-1.5 cursor-pointer hover:text-[#f5ede3] text-xs font-medium pl-2 border-l border-white/20">
                            <CameraIcon className="w-3.5 h-3.5 text-[#b08d57]" />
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
                        <div className="absolute top-2 left-0 w-full flex justify-center pointer-events-none z-10">
                          <span className="bg-black/50 text-white text-[10px] px-3 py-0.5 rounded-full uppercase tracking-widest backdrop-blur-sm">
                            Drag to reposition • Pinch to zoom
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </TransformWrapper>
              </div>
            ) : (
              <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer hover:bg-[#f5f1eb] transition group p-4">
                <div className="w-12 h-12 rounded-full bg-white shadow-sm flex items-center justify-center mb-2 group-hover:scale-110 transition-transform border border-[#eadfce]">
                  <Upload className="w-5 h-5 text-[#b08d57]" />
                </div>
                <span className="text-[#8a7a6a] text-xs uppercase tracking-widest text-center leading-relaxed">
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
            Please upload a photo from the wedding to generate your custom memory card.
          </p>
        )}
      </div>
    </div>
  );
}
