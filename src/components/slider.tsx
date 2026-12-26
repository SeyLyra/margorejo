"use client";
import { useEffect, useRef, useState } from "react";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";

/** Deretan yang bisa digeser, dengan tombol panah dan titik halaman. */
export function Slider({ children, label }: { children: React.ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ page: 0, pages: 1 });
  useEffect(() => {
    const el = ref.current!;
    const update = () => {
      const pages = Math.max(1, Math.ceil((el.scrollWidth - 8) / el.clientWidth));
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
      setView({ pages, page: atEnd ? pages - 1 : Math.floor((el.scrollLeft + 8) / el.clientWidth) });
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => { el.removeEventListener("scroll", update); ro.disconnect(); };
  }, []);
  const go = (page: number) => ref.current?.scrollTo({ left: page * ref.current.clientWidth, behavior: "smooth" });
  const arrow = "absolute top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/50 p-1.5 text-white hover:bg-black/70 disabled:hidden";
  return (
    <div role="group" aria-label={label}>
      <div className="relative">
        <div ref={ref} className="flex snap-x gap-2 overflow-x-auto [scrollbar-width:none]">{children}</div>
        <button type="button" aria-label="Sebelumnya" disabled={view.page === 0} onClick={() => go(view.page - 1)} className={`${arrow} left-1`}><CaretLeftIcon weight="bold" /></button>
        <button type="button" aria-label="Berikutnya" disabled={view.page >= view.pages - 1} onClick={() => go(view.page + 1)} className={`${arrow} right-1`}><CaretRightIcon weight="bold" /></button>
      </div>
      {view.pages > 1 && (
        <div className="mt-3 flex justify-center gap-2">
          {Array.from({ length: view.pages }, (_, i) => (
            <button key={i} type="button" aria-label={`Halaman ${i + 1}`} aria-current={i === view.page} onClick={() => go(i)}
              className={`h-2 rounded-full ${i === view.page ? "w-7 bg-brand" : "w-4 bg-[#c3d0e6]"}`} />
          ))}
        </div>
      )}
    </div>
  );
}
