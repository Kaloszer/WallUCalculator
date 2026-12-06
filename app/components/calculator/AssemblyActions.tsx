'use client'

import { useMemo, useState } from 'react';
import { Check, Copy, Download, Eraser, FileText, Link2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ExportDialog } from '@/app/components/reporting/ExportDialog';
import { ReportGenerator } from '@/app/components/reporting/ReportGenerator';
import { calculateThermalPerformance } from '@/lib/calculations/cost';
import { condensingLayers } from '@/lib/calculations/hygrothermal';
import { saveAssembly } from '@/lib/storage/assemblyStorage';
import { buildShareUrl } from '@/lib/utils/sharing';
import { useWallCalculator } from './context/WallCalculatorContext';

export function AssemblyActions() {
  const { components, studWallType, iJoistDepth, results, conditions, clearWall, region } = useWallCalculator();
  const [dialog, setDialog] = useState<'save' | 'share' | 'export' | 'pdf' | 'clear' | null>(null);
  const performance = useMemo(
    () => calculateThermalPerformance(components, results.hasLayers ? results.totalR : 0, region ?? 'US'),
    [components, results, region]
  );
  const disabled = !results.hasLayers;

  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" onClick={() => setDialog('save')} disabled={disabled}>
        <Save className="size-4" />
        Save
      </Button>
      <Button size="sm" variant="outline" onClick={() => setDialog('share')} disabled={disabled}>
        <Link2 className="size-4" />
        Share
      </Button>
      <Button size="sm" variant="outline" onClick={() => setDialog('export')} disabled={disabled}>
        <Download className="size-4" />
        Export
      </Button>
      <Button size="sm" variant="outline" onClick={() => setDialog('pdf')} disabled={disabled}>
        <FileText className="size-4" />
        PDF
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => setDialog('clear')}
        disabled={components.length === 0}
        className="text-muted-foreground"
      >
        <Eraser className="size-4" />
        Clear
      </Button>

      <SaveDialog open={dialog === 'save'} onOpenChange={(o) => setDialog(o ? 'save' : null)} performance={performance} />
      {dialog === 'share' && (
        <ShareDialog
          onOpenChange={(o) => setDialog(o ? 'share' : null)}
          url={buildShareUrl({ components, studWallType, iJoistDepth })}
        />
      )}
      <ExportDialog
        open={dialog === 'export'}
        onOpenChange={(o) => setDialog(o ? 'export' : null)}
        components={components}
        studWallConfig={results.studWallConfig}
        performance={performance}
        environmental={{ insideTemp: conditions.insideTemp, outsideTemp: conditions.outsideTemp, dewPoint: results.dewPoint }}
      />
      <ReportGenerator
        open={dialog === 'pdf'}
        onOpenChange={(o) => setDialog(o ? 'pdf' : null)}
        reportData={{
          components,
          studWallConfig: results.studWallConfig,
          performance,
          insideTemp: conditions.insideTemp,
          outsideTemp: conditions.outsideTemp,
          dewPoint: results.dewPoint,
          condensationRisk: {
            hasRisk: condensingLayers(results.profile).length > 0,
            riskLayers: condensingLayers(results.profile),
          },
          generatedAt: new Date(),
        }}
      />
      <Dialog open={dialog === 'clear'} onOpenChange={(o) => setDialog(o ? 'clear' : null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Clear the wall?</DialogTitle>
            <DialogDescription>
              This removes all {components.length} layers. Saved assemblies are not affected.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                clearWall();
                setDialog(null);
              }}
            >
              Clear
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SaveDialog({
  open,
  onOpenChange,
  performance,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  performance: ReturnType<typeof calculateThermalPerformance>;
}) {
  const { components, results } = useWallCalculator();
  const [name, setName] = useState('');
  const [saved, setSaved] = useState<string | null>(null);

  const save = () => {
    const finalName = name.trim() || `Wall ${new Date().toLocaleDateString()}`;
    const result = saveAssembly(finalName, components, results.studWallConfig, performance);
    setSaved(result ? finalName : '');
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) {
          setSaved(null);
          setName('');
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Save assembly</DialogTitle>
          <DialogDescription>Saved assemblies are kept in this browser and show up in the Compare tab.</DialogDescription>
        </DialogHeader>
        {saved === null ? (
          <form
            className="grid gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <Label htmlFor="assembly-name">Name</Label>
            <Input
              id="assembly-name"
              autoFocus
              placeholder={`U = ${results.uValue.toFixed(3)} wall`}
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
            />
            <DialogFooter className="mt-2">
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        ) : (
          <div className="space-y-4">
            <p className="flex items-center gap-2 text-sm">
              {saved ? (
                <>
                  <Check className="size-4 text-success" />
                  Saved as “{saved}”.
                </>
              ) : (
                'Could not save. Browser storage may be full or disabled.'
              )}
            </p>
            <DialogFooter>
              <Button onClick={() => onOpenChange(false)}>Done</Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ShareDialog({ url, onOpenChange }: { url: string; onOpenChange: (open: boolean) => void }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: the field is selectable as a fallback
    }
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Share this wall</DialogTitle>
          <DialogDescription>Anyone with the link opens the calculator with these layers.</DialogDescription>
        </DialogHeader>
        <div className="flex gap-2">
          <Input readOnly value={url} aria-label="Share link" onFocus={(e) => e.currentTarget.select()} className="font-mono text-xs" />
          <Button onClick={copy} className="shrink-0">
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
