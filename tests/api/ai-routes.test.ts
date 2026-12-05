import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { mockChatCompletion, mockDb } = vi.hoisted(() => ({
  mockChatCompletion: vi.fn(),
  mockDb: {
    insert: vi.fn(),
  },
}))

vi.mock("@/lib/ollama/client", () => ({
  chatCompletion: mockChatCompletion,
}))

vi.mock("@/lib/db", () => ({
  db: mockDb,
}))

import { POST as analyzePost } from "@/app/api/ai/analyze/route"
import { POST as simulatePost } from "@/app/api/ai/simulate/route"

describe("AI API routes", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe("POST /api/ai/analyze", () => {
    it("validates payload and returns AI analysis", async () => {
      mockChatCompletion.mockResolvedValue("Debris is in congested LEO.")

      const req = new NextRequest("http://localhost/api/ai/analyze", {
        method: "POST",
        body: JSON.stringify({
          name: "COSMOS DEB",
          noradId: 34454,
          objectType: "DEBRIS",
          apogeeKm: 800,
          perigeeKm: 780,
          inclinationDeg: 74,
          riskScore: 85,
          riskLevel: "CRITICAL",
          collisionProbability: 0.001,
          nearbyObjects: 5,
        }),
      })

      const res = await analyzePost(req)
      const json = await res.json()

      expect(res.status).toBe(200)
      expect(json).toEqual({ analysis: "Debris is in congested LEO." })
      expect(mockChatCompletion).toHaveBeenCalledTimes(1)
    })

    it("returns 500 on invalid request body", async () => {
      const req = new NextRequest("http://localhost/api/ai/analyze", {
        method: "POST",
        body: JSON.stringify({ name: "Missing fields" }),
      })

      const res = await analyzePost(req)
      expect(res.status).toBe(500)
    })
  })

  describe("POST /api/ai/simulate", () => {
    it("generates mission insights and stores simulation in DB", async () => {
      mockChatCompletion.mockResolvedValue("Delta-v ~180 m/s.")
      const stored = { id: "sim-1", name: "Cleanup Alpha", status: "simulated" }
      const returning = vi.fn().mockResolvedValue([stored])
      const values = vi.fn().mockReturnValue({ returning })
      mockDb.insert.mockReturnValue({ values })

      const req = new NextRequest("http://localhost/api/ai/simulate", {
        method: "POST",
        body: JSON.stringify({
          name: "Cleanup Alpha",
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
          ],
        }),
      })

      const res = await simulatePost(req)
      const json = await res.json()

      expect(res.status).toBe(200)
      expect(json).toEqual({
        simulation: stored,
        aiInsights: "Delta-v ~180 m/s.",
      })
      expect(mockDb.insert).toHaveBeenCalledTimes(1)
    })
  })
})
