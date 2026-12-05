import { NextRequest } from "next/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { mockFetchTLEData, mockDb } = vi.hoisted(() => ({
  mockFetchTLEData: vi.fn(),
  mockDb: {
    insert: vi.fn(),
  },
}))

vi.mock("@/lib/space-track/client", () => ({
  fetchTLEData: mockFetchTLEData,
}))

vi.mock("@/lib/db", () => ({
  db: mockDb,
}))

import { GET as cronTleSync } from "@/app/api/cron/tle-sync/route"
import { POST as tleSync } from "@/app/api/tle/sync/route"

describe("TLE Sync & Cron API routes", () => {
  const originalSecret = process.env.CRON_SECRET
  const originalAppUrl = process.env.NEXT_PUBLIC_APP_URL

  beforeEach(() => {
    vi.clearAllMocks()
    process.env.CRON_SECRET = "super-secret"
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000"
  })

  afterEach(() => {
    process.env.CRON_SECRET = originalSecret
    process.env.NEXT_PUBLIC_APP_URL = originalAppUrl
    vi.unstubAllGlobals()
  })

  describe("GET /api/cron/tle-sync", () => {
    it("rejects unauthorized requests without valid CRON_SECRET", async () => {
      const req = new NextRequest("http://localhost/api/cron/tle-sync", {
        headers: { authorization: "Bearer wrong" },
      })

      const res = await cronTleSync(req)
      expect(res.status).toBe(401)
    })

    it("triggers /api/tle/sync when authorized", async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        json: async () => ({ ok: true, fetched: 10 }),
      })
      vi.stubGlobal("fetch", fetchMock)

      const req = new NextRequest("http://localhost/api/cron/tle-sync", {
        headers: { authorization: "Bearer super-secret" },
      })

      const res = await cronTleSync(req)
      const json = await res.json()

      expect(res.status).toBe(200)
      expect(json).toEqual({ ok: true, fetched: 10 })
      expect(fetchMock).toHaveBeenCalledWith("http://localhost:3000/api/tle/sync", {
        method: "POST",
      })
    })
  })

  describe("POST /api/tle/sync", () => {
    it("fetches TLE records, upserts them, and records sync log", async () => {
      mockFetchTLEData.mockResolvedValue([
        {
          NORAD_CAT_ID: 25544,
          OBJECT_NAME: " ISS (ZARYA) ",
          OBJECT_ID: "1998-067A",
          TLE_LINE1: "L1",
          TLE_LINE2: "L2",
          OBJECT_TYPE: "PAYLOAD",
          COUNTRY_CODE: "ISS",
          LAUNCH_DATE: "1998-11-20",
          DECAY_DATE: null,
          PERIOD: 92.9,
          INCLINATION: 51.6,
          APOGEE: 422,
          PERIGEE: 418,
          RCS_SIZE: "LARGE",
        },
      ])

      const onConflictDoUpdate = vi.fn().mockResolvedValue(undefined)
      const values = vi.fn().mockReturnValue({ onConflictDoUpdate })
      mockDb.insert.mockReturnValue({ values })

      const res = await tleSync()
      const json = await res.json()

      expect(res.status).toBe(200)
      expect(json.ok).toBe(true)
      expect(json.fetched).toBe(1)
      expect(mockDb.insert).toHaveBeenCalledTimes(2)
    })

    it("logs error and returns 500 when Space-Track fetch fails", async () => {
      mockFetchTLEData.mockRejectedValue(new Error("Space-Track unavailable"))
      mockDb.insert.mockReturnValue({ values: vi.fn().mockResolvedValue(undefined) })

      const res = await tleSync()
      const json = await res.json()

      expect(res.status).toBe(500)
      expect(json).toEqual({ ok: false, error: "Space-Track unavailable" })
      expect(mockDb.insert).toHaveBeenCalledTimes(1)
    })
  })
})
