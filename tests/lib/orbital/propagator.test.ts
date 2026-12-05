import { describe, expect, it } from "vitest"
import {
  generateOrbitTrace,
  parseTLE,
  propagateMany,
  propagateSat,
} from "@/lib/orbital/propagator"

// Valid ISS TLE
const ISS_TLE = {
  line1: "1 25544U 98067A   24001.50000000  .00016717  00000-0  10270-3 0  9005",
  line2: "2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537",
}

describe("propagator", () => {
  it("parses a valid TLE into a satellite record", () => {
    const satrec = parseTLE(ISS_TLE)
    expect(satrec).toBeDefined()
    expect(satrec.satnum).toBe("25544")
  })

  it("propagates a valid satrec to scene-scaled orbital coordinates", () => {
    const satrec = parseTLE(ISS_TLE)
    const timestamp = new Date("2024-01-01T12:00:00Z")
    const pos = propagateSat(satrec, timestamp)

    expect(pos).not.toBeNull()
    expect(pos!.timestamp).toBe(timestamp)
    // LEO altitude ~400km => radius ~1.06 Earth radii in scene units
    const radius = Math.sqrt(pos!.x ** 2 + pos!.y ** 2 + pos!.z ** 2)
    expect(radius).toBeGreaterThan(1.02)
    expect(radius).toBeLessThan(1.15)
  })

  it("returns null when propagating an invalid satrec", () => {
    const badSatrec = parseTLE({ line1: "invalid", line2: "invalid" })
    const pos = propagateSat(badSatrec, new Date("2024-01-01T12:00:00Z"))
    expect(pos).toBeNull()
  })

  it("generates an orbit trace with the requested number of steps", () => {
    const trace = generateOrbitTrace(ISS_TLE, 92, 24)
    expect(trace.length).toBe(24)
    for (let i = 1; i < trace.length; i++) {
      expect(trace[i].timestamp.getTime()).toBeGreaterThan(
        trace[i - 1].timestamp.getTime()
      )
    }
  })

  it("batch propagates multiple objects keyed by NORAD ID", () => {
    const results = propagateMany([
      { noradId: 25544, tleLine1: ISS_TLE.line1, tleLine2: ISS_TLE.line2 },
      { noradId: 99999, tleLine1: "bad", tleLine2: "bad" },
    ])

    expect(results.has(25544)).toBe(true)
    expect(results.has(99999)).toBe(false)
  })
})
