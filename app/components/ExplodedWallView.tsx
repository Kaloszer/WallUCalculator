'use client';

import { useRef } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';

/** Same height as the canvas, so nothing below moves when the 3D view loads. */
const VIEW_SIZE = 'h-[46vh] min-h-72 w-full sm:h-[52vh]';

// The 3D view needs WebGL, so it only renders in the browser
const ExplodedWallViewClient = dynamic(() => import('./ExplodedWallViewClient'), {
  ssr: false,
  loading: () => <div className={VIEW_SIZE} aria-hidden="true" />,
});

/** Call to action plus the decorative 3D wall, which compresses while the link is hovered or focused. */
export function ExplodedWallView() {
  const compressRef = useRef(false);

  // Purely decorative: never blocks navigation, skipped for reduced motion
  const setCompress = (value: boolean) => {
    if (value && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    compressRef.current = value;
  };

  return (
    <div className="mt-8 flex w-full max-w-5xl flex-col items-center">
      <Link
        href="/calculator"
        onPointerEnter={() => setCompress(true)}
        onPointerLeave={() => setCompress(false)}
        onPointerDown={() => setCompress(true)}
        onFocus={() => setCompress(true)}
        onBlur={() => setCompress(false)}
        className="whitespace-nowrap rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-lg transition-all duration-200 hover:shadow-xl hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        Open the calculator
      </Link>
      <div className={`mt-4 ${VIEW_SIZE}`}>
        <ExplodedWallViewClient compressRef={compressRef} />
      </div>
    </div>
  );
}
