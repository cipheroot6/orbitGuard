import { describe, expect, it } from "vitest"
import {
  computeRiskScore,
  getOrbitRegime,
  probabilityToRiskLevel,
} from "@/lib/orbital/risk-engine"

describe("risk-engine", () => {
  describe("getOrbitRegime", () => {
    it("classifies LEO, MEO, GEO, and HEO by mean altitude", () => {
      expect(getOrbitRegime(420, 410)).toBe("LEO")
      expect(getOrbitRegime(20200, 20200)).toBe("MEO")
      expect(getOrbitRegime(35800, 35780)).toBe("GEO")
      expect(getOrbitRegime(40000, 38000)).toBe("HEO")
    })
  })

  describe("probabilityToRiskLevel", () => {
    it("maps collision probabilities to risk levels", () => {
      expect(probabilityToRiskLevel(1e-3)).toBe("CRITICAL")
      expect(probabilityToRiskLevel(5e-4)).toBe("HIGH")
      expect(probabilityToRiskLevel(1e-4)).toBe("HIGH")
      expect(probabilityToRiskLevel(5e-5)).toBe("MEDIUM")
      expect(probabilityToRiskLevel(1e-5)).toBe("MEDIUM")
      expect(probabilityToRiskLevel(1e-7)).toBe("LOW")
    })
  })

  describe("computeRiskScore", () => {
    it("scores maximum risk (100) for large low-LEO polar debris", () => {
      const score = computeRiskScore({
        noradId: 25544,
        apogeeKm: 500,
        perigeeKm: 480,
        inclinationDeg: 98,
        rcsSize: "LARGE",
        objectType: "DEBRIS",
      })
      expect(score).toBe(100)
    })

    it("scores lower risk for small high-altitude equatorial payloads", () => {
      const score = computeRiskScore({
        noradId: 40000,
        apogeeKm: 36500,
        perigeeKm: 36200,
        inclinationDeg: 2,
        rcsSize: "SMALL",
        objectType: "PAYLOAD",
      })
      // altitude >= 36000 (5) + SMALL (10) + PAYLOAD (10) + inc <= 45 (5) = 30
      expect(score).toBe(30)
    })

    it("handles intermediate brackets and unknown/null metadata", () => {
      const score = computeRiskScore({
        noradId: 12345,
        apogeeKm: 1500,
        perigeeKm: 1300,
        inclinationDeg: 60,
        rcsSize: null,
        objectType: "ROCKET BODY",
      })
      // altitude 1400 (<2000 -> 20) + null rcs (15) + ROCKET BODY (20) + inc 60 (>45 -> 10) = 65
      expect(score).toBe(65)
    })

    it("handles null orbital parameters safely", () => {
      const score = computeRiskScore({
        noradId: 99999,
        apogeeKm: null,
        perigeeKm: null,
        inclinationDeg: null,
        rcsSize: "MEDIUM",
        objectType: null,
      })
      // altitude 0 (<600 -> 30) + MEDIUM (20) + null type (15) + inc 0 (5) = 70
      expect(score).toBe(70)
    })
  })
})
