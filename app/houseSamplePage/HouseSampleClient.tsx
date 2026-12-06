"use client"

import { useMemo } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { HouseVisualization } from "@/app/components/house-sample/HouseVisualization"
import { exampleWalls } from "@/app/components/calculator/types"
import { decodeWall, sanitizeWall, SHARE_PARAM, type SharedWall } from "@/lib/utils/sharing"

const fallbackWall: SharedWall = {
  components: exampleWalls[0].components,
  studWallType: exampleWalls[0].studWallType,
}

/** Wall from the link, else the one being edited in the calculator, else an example. */
function useWall(): { wall: SharedWall; source: "link" | "calculator" | "example" } {
  const searchParams = useSearchParams()
  const param = searchParams?.get(SHARE_PARAM)
  return useMemo(() => {
    const fromLink = decodeWall(param)
    if (fromLink?.components.length) return { wall: fromLink, source: "link" as const }
    try {
      const stored = JSON.parse(localStorage.getItem("wallu:calculator:v2") ?? "null")
      const fromCalculator = sanitizeWall(stored?.wall)
      if (fromCalculator?.components.some((c) => c.thickness > 0 && c.conductivity > 0)) {
        return { wall: fromCalculator, source: "calculator" as const }
      }
    } catch {
      // ignore corrupt storage
    }
    return { wall: fallbackWall, source: "example" as const }
  }, [param])
}

export default function HouseSampleClient() {
  const { wall, source } = useWall()
  const wallAssembly = useMemo(
    () => ({
      components: wall.components
        .filter((c) => c.thickness > 0)
        .map((component, index) => ({ ...component, id: index + 1 })),
      studWallType: wall.studWallType,
    }),
    [wall]
  )

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">House view</h1>
          <p className="text-sm text-muted-foreground">
            {source === "example"
              ? "Showing an example wall. Build your own in the calculator and it will appear here."
              : source === "link"
                ? "Showing the wall from the shared link."
                : "Showing the wall you are editing in the calculator."}
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/calculator">
            <ArrowLeft className="size-4" />
            Back to calculator
          </Link>
        </Button>
      </div>
      <HouseVisualization wallAssembly={wallAssembly} />
    </div>
  )
}
