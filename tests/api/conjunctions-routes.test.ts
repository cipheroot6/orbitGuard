import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { mockGetActiveConjunctions, mockScreenConjunctions, mockDb } = vi.hoisted(() => ({
  mockGetActiveConjunctions: vi.fn(),
  mockScreenConjunctions: vi.fn(),
  mockDb: {
    select: vi.fn(),
    delete: vi.fn(),
    insert: vi.fn(),
  },
}))

vi.mock("@/lib/db/queries/conjunctions", () => ({
  getActiveConjunctions: mockGetActiveConjunctions,
}))

vi.mock("@/lib/orbital/conjunction", () => ({
  screenConjunctions: mockScreenConjunctions,
}))

vi.mock("@/lib/db", () => ({
  db: mockDb,
}))

import { GET as getConjunctions } from "@/app/api/conjunctions/route"
import { POST as analyzeConjunctions } from "@/app/api/conjunctions/analyze/route"

function createSelectChain(resolvedValue: unknown) {
  const chain: Record<string, unknown> = {}
  for (const method of ["from", "innerJoin", "orderBy", "limit"]) {
    chain[method] = vi.fn(() => chain)
  }
  chain.then = (resolve: (val: unknown) => void) => Promise.resolve(resolvedValue).then(resolve)
  return chain
}

describe("Conjunctions API routes", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe("GET /api/conjunctions", () => {
    it("returns active conjunctions", async () => {
      const events = [{ id: "c1", severity: "ALERT" }]
      mockGetActiveConjunctions.mockResolvedValue(events)

      const res = await getConjunctions()
      const json = await res.json()

      expect(res.status).toBe(200)
      expect(json).toEqual(events)
    })

    it("returns 500 when fetching fails", async () => {
      mockGetActiveConjunctions.mockRejectedValue(new Error("Query failed"))

      const res = await getConjunctions()
      expect(res.status).toBe(500)
    })
  })

  describe("POST /api/conjunctions/analyze", () => {
    it("screens top risky objects, clears stale events, and inserts new conjunctions", async () => {
      mockDb.select.mockReturnValue(
        createSelectChain([
          { id: "u1", noradId: 25544, tleLine1: "L1", tleLine2: "L2", periodMinutes: 92 },
          { id: "u2", noradId: 30001, tleLine1: "L1", tleLine2: "L2", periodMinutes: 92 },
        ])
      )
      mockScreenConjunctions.mockResolvedValue([
        {
          object1NoradId: 25544,
          object2NoradId: 30001,
          timeOfClosestApproach: new Date("2026-05-01T00:00:00Z"),
          missDistanceKm: 0.15,
          relativeSpeedKms: 14.2,
          collisionProbability: 0.0002,
          severity: "ALERT",
        },
      ])
      mockDb.delete.mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) })
      mockDb.insert.mockReturnValue({ values: vi.fn().mockResolvedValue(undefined) })

      const req = new NextRequest("http://localhost/api/conjunctions/analyze", { method: "POST" })
      const res = await analyzeConjunctions(req)
      const json = await res.json()

      expect(res.status).toBe(200)
      expect(json).toEqual({ screenedPairs: 1, conjunctionsFound: 1 })
      expect(mockDb.delete).toHaveBeenCalledTimes(1)
      expect(mockDb.insert).toHaveBeenCalledTimes(1)
    })
  })
})
