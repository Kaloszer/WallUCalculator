'use client';

import { Suspense } from "react";
import dynamic from "next/dynamic";

const HouseSampleClient = dynamic(() => import("./HouseSampleClient"), {
  ssr: false,
  loading: () => <HouseSkeleton />,
});

/** Placeholder sized like the house page so the layout does not jump when the canvas mounts. */
function HouseSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6" aria-busy="true" aria-label="Loading house view">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2">
          <div className="h-8 w-40 animate-pulse rounded-md bg-muted" />
          <div className="h-4 w-64 max-w-full animate-pulse rounded bg-muted" />
        </div>
        <div className="h-9 w-36 animate-pulse rounded-md bg-muted" />
      </div>
      <div className="mb-4 h-14 max-w-md animate-pulse rounded-md bg-muted sm:h-10" />
      <div className="h-80 w-full animate-pulse rounded-xl bg-muted sm:h-[60vh] sm:min-h-96" />
    </div>
  );
}

export function HouseSampleLoader() {
  return (
    <Suspense fallback={<HouseSkeleton />}>
      <HouseSampleClient />
    </Suspense>
  );
}
