"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const THUMBNAILS_PER_PAGE = 6;

export const ImageGallery = ({ images = [] }) => {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [thumbLimit, setThumbLimit] = useState(6);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);



  // Adjust thumbnail count responsively
  useEffect(() => {
    const computeLimit = () => {
      if (typeof window === "undefined") return;
      const w = window.innerWidth;
      if (w < 640) return setThumbLimit(2);
      if (w < 1024) return setThumbLimit(4);
      // Show 6 images on laptop screens (1024px+)
      return setThumbLimit(6);
    };
    computeLimit();
    window.addEventListener("resize", computeLimit);
    return () => window.removeEventListener("resize", computeLimit);
  }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 w-full">
      {/* Main image */}
      <div className="lg:col-span-2 relative overflow-hidden bg-gray-200 w-full rounded-xl h-full min-h-[240px] lg:min-h-[400px] lg:max-h-[460px]">
        {images.length ? (
          <img
            src={images[selectedImageIndex]}
            alt="Main"
            className="absolute inset-0 w-full h-full object-cover transition duration-300"
          />
        ) : (
          <div className="flex items-center justify-center h-full text-gray-400">
            No Image Available
          </div>
        )}
       

        {/* Full Gallery Modal/Lightbox */}
        {isGalleryOpen && (
          <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4">
            <button
              onClick={() => setIsGalleryOpen(false)}
              className="cursor-pointer absolute top-4 right-4 text-white text-4xl hover:text-gray-300 transition z-50"
            >
              ×
            </button>

            <div className="w-full max-w-6xl mx-auto">
              {/* Main Gallery Image */}
              <div className="relative mb-4">
                <img
                  src={images[selectedImageIndex]}
                  alt="Gallery"
                  className="w-full h-auto max-h-[70vh] object-contain rounded-lg"
                />

                {/* Image Counter */}
                <div className="absolute bottom-4 left-4 bg-black/70 text-white px-3 py-1 rounded-md text-sm">
                  {selectedImageIndex + 1} / {images.length}
                </div>

                {/* Navigation Arrows */}
                {selectedImageIndex > 0 && (
                  <button
                    onClick={() =>
                      setSelectedImageIndex(selectedImageIndex - 1)
                    }
                    className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-black rounded-full w-12 h-12 flex items-center justify-center text-2xl font-bold transition"
                  >
                    ‹
                  </button>
                )}

                {selectedImageIndex < images.length - 1 && (
                  <button
                    onClick={() =>
                      setSelectedImageIndex(selectedImageIndex + 1)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-black rounded-full w-12 h-12 flex items-center justify-center text-2xl font-bold transition"
                  >
                    ›
                  </button>
                )}
              </div>

              {/* Thumbnail Strip */}
              <div className="flex gap-2 overflow-x-auto pb-2">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImageIndex(idx)}
                    className={`flex-shrink-0 w-24 h-16 rounded-md overflow-hidden border-2 transition ${
                      idx === selectedImageIndex
                        ? "border-white"
                        : "border-transparent opacity-60 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={img}
                      alt={`Thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover cursor-pointer"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Thumbnail grid */}
      <div className="grid grid-cols-2 gap-2 content-start h-full">
        {(() => {
          const thumbImages = images.filter((_, i) => i !== selectedImageIndex);
          const finalThumbs = thumbImages.slice(0, thumbLimit);
          const remaining = thumbImages.length - thumbLimit;

          return finalThumbs.map((img, idx) => {
            const isLastTile = idx === finalThumbs.length - 1 && remaining > 0;

            return (
              <button
                key={idx}
                onClick={() => {
                  if (isLastTile) {
                    setIsGalleryOpen(true);
                  } else {
                    setSelectedImageIndex(images.indexOf(img));
                  }
                }}
                className="relative overflow-hidden bg-gray-200 rounded-lg w-full group hover:opacity-90 transition h-[140px] lg:h-[145px]"
              >
                <img
                  src={img}
                  alt="Thumbnail"
                  className="absolute inset-0 w-full h-full object-cover cursor-pointer"
                />

                {isLastTile && (
                  <div className="absolute inset-0 bg-black/60 text-white text-xl font-semibold flex items-center justify-center cursor-pointer">
                    +{remaining}
                  </div>
                )}
              </button>
            );
          });
        })()}
      </div>
    </div>
  );
};
