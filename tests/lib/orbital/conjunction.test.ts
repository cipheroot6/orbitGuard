import { describe, expect, it } from "vitest"
import { screenConjunctions } from "@/lib/orbital/conjunction"

const ISS_TLE = {
  line1: "1 25544U 98067A   24001.50000000  .00016717  00000-0  10270-3 0  9005",
  line2: "2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537",
}

// GEO satellite (~35,786 km altitude, well separated from LEO)
const GEO_TLE = {
  line1: "1 41866U 16071A   24001.50000000 -.00000271  00000-0  00000+0 0  9995",
  line2: "2 41866   0.0451 267.4561 0001412 183.4567 123.4567  1.00270123 26001",
}

describe("conjunction screening", () => {
  it("returns no conjunctions for empty or single-object catalogs", async () => {
    expect(await screenConjunctions([], 1, 5)).toEqual([])
    expect(
      await screenConjunctions(
        [
          {
            noradId: 25544,
            tleLine1: ISS_TLE.line1,
            tleLine2: ISS_TLE.line2,
            periodMinutes: 92,
          },
        ],
        1,
        5
      )
    ).toEqual([])
  })

  it("detects an ALERT conjunction when two objects share the same orbit", async () => {
    const events = await screenConjunctions(
      [
        {
          noradId: 30001,
          tleLine1: ISS_TLE.line1,
          tleLine2: ISS_TLE.line2,
          periodMinutes: 92,
        },
        {
          noradId: 25544,
          tleLine1: ISS_TLE.line1,
          tleLine2: ISS_TLE.line2,
          periodMinutes: 92,
        },
      ],
      1,
      5
    )

    expect(events).toHaveLength(1)
    expect(events[0].object1NoradId).toBe(25544)
    expect(events[0].object2NoradId).toBe(30001)
    expect(events[0].missDistanceKm).toBeCloseTo(0, 6)
    expect(events[0].severity).toBe("ALERT")
    expect(events[0].collisionProbability).toBeGreaterThan(0)
  })

  it("returns no conjunctions for well-separated LEO and GEO objects", async () => {
    const events = await screenConjunctions(
      [
        {
          noradId: 25544,
          tleLine1: ISS_TLE.line1,
          tleLine2: ISS_TLE.line2,
          periodMinutes: 92,
        },
        {
          noradId: 41866,
          tleLine1: GEO_TLE.line1,
          tleLine2: GEO_TLE.line2,
          periodMinutes: 1436,
        },
      ],
      1,
      5
    )

    expect(events).toEqual([])
  })
})
