"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import dynamic from "next/dynamic"
import { Building2, Link2, Redo2, Undo2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CLIMATE_ZONE_DESCRIPTIONS, type ClimateZone } from "@/lib/data/buildingCodes"
import { useWallCalculator } from "./context/WallCalculatorContext"
import { AssemblySetup } from "./AssemblySetup"
import { AssemblyActions } from "./AssemblyActions"
import { LayerEditor } from "./LayerEditor"
import { ResultsPanel } from "./ResultsPanel"
import { LiveWall } from "./LiveWall"
import { MaterialPalette } from "./MaterialPalette"
import { UpgradeSuggestions } from "./UpgradeSuggestions"
import { MobileScoreBar } from "./GradeBadge"
import { ConditionsCard } from "./ConditionsCard"
import MaterialDatabase from "@/app/components/material-database/MaterialDatabase"
import { LocationSelector } from "@/app/components/climate/LocationSelector"
import { ClimateDisplay } from "@/app/components/climate/ClimateDisplay"
import { ComplianceDashboard } from "@/app/components/compliance/ComplianceDashboard"
import ComparisonView from "@/app/components/comparison/ComparisonView"

// Heavy chart and 3D bundles load only when their tab or section renders.
const ProfileCharts = dynamic(() => import("./ProfileCharts").then((m) => m.ProfileCharts), {
  ssr: false,
  loading: () => (
    <div className="grid gap-6 xl:grid-cols-2">
      <div className="h-[398px] animate-pulse rounded-lg bg-muted sm:h-[406px] xl:h-[448px]" />
      <div className="h-[420px] animate-pulse rounded-lg bg-muted sm:h-[448px]" />
    </div>
  ),
})

const AnnualCheck = dynamic(() => import("./AnnualCheck").then((m) => m.AnnualCheck), {
  ssr: false,
  loading: () => <div className="h-[450px] animate-pulse rounded-lg bg-muted sm:h-[426px]" />,
})

const SensitivitySweep = dynamic(() => import("./components/SensitivitySweep").then((m) => m.SensitivitySweep), {
  ssr: false,
  loading: () => <div className="h-[300px] animate-pulse rounded-lg bg-muted sm:h-[288px]" />,
})

const WallVisualization3D = dynamic(() => import("./WallVisualization3D").then((m) => m.WallVisualization3D), {
  ssr: false,
  loading: () => <div className="h-[360px] animate-pulse rounded-lg bg-muted sm:h-[480px]" />,
})

const TABS = [
  { value: "assembly", label: "Assembly" },
  { value: "analysis", label: "Moisture" },
  { value: "climate", label: "Climate" },
  { value: "compliance", label: "Compliance" },
  { value: "comparison", label: "Compare" },
  { value: "materials", label: "Materials" },
  { value: "visualization", label: "3D view" },
] as const

/** Readable hash for each tab, and the reverse lookup. */
const TAB_HASH: Record<string, string> = {
  assembly: "assembly",
  analysis: "moisture",
  climate: "climate",
  compliance: "compliance",
  comparison: "compare",
  materials: "materials",
  visualization: "3d",
}
const HASH_TAB: Record<string, string> = Object.fromEntries(
  Object.entries(TAB_HASH).map(([tab, hash]) => [hash, tab])
)

export default function Calculator() {
  const [tab, setTab] = useState<string>("assembly")
  const {
    components,
    results,
    location,
    setLocation,
    setClimate,
    climateZone,
    setClimateZone,
    loadedFromLink,
    conditions,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useWallCalculator()

  // Read the tab from the hash after mount, and follow pasted links.
  useEffect(() => {
    const applyHash = () => {
      const hash = window.location.hash.replace(/^#/, "").toLowerCase()
      const next = HASH_TAB[hash]
      if (next) setTab(next)
    }
    applyHash()
    window.addEventListener("hashchange", applyHash)
    return () => window.removeEventListener("hashchange", applyHash)
  }, [])

  // Mirror the tab in the hash without adding history entries or scrolling.
  const changeTab = (value: string) => {
    setTab(value)
    const hash = TAB_HASH[value]
    if (hash && window.location.hash !== `#${hash}`) {
      history.replaceState(null, "", `#${hash}`)
    }
  }

  return (
    <Tabs value={tab} onValueChange={changeTab} className="gap-6">
      <div className="-mx-4 flex min-w-0 max-w-full items-center justify-start overflow-x-auto overflow-y-hidden px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0 print:hidden">
        <TabsList className="w-max shrink-0 justify-start">
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value} className="px-3">
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>

      <TabsContent value="assembly" className="space-y-6 pb-16 lg:pb-0">
        <div className="print:hidden">
          <MobileScoreBar uValue={results.uValue} hasLayers={results.hasLayers} condensing={results.profile.planes.some((p) => p.rate > 0)} />
        </div>
        {loadedFromLink && (
          <p className="flex items-center gap-2 rounded-md border bg-accent/50 px-3 py-2 text-sm">
            <Link2 className="size-4 text-primary" />
            Loaded a shared wall. Your previous wall was replaced; changes are saved in this browser.
          </p>
        )}
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-6">
            <Card className="gap-4">
              <CardContent>
                <div className="print:hidden">
                  <LiveWall
                    components={components}
                    profile={results.profile}
                    uValue={results.uValue}
                    layerResistances={results.layerResistances}
                    insideTemp={conditions.insideTemp}
                    outsideTemp={conditions.outsideTemp}
                  />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <CardTitle>Layers</CardTitle>
                  <CardDescription>From the room side outwards. Drag to reorder.</CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2 print:hidden">
                  <div className="flex">
                    <Button variant="ghost" size="icon-sm" onClick={undo} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl+Z)">
                      <Undo2 className="size-4" />
                    </Button>
                    <Button variant="ghost" size="icon-sm" onClick={redo} disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl+Y)">
                      <Redo2 className="size-4" />
                    </Button>
                  </div>
                  <AssemblyActions />
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="print:hidden">
                  <AssemblySetup />
                </div>
                <LayerEditor />
                <div className="print:hidden">
                  <MaterialPalette />
                </div>
              </CardContent>
            </Card>
            <div className="print:hidden">
              <UpgradeSuggestions />
            </div>
          </div>
          <div className="lg:sticky lg:top-20">
            <ResultsPanel onOpenAnalysis={() => setTab("analysis")} />
          </div>
        </div>
      </TabsContent>

      <TabsContent value="analysis" className="space-y-6">
        <ConditionsCard />
        <ProfileCharts />
        <AnnualCheck />
        <Card>
          <CardHeader>
            <CardTitle>Insulation thickness</CardTitle>
            <CardDescription>How the U-value changes with the thickness of the main insulation layer.</CardDescription>
          </CardHeader>
          <CardContent>
            <SensitivitySweep components={components} studWallConfig={results.studWallConfig} />
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="climate">
        <div className="grid gap-6 lg:grid-cols-2">
          <LocationSelector onLocationSelect={setLocation} currentLocation={location ?? undefined} />
          <ClimateDisplay
            lat={location?.lat ?? NaN}
            lon={location?.lon ?? NaN}
            locationName={location?.displayName}
            onClimateData={setClimate}
          />
        </div>
      </TabsContent>

      <TabsContent value="compliance">
        <Card>
          <CardHeader className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1.5">
              <CardTitle>Compliance</CardTitle>
              <CardDescription>Checks this wall against the requirements for a climate zone.</CardDescription>
            </div>
            <div className="grid w-full gap-1 sm:w-auto">
              <label htmlFor="climate-zone" className="text-xs font-medium text-muted-foreground">
                Climate zone
              </label>
              <Select value={String(climateZone)} onValueChange={(v) => setClimateZone(Number(v) as ClimateZone)}>
                <SelectTrigger id="climate-zone" className="w-full sm:w-72">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(CLIMATE_ZONE_DESCRIPTIONS).map(([zone, description]) => (
                    <SelectItem key={zone} value={zone}>
                      Zone {zone}: {String(description)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            <ComplianceDashboard components={components} studWallConfig={results.studWallConfig} climateZone={climateZone} />
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="comparison">
        <ComparisonView />
      </TabsContent>

      <TabsContent value="materials">
        <MaterialDatabase />
      </TabsContent>

      <TabsContent value="visualization">
        <Card>
          <CardHeader className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <CardTitle>3D view</CardTitle>
              <CardDescription>Drag to rotate. Red planes mark where condensation forms at the design conditions.</CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/houseSamplePage">
                <Building2 className="size-4" />
                Show on a house
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="print:hidden">
              <WallVisualization3D components={components} studWallConfig={results.studWallConfig} profile={results.profile} />
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  )
}
