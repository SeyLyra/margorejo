"use client";
import { useEffect, useState } from "react";
import { PauseIcon, PlayIcon } from "@phosphor-icons/react";

type Photo = { id: number; title: string; src: string };
const PANELS = 4;

const slant = (i: number, n: number) =>
  `polygon(${i === 0 ? "0" : "14%"} 0, 100% 0, ${i === n - 1 ? "100%" : "86.6%"} 100%, 0 100%)`;

/** Banner: tiap slide berisi sampai 4 foto miring, bergeser sendiri setiap 5 detik. */
export function HeroSlides({ photos }: { photos: Photo[] }) {
  const n = photos.length;
  const panels = Math.min(PANELS, n);
  // Geser 2 foto supaya di HP (2 foto per slide) semua foto tetap kebagian tampil.
  const step = n > PANELS ? 2 : 1;
  const slides = n < 2 ? n : n > PANELS ? Math.ceil(n / 2) : Math.min(n, 3);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);

  useEffect(() => {
    if (slides < 2 || paused || hover || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % slides), 5000);
    return () => clearTimeout(timer);
  }, [index, slides, paused, hover]);

  return (
    <div role="group" aria-roledescription="carousel" aria-label="Foto lingkungan RT" className="absolute inset-0 overflow-hidden"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)} onPointerLeave={() => setHover(false)}>
      <div className="flex h-full transition-transform duration-700 ease-in-out" style={{ transform: `translateX(-${index * 100}%)` }}>
        {Array.from({ length: slides }, (_, s) => (
          <div key={s} aria-hidden={s !== index} className="flex h-full w-full shrink-0 overflow-hidden bg-white">
            {Array.from({ length: panels }, (_, i) => {
              const p = photos[(s * step + i) % n];
              return (
                <div key={i} className={`relative h-full flex-1 ${i > 1 ? "hidden sm:block" : ""}`}>
                  <img src={p.src} alt={p.title} className="absolute top-0 h-full max-w-none object-cover"
                    style={{ left: i === 0 ? 0 : "-7%", width: i === 0 || i === panels - 1 ? "107%" : "114%", clipPath: slant(i, panels) }} />
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {slides > 1 && (
        <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full bg-black/60 px-2">
          {Array.from({ length: slides }, (_, i) => (
            <button key={i} type="button" aria-label={`Slide ${i + 1}`} aria-current={i === index} onClick={() => setIndex(i)} className="px-1 py-2.5">
              <span className={`block h-2 rounded-full transition-all ${i === index ? "w-7 bg-[#9cc6ff]" : "w-3.5 bg-white"}`} />
            </button>
          ))}
          <button type="button" aria-label={paused ? "Putar banner" : "Hentikan banner"} onClick={() => setPaused(!paused)} className="p-1.5 text-white">
            {paused ? <PlayIcon size={14} weight="fill" /> : <PauseIcon size={14} weight="fill" />}
          </button>
        </div>
      )}
    </div>
  );
}
