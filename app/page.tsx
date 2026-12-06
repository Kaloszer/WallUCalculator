import { Calculator, CloudRain, ShieldCheck, GitCompare } from 'lucide-react';
import Header from './components/Header';
import { ExplodedWallView } from './components/ExplodedWallView';

const features = [
  {
    icon: Calculator,
    title: 'U-value per ISO 6946',
    text: 'Layer-by-layer calculation, including studs and other thermal bridges.',
  },
  {
    icon: CloudRain,
    title: 'Condensation analysis',
    text: 'Glaser method check for interstitial condensation risk.',
  },
  {
    icon: ShieldCheck,
    title: 'Building code compliance',
    text: 'See whether your wall meets the required U-value.',
  },
  {
    icon: GitCompare,
    title: 'Compare assemblies',
    text: 'Try different build-ups side by side.',
  },
];

export default function StartPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header showTitle={false} />
      <main className="grow flex flex-col items-center py-8 sm:py-12">
        <h1 className="text-3xl sm:text-5xl font-bold mb-4 sm:mb-6 bg-linear-to-r from-blue-600 to-sky-500 bg-clip-text text-transparent px-4 text-center">
          Wall U-Value Calculator
        </h1>
        <p className="text-base sm:text-xl text-muted-foreground mb-8 max-w-3xl mx-auto px-4 text-center">
          Calculate the thermal performance of a wall assembly and check it for condensation risk.
        </p>
        <ExplodedWallView />
        <ul className="mt-10 w-full max-w-5xl px-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map(({ icon: Icon, title, text }) => (
            <li key={title} className="rounded-lg border bg-card text-card-foreground p-4">
              <Icon className="size-5 mb-3 text-primary" aria-hidden="true" />
              <h2 className="font-semibold text-sm mb-1">{title}</h2>
              <p className="text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
