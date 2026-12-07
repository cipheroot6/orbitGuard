import { describe, expect, it } from "vitest"
import {
  EARTH_RADIUS_KM,
  EARTH_RADIUS_SCENE,
  KM_TO_SCENE,
  MAX_PROPAGATE_PER_FRAME,
  MISS_DISTANCE_THRESHOLDS,
  OLLAMA_MODEL,
  RISK_THRESHOLDS,
  SPACE_TRACK_BASE,
  TLE_SYNC_INTERVAL_HOURS,
} from "@/lib/constants"

describe("constants", () => {
  it("defines consistent Earth and scene scaling constants", () => {
    expect(EARTH_RADIUS_KM).toBe(6371)
    expect(EARTH_RADIUS_SCENE).toBe(1)
    expect(KM_TO_SCENE).toBeCloseTo(1 / 6371, 10)
  })

  it("orders risk thresholds from LOW to CRITICAL", () => {
    expect(RISK_THRESHOLDS.LOW).toBeLessThan(RISK_THRESHOLDS.MEDIUM)
    expect(RISK_THRESHOLDS.MEDIUM).toBeLessThan(RISK_THRESHOLDS.HIGH)
    expect(RISK_THRESHOLDS.HIGH).toBeLessThan(RISK_THRESHOLDS.CRITICAL)
  })

  it("orders miss distance thresholds from ALERT to WARNING", () => {
    expect(MISS_DISTANCE_THRESHOLDS.ALERT).toBeLessThan(MISS_DISTANCE_THRESHOLDS.WATCH)
    expect(MISS_DISTANCE_THRESHOLDS.WATCH).toBeLessThan(MISS_DISTANCE_THRESHOLDS.WARNING)
  })

  it("exposes expected service and scheduling constants", () => {
    expect(SPACE_TRACK_BASE).toBe("https://www.space-track.org")
    expect(OLLAMA_MODEL).toBe("glm-5.3-flash:cloud")
    expect(MAX_PROPAGATE_PER_FRAME).toBe(500)
    expect(TLE_SYNC_INTERVAL_HOURS).toBe(6)
  })
})
