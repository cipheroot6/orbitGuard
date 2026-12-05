import { describe, expect, it } from "vitest"
import {
  buildDebrisAnalysisPrompt,
  buildMissionSimulationPrompt,
} from "@/lib/ollama/prompts"

describe("ollama prompts", () => {
  describe("buildDebrisAnalysisPrompt", () => {
    it("includes all provided debris telemetry fields", () => {
      const prompt = buildDebrisAnalysisPrompt({
        name: "COSMOS 2251 DEB",
        noradId: 34454,
        objectType: "DEBRIS",
        apogeeKm: 820,
        perigeeKm: 790,
        inclinationDeg: 74.04,
        riskScore: 88,
        riskLevel: "CRITICAL",
        collisionProbability: 0.0012,
        nearbyObjects: 14,
      })

      expect(prompt).toContain("COSMOS 2251 DEB (NORAD ID: 34454)")
      expect(prompt).toContain("790km × 820km, 74.04° inclination")
      expect(prompt).toContain("88/100 (CRITICAL)")
      expect(prompt).toContain("1.20e-3")
      expect(prompt).toContain("Nearby Objects within 25km: 14")
    })

    it("falls back gracefully when nullable telemetry is missing", () => {
      const prompt = buildDebrisAnalysisPrompt({
        name: "UNKNOWN OBJ",
        noradId: 90001,
        objectType: "UNKNOWN",
        apogeeKm: null,
        perigeeKm: null,
        inclinationDeg: null,
        riskScore: 40,
        riskLevel: "MEDIUM",
        collisionProbability: null,
        nearbyObjects: 0,
      })

      expect(prompt).toContain("?km × ?km, ?° inclination")
      expect(prompt).toContain("Collision Probability: unknown")
    })
  })

  describe("buildMissionSimulationPrompt", () => {
    it("formats mission type and all target objects", () => {
      const prompt = buildMissionSimulationPrompt({
        missionType: "DEORBIT",
        targetObjects: [
          {
            name: "ENVISAT",
            noradId: 27386,
            apogeeKm: 774,
            perigeeKm: 772,
            objectType: "PAYLOAD",
            riskScore: 92,
          },
          {
            name: "SL-16 R/B",
            noradId: 22566,
            apogeeKm: null,
            perigeeKm: null,
            objectType: "ROCKET BODY",
            riskScore: 85,
          },
        ],
      })

      expect(prompt).toContain("Plan a DEORBIT mission")
      expect(prompt).toContain("ENVISAT (NORAD 27386): PAYLOAD, orbit 772×774km, risk 92/100")
      expect(prompt).toContain("SL-16 R/B (NORAD 22566): ROCKET BODY, orbit ?×?km, risk 85/100")
    })
  })
})
