import type { Metadata } from "next";
import CalculatorApp from "./CalculatorApp";

export const metadata: Metadata = {
  title: "Calculator",
  description: "Add layers, set the conditions and check moisture, compliance and cost for your wall assembly.",
};

export default function CalculatorPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Wall assembly</h1>
        <p className="mt-1 text-sm text-muted-foreground sm:text-base">
          Add layers to get the U-value, then check the wall for condensation.
        </p>
      </div>
      <CalculatorApp />
    </div>
  );
}
