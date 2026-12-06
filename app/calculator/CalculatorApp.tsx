'use client';

import dynamic from 'next/dynamic';

// The calculator reads localStorage and the URL on first render, so it only runs in the browser.
const CalculatorWithProvider = dynamic(
  async () => {
    const [{ WallCalculatorProvider }, { default: Calculator }] = await Promise.all([
      import('../components/calculator/context/WallCalculatorContext'),
      import('../components/calculator/Calculator'),
    ]);
    return function CalculatorWithProvider() {
      return (
        <WallCalculatorProvider>
          <Calculator />
        </WallCalculatorProvider>
      );
    };
  },
  {
    ssr: false,
    loading: () => (
      <div className="space-y-4" aria-busy="true" aria-label="Loading calculator">
        <div className="h-9 w-full max-w-xl animate-pulse rounded-lg bg-muted" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="h-96 animate-pulse rounded-xl bg-muted" />
          <div className="h-72 animate-pulse rounded-xl bg-muted" />
        </div>
      </div>
    ),
  }
);

export default function CalculatorApp() {
  return <CalculatorWithProvider />;
}
