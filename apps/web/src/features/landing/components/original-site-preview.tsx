"use client";

import { useEffect, useRef, useState } from "react";

const VIEWPORT_WIDTH = 1280;
const VIEWPORT_HEIGHT = 820;

export function OriginalSitePreview({ src }: { src: string }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const observer = new ResizeObserver(([entry]) => {
      setScale(entry.contentRect.width / VIEWPORT_WIDTH);
    });
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className="relative w-full overflow-hidden bg-surface"
      ref={frameRef}
      style={{ aspectRatio: `${VIEWPORT_WIDTH} / ${VIEWPORT_HEIGHT}` }}
    >
      {scale === null ? null : (
        <iframe
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 origin-top-left border-0 transition-opacity duration-500 ease-standard"
          inert
          onLoad={() => setIsLoaded(true)}
          scrolling="no"
          src={src}
          style={{
            width: VIEWPORT_WIDTH,
            height: VIEWPORT_HEIGHT,
            transform: `scale(${scale})`,
            opacity: isLoaded ? 1 : 0,
          }}
          tabIndex={-1}
          title="Página inicial original do Quem Vota Comigo"
        />
      )}
    </div>
  );
}
