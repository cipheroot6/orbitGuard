import { EARTH_RADIUS_KM } from "@/lib/constants"

export interface DebrisAnalysisInput {
  name: string
  noradId: number
  objectType: string
  apogeeKm: number | null
  perigeeKm: number | null
  inclinationDeg: number | null
  riskScore: number
  riskLevel: string
  collisionProbability: number | null
  nearbyObjects: number
}

export interface MissionTargetInput {
  name: string
  noradId: number
  apogeeKm: number | null
  perigeeKm: number | null
  objectType: string
  riskScore: number
}

export interface MissionSimulationInput {
  name: string
  missionType: "CAPTURE" | "DEORBIT" | "NUDGE"
  targetObjects: MissionTargetInput[]
}

export interface MissionSimulationOutput {
  aiInsights: string
  estimatedDeltaVMs: number
  estimatedDurationDays: number
  estimatedRiskReductionPct: number
}

const MU_EARTH_KM3_S2 = 398600.4418

function getOrbitRegime(perigeeKm: number | null, apogeeKm: number | null): string {
  if (perigeeKm === null || apogeeKm === null) return "unknown orbital regime"
  if (apogeeKm - perigeeKm > 10000 && perigeeKm < 2000) return "HEO"
  const meanAlt = (perigeeKm + apogeeKm) / 2
  if (meanAlt < 2000) return "LEO"
  if (meanAlt < 35000) return "MEO"
  return "GEO"
}

function getMonitoringCadence(riskLevel: string): string {
  switch (riskLevel.toUpperCase()) {
    case "CRITICAL":
      return "Continuous screening (every 1–2 hours) with high-precision ephemeris updates."
    case "HIGH":
      return "Frequent screening (every 6 hours) aligned with Space-Track TLE updates."
    case "MEDIUM":
      return "Standard screening (every 12–24 hours) for conjunction trend monitoring."
    default:
      return "Routine catalog screening (every 24–48 hours)."
  }
}

function estimateDeorbitDeltaVMs(perigeeKm: number | null, apogeeKm: number | null): number {
  const alt = apogeeKm ?? perigeeKm ?? 700
  const r1 = EARTH_RADIUS_KM + alt
  const r2 = EARTH_RADIUS_KM + 180 // Target re-entry perigee
  if (r1 <= r2) return 25
  const vCirc = Math.sqrt(MU_EARTH_KM3_S2 / r1)
  const aTrans = (r1 + r2) / 2
  const vTransApo = Math.sqrt(MU_EARTH_KM3_S2 * (2 / r1 - 1 / aTrans))
  return Math.round((vCirc - vTransApo) * 1000)
}

/**
 * Generates a deterministic technical risk briefing from orbital debris metrics.
 */
export function generateDebrisAnalysis(debris: DebrisAnalysisInput): string {
  const regime = getOrbitRegime(debris.perigeeKm, debris.apogeeKm)
  const orbitStr = `${debris.perigeeKm ?? "?"}×${debris.apogeeKm ?? "?"} km`
  const incStr = debris.inclinationDeg !== null ? `${debris.inclinationDeg.toFixed(1)}°` : "unknown"
  const pcStr = debris.collisionProbability !== null ? debris.collisionProbability.toExponential(2) : "not computed"
  const highRisk = debris.riskLevel === "CRITICAL" || debris.riskLevel === "HIGH"

  const summary = highRisk
    ? `${debris.name} (NORAD ${debris.noradId}) is a ${debris.riskLevel}-risk ${debris.objectType} in ${regime} (${orbitStr}, ${incStr} inclination) scoring ${debris.riskScore}/100. Its orbital corridor and proximity to ${debris.nearbyObjects} nearby tracked object(s) make it an active collision hazard.`
    : `${debris.name} (NORAD ${debris.noradId}) is a ${debris.riskLevel}-risk ${debris.objectType} in ${regime} (${orbitStr}, ${incStr} inclination) with a composite score of ${debris.riskScore}/100. Current conjunction density (${debris.nearbyObjects} nearby object(s)) indicates manageable near-term collision exposure.`

  const factors: string[] = []
  if (regime === "LEO" && (debris.perigeeKm ?? 0) >= 650 && (debris.apogeeKm ?? 0) <= 1050) {
    factors.push("Resides in the congested 650–1,050 km LEO shell with minimal natural atmospheric decay")
  } else {
    factors.push(`Operates in ${regime} (${orbitStr})`)
  }
  if (debris.inclinationDeg !== null && debris.inclinationDeg >= 70 && debris.inclinationDeg <= 105) {
    factors.push(`High-traffic polar/sun-synchronous inclination (${incStr})`)
  }
  if (debris.objectType === "DEBRIS" || debris.objectType === "ROCKET BODY") {
    factors.push(`Uncontrolled ${debris.objectType.toLowerCase()} unable to perform avoidance maneuvers`)
  }
  if (debris.nearbyObjects > 0) {
    factors.push(`${debris.nearbyObjects} cataloged object(s) within 25 km screening volume (Pc: ${pcStr})`)
  } else {
    factors.push(`Collision probability estimate: ${pcStr}`)
  }

  const adrRecommendation =
    debris.riskScore >= 75 || debris.riskLevel === "CRITICAL"
      ? "Strongly recommended: high score and persistent orbital lifetime justify prioritization for an active debris removal (ADR) capture or deorbit mission."
      : debris.riskScore >= 50
        ? "Candidate for batched ADR if co-planar with higher-priority targets; otherwise continue passive tracking."
        : "Not currently justified for dedicated ADR; natural decay or routine monitoring is sufficient."

  return [
    `**1. Summary**\n${summary}`,
    `**2. Primary Risk Factors**\n${factors.map((f) => `- ${f}`).join("\n")}`,
    `**3. Recommended Monitoring Cadence**\n${getMonitoringCadence(debris.riskLevel)}`,
    `**4. Active Debris Removal (ADR)**\n${adrRecommendation}`,
  ].join("\n\n")
}

/**
 * Generates deterministic mission planning insights and quantitative estimates.
 */
export function generateMissionSimulation(mission: MissionSimulationInput): MissionSimulationOutput {
  const targets = mission.targetObjects
  const sortedTargets = [...targets].sort((a, b) => {
    const altA = ((a.perigeeKm ?? 700) + (a.apogeeKm ?? 700)) / 2
    const altB = ((b.perigeeKm ?? 700) + (b.apogeeKm ?? 700)) / 2
    return altA - altB || b.riskScore - a.riskScore
  })

  const baseDeltaVPerTarget = sortedTargets.map((t) => {
    if (mission.missionType === "NUDGE") return 15
    if (mission.missionType === "CAPTURE") return 90
    return estimateDeorbitDeltaVMs(t.perigeeKm, t.apogeeKm)
  })

  const totalDeltaV =
    baseDeltaVPerTarget.reduce((sum, dv) => sum + dv, 0) +
    Math.max(0, sortedTargets.length - 1) * 65 // Phasing & rendezvous margin between targets

  const estimatedDurationDays =
    mission.missionType === "NUDGE"
      ? Math.max(7, sortedTargets.length * 10)
      : Math.max(21, sortedTargets.length * 35)

  const avgRisk =
    sortedTargets.length > 0
      ? sortedTargets.reduce((sum, t) => sum + t.riskScore, 0) / sortedTargets.length
      : 50

  const baseReduction =
    mission.missionType === "DEORBIT" ? 88 : mission.missionType === "CAPTURE" ? 80 : 42
  const estimatedRiskReductionPct = Math.min(96, Math.round(baseReduction + (avgRisk - 50) * 0.12))

  const feasibility =
    sortedTargets.length <= 3
      ? `Feasible for a single servicer spacecraft executing a ${mission.missionType} profile across ${sortedTargets.length} target(s).`
      : `Moderately complex: ${sortedTargets.length} targets require multi-phase rendezvous and significant propellant margin, or splitting into two launches.`

  const sequenceText = sortedTargets
    .map(
      (t, i) =>
        `${i + 1}. **${t.name}** (NORAD ${t.noradId}) — ${t.perigeeKm ?? "?"}×${t.apogeeKm ?? "?"} km, risk ${t.riskScore}/100`
    )
    .join("\n")

  const challenges =
    mission.missionType === "NUDGE"
      ? "Timing impulse burns accurately against conjunction TCA uncertainty and avoiding secondary debris generation."
      : "Uncontrolled target tumble rates, non-cooperative rendezvous/capture dynamics, and RAAN drift phasing between targets."

  const aiInsights = [
    `**1. Mission Feasibility**\n${feasibility}`,
    `**2. Launch Window Considerations**\nTarget direct insertion into the lowest-altitude target's orbital plane to minimize RAAN plane-change penalties and leverage J2 nodal precession for phasing.`,
    `**3. Estimated Delta-V Budget**\n~${totalDeltaV} m/s total (${mission.missionType} maneuvers + rendezvous/phasing margin), with an estimated mission duration of ~${estimatedDurationDays} days.`,
    `**4. Target Sequencing (Altitude-Optimized)**\n${sequenceText}`,
    `**5. Expected Risk Reduction**\n~${estimatedRiskReductionPct}% reduction in local collision risk across the targeted orbital corridor.`,
    `**6. Key Technical Challenges**\n${challenges}`,
  ].join("\n\n")

  return {
    aiInsights,
    estimatedDeltaVMs: totalDeltaV,
    estimatedDurationDays,
    estimatedRiskReductionPct,
  }
}
