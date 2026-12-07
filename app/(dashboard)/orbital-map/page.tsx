"use client"

import { useState, useEffect } from "react"
import dynamic from "next/dynamic"
import ReactMarkdown from "react-markdown"
import RiskLegend from "@/components/visualization/RiskLegend"
import type { RiskLevel } from "@/types"

// Dynamically import Three.js scene so it only runs on the client
const OrbitalScene = dynamic(
  () => import("@/components/visualization/OrbitalScene"),
  { ssr: false, loading: () => <div className="w-full h-full flex items-center justify-center bg-black/90 text-white">Loading Orbital Scene...</div> }
)

interface DebrisApiRow {
  debris: {
    noradId: number
    name: string
    objectType: string | null
    tleLine1: string
    tleLine2: string
    apogeeKm: number | null
    perigeeKm: number | null
    inclinationDeg: number | null
    periodMinutes: number | null
    rcsSize: string | null
  }
  risk: {
    riskScore?: number | null
    riskLevel?: RiskLevel | null
    collisionProbability?: number | null
    nearbyObjectCount?: number | null
  } | null
}

interface SceneDebrisItem {
  noradId: number
  name: string
  objectType: string
  tleLine1: string
  tleLine2: string
  apogeeKm: number | null
  perigeeKm: number | null
  inclinationDeg: number | null
  periodMinutes: number | null
  rcsSize: string | null
  riskScore: number
  riskLevel: RiskLevel
  collisionProbability: number | null
  nearbyObjects: number
}

export default function OrbitalMapPage() {
  const [debris, setDebris] = useState<SceneDebrisItem[]>([])
  const [selectedNoradId, setSelectedNoradId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [analysis, setAnalysis] = useState<string | null>(null)
  const [analyzing, setAnalyzing] = useState(false)

  const handleSelect = (noradId: number | null) => {
    setSelectedNoradId(noradId)
    setAnalysis(null)
  }

  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch("/api/debris?limit=5000")
        const data: DebrisApiRow[] = await res.json()
        
        // Transform for the 3D scene
        const sceneData: SceneDebrisItem[] = data.map((d) => ({
          noradId: d.debris.noradId,
          name: d.debris.name,
          objectType: d.debris.objectType || "UNKNOWN",
          tleLine1: d.debris.tleLine1,
          tleLine2: d.debris.tleLine2,
          apogeeKm: d.debris.apogeeKm,
          perigeeKm: d.debris.perigeeKm,
          inclinationDeg: d.debris.inclinationDeg,
          periodMinutes: d.debris.periodMinutes,
          rcsSize: d.debris.rcsSize,
          riskScore: d.risk?.riskScore ?? 0,
          riskLevel: d.risk?.riskLevel || "LOW",
          collisionProbability: d.risk?.collisionProbability ?? null,
          nearbyObjects: d.risk?.nearbyObjectCount ?? 0,
        }))
        
        setDebris(sceneData)
      } catch (err) {
        console.error("Failed to load debris", err)
      } finally {
        setLoading(false)
      }
    }
    
    loadData()
  }, [])

  const selectedObject = selectedNoradId
    ? debris.find((d) => d.noradId === selectedNoradId) ?? null
    : null

  async function handleAnalyze() {
    if (!selectedObject) return
    setAnalyzing(true)
    try {
      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: selectedObject.name,
          noradId: selectedObject.noradId,
          objectType: selectedObject.objectType,
          apogeeKm: selectedObject.apogeeKm,
          perigeeKm: selectedObject.perigeeKm,
          inclinationDeg: selectedObject.inclinationDeg,
          riskScore: selectedObject.riskScore,
          riskLevel: selectedObject.riskLevel,
          collisionProbability: selectedObject.collisionProbability,
          nearbyObjects: selectedObject.nearbyObjects,
        }),
      })
      const data = await res.json()
      setAnalysis(data.analysis ?? data.error ?? "Analysis unavailable")
    } catch {
      setAnalysis("Failed to run analysis.")
    } finally {
      setAnalyzing(false)
    }
  }

  return (
    <div className="relative w-full h-full bg-black">
      {/* 3D Scene */}
      <div className="absolute inset-0">
        {!loading && (
          <OrbitalScene
            debris={debris}
            selectedNoradId={selectedNoradId}
            onSelect={handleSelect}
          />
        )}
      </div>

      {/* Overlays */}
      <div className="absolute top-4 left-4 z-10 pointer-events-none">
        <h2 className="text-white text-xl font-bold drop-shadow-md">Live Orbital Map</h2>
        <p className="text-white/70 text-sm drop-shadow-md">
          {loading ? "Loading telemetry..." : `Tracking ${debris.length} objects in real-time`}
        </p>
      </div>

      <div className="absolute bottom-4 left-4 z-10">
        <RiskLegend />
      </div>
      
      {/* Interaction Panel */}
      <div className="absolute top-4 right-4 z-10 w-80 bg-background/90 backdrop-blur-md border rounded-xl shadow-2xl p-4 flex flex-col gap-4">
        <h3 className="font-semibold border-b pb-2">Analysis Panel</h3>
        <p className="text-sm text-muted-foreground">
          Drag to rotate Earth. Scroll to zoom.
        </p>
        
        {/* Selected object data */}
        {selectedObject ? (
          <div className="p-3 bg-accent rounded-lg border text-sm space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-semibold text-white">{selectedObject.name}</div>
                <div className="text-xs text-muted-foreground">NORAD {selectedObject.noradId} · {selectedObject.objectType}</div>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-white/10">
                {selectedObject.riskLevel} ({selectedObject.riskScore})
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1 text-xs text-muted-foreground pt-1 border-t border-white/10">
              <span>Inclination: {selectedObject.inclinationDeg !== null ? `${selectedObject.inclinationDeg.toFixed(1)}°` : "—"}</span>
              <span>Period: {selectedObject.periodMinutes !== null ? `${selectedObject.periodMinutes.toFixed(1)}m` : "—"}</span>
              <span>RCS: {selectedObject.rcsSize ?? "—"}</span>
              <span>Nearby: {selectedObject.nearbyObjects}</span>
            </div>
            <button
              onClick={handleAnalyze}
              disabled={analyzing}
              className="w-full mt-1 rounded-md bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-medium py-1.5 px-3 transition-colors"
            >
              {analyzing ? "Analyzing..." : "Analyze Risk"}
            </button>
            {analysis && (
              <div className="mt-2 max-h-56 overflow-y-auto text-xs text-white/90 border-t border-white/10 pt-2 space-y-2 [&_strong]:text-white [&_strong]:font-semibold [&_ul]:list-disc [&_ul]:pl-4 [&_ul]:space-y-1 [&_p]:leading-relaxed">
                <ReactMarkdown>{analysis}</ReactMarkdown>
              </div>
            )}
          </div>
        ) : (
          <div className="p-3 bg-muted/50 rounded-lg border border-dashed text-sm text-muted-foreground text-center">
            Click any object in orbit to inspect
          </div>
        )}
      </div>
    </div>
  )
}
