import { Calculator, CloudRain, ShieldCheck, GitCompare } from 'lucide-react';
import type { Metadata } from 'next';
import { ExplodedWallView } from './components/ExplodedWallView';

export const metadata: Metadata = {
  description: 'Build a wall layer by layer and see its U-value and condensation risk at a glance.',
};

const features = [
  {
    icon: Calculator,
    title: 'U-value per ISO 6946',
    text: 'Layer by layer, with timber studs and I-joists handled by the combined method.',
  },
  {
    icon: CloudRain,
    title: 'Condensation check',
    text: 'Glaser method (ISO 13788) with a month-by-month wetting and drying cycle for your location.',
  },
  {
    icon: ShieldCheck,
    title: 'Code compliance',
    text: 'Compare the result against the U-value limits for your climate zone.',
  },
  {
    icon: GitCompare,
    title: 'Save and compare',
    text: 'Keep several build-ups and compare them side by side, or share one with a link.',
  },
];

export default function StartPage() {
  return (
    <div className="flex flex-col items-center px-4 py-10 sm:py-16">
      <p className="mb-3 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
        Free, runs in your browser, nothing to install
      </p>
      <h1 className="text-balance text-center text-4xl font-bold tracking-tight sm:text-6xl">
        Wall <span className="whitespace-nowrap text-primary">U-value</span> calculator
      </h1>
      <p className="mt-4 max-w-2xl text-balance text-center text-base text-muted-foreground sm:text-lg">
        Build a wall layer by layer, see its U-value straight away and check whether moisture will condense inside it.
      </p>
      <ExplodedWallView />
      <h2 className="sr-only">What it does</h2>
      <ul className="mt-8 grid w-full max-w-5xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {features.map(({ icon: Icon, title, text }) => (
          <li key={title} className="rounded-xl border bg-card p-5 text-card-foreground shadow-xs">
            <span className="mb-3 flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <h3 className="mb-1 text-sm font-semibold">{title}</h3>
            <p className="text-sm text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
