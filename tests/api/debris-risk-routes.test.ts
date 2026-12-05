import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { mockDb } = vi.hoisted(() => ({
  mockDb: {
    select: vi.fn(),
    delete: vi.fn(),
    insert: vi.fn(),
  },
}))

vi.mock("@/lib/db", () => ({
  db: mockDb,
}))

import { GET as getDebris } from "@/app/api/debris/route"
import { POST as recomputeRisk } from "@/app/api/risk/route"
import { GET as getTopRisk } from "@/app/api/risk/top/route"

function createSelectChain(resolvedValue: unknown) {
  const chain: Record<string, unknown> = {}
  for (const method of ["from", "leftJoin", "innerJoin", "limit", "where", "orderBy", "$dynamic"]) {
    chain[method] = vi.fn(() => chain)
  }
  chain.then = (resolve: (val: unknown) => void) => Promise.resolve(resolvedValue).then(resolve)
  return chain
}

describe("Debris & Risk API routes", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe("GET /api/debris", () => {
    it("returns debris list and applies risk filter when provided", async () => {
      const rows = [{ debris: { noradId: 25544 }, risk: { riskLevel: "HIGH" } }]
      const chain = createSelectChain(rows)
      mockDb.select.mockReturnValue(chain)

      const req = new NextRequest("http://localhost/api/debris?risk=HIGH,CRITICAL&limit=50")
      const res = await getDebris(req)
      const json = await res.json()

      expect(res.status).toBe(200)
      expect(json).toEqual(rows)
      expect(chain.where).toHaveBeenCalledTimes(1)
      expect(chain.limit).toHaveBeenCalledWith(50)
    })

    it("returns 500 when database query fails", async () => {
      mockDb.select.mockImplementation(() => {
        throw new Error("DB down")
      })

      const req = new NextRequest("http://localhost/api/debris")
      const res = await getDebris(req)
      expect(res.status).toBe(500)
    })
  })

  describe("GET /api/risk/top", () => {
    it("returns top 10 risky objects", async () => {
      const topRows = [{ noradId: 34454, riskScore: 95 }]
      mockDb.select.mockReturnValue(createSelectChain(topRows))

      const res = await getTopRisk()
      const json = await res.json()

      expect(res.status).toBe(200)
      expect(json).toEqual(topRows)
    })
  })

  describe("POST /api/risk", () => {
    it("recomputes risk scores and replaces assessments", async () => {
      const debrisRows = [
        {
          id: "d1",
          noradId: 34454,
          apogeeKm: 500,
          perigeeKm: 480,
          inclinationDeg: 90,
          rcsSize: "LARGE",
          objectType: "DEBRIS",
        },
      ]
      mockDb.select.mockReturnValue(createSelectChain(debrisRows))
      mockDb.delete.mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) })
      mockDb.insert.mockReturnValue({ values: vi.fn().mockResolvedValue(undefined) })

      const req = new NextRequest("http://localhost/api/risk", { method: "POST" })
      const res = await recomputeRisk(req)
      const json = await res.json()

      expect(res.status).toBe(200)
      expect(json).toEqual({ updated: 1 })
      expect(mockDb.delete).toHaveBeenCalledTimes(1)
      expect(mockDb.insert).toHaveBeenCalledTimes(1)
    })

    it("returns updated: 0 when debris catalog is empty", async () => {
      mockDb.select.mockReturnValue(createSelectChain([]))

      const req = new NextRequest("http://localhost/api/risk", { method: "POST" })
      const res = await recomputeRisk(req)
      const json = await res.json()

      expect(res.status).toBe(200)
      expect(json).toEqual({ updated: 0 })
      expect(mockDb.delete).not.toHaveBeenCalled()
      expect(mockDb.insert).not.toHaveBeenCalled()
    })
  })
})
