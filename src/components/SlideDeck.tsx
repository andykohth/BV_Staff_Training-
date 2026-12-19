"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { slideUrl } from "@/lib/assets";
import type { Slide } from "@/lib/types";

export function SlideDeck({ slides, brandName }: { slides: Slide[]; brandName: string }) {
  const [index, setIndex] = useState(0);
  const [notesOpen, setNotesOpen] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);
  const total = slides.length;
  const current = slides[index];

  const go = useCallback(
    (next: number) => {
      if (total === 0) return;
      setIndex(((next % total) + total) % total);
    },
    [total],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") go(index + 1);
      if (event.key === "ArrowLeft") go(index - 1);
      if (event.key === "Escape" && fullscreen) setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index, fullscreen]);

  const thumbs = useMemo(() => slides, [slides]);

  if (!current) {
    return <p className="muted">No slides are available for this brand yet.</p>;
  }

  return (
    <div className={fullscreen ? "fullscreen" : undefined}>
      <div className="deck-toolbar">
        <button className="btn" type="button" onClick={() => go(index - 1)}>
          Prev
        </button>
        <button className="btn" type="button" onClick={() => go(index + 1)}>
          Next
        </button>
        <label>
          Jump to slide
          <select value={index} onChange={(e) => setIndex(Number(e.target.value))}>
            {slides.map((slide, i) => (
              <option key={slide.index} value={i}>
                Slide {slide.index} of {total}
              </option>
            ))}
          </select>
        </label>
        <button
          className="btn"
          type="button"
          onClick={async () => {
            const node = stageRef.current;
            if (!document.fullscreenElement && node?.requestFullscreen) {
              await node.requestFullscreen().catch(() => undefined);
              setFullscreen(true);
            } else {
              await document.exitFullscreen().catch(() => undefined);
              setFullscreen(false);
            }
          }}
        >
          {fullscreen ? "Exit fullscreen" : "Fullscreen"}
        </button>
        <button className="btn" type="button" onClick={() => setNotesOpen((v) => !v)}>
          {notesOpen ? "Hide Trainer / Speaker Notes" : "Trainer / Speaker Notes"}
        </button>
        <span className="muted">
          {brandName} · {index + 1} / {total}
        </span>
      </div>
      <div
        className="slide-stage"
        ref={stageRef}
        onTouchStart={(e) => {
          touchX.current = e.changedTouches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchX.current == null) return;
          const dx = (e.changedTouches[0]?.clientX ?? 0) - touchX.current;
          if (dx < -40) go(index + 1);
          if (dx > 40) go(index - 1);
          touchX.current = null;
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={slideUrl(current.image)} alt={`${brandName} slide ${current.index}`} />
      </div>
      <div className="thumbs">
        {thumbs.map((slide, i) => (
          <button
            key={slide.index}
            type="button"
            className={i === index ? "active" : undefined}
            onClick={() => setIndex(i)}
            aria-label={`Go to slide ${slide.index}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={slideUrl(slide.image)} alt="" />
          </button>
        ))}
      </div>
      {notesOpen ? (
        <aside className="notes-panel">
          <div className="eyebrow">Trainer / Speaker Notes</div>
          <pre>{current.notes || "No speaker notes were extracted for this slide."}</pre>
        </aside>
      ) : null}
    </div>
  );
}
