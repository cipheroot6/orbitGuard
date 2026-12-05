import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { fetchObjectByNoradId, fetchTLEData } from "@/lib/space-track/client"

describe("space-track client", () => {
  const originalUser = process.env.SPACE_TRACK_USERNAME
  const originalPass = process.env.SPACE_TRACK_PASSWORD

  beforeEach(() => {
    process.env.SPACE_TRACK_USERNAME = "user@example.com"
    process.env.SPACE_TRACK_PASSWORD = "secret"
  })

  afterEach(() => {
    process.env.SPACE_TRACK_USERNAME = originalUser
    process.env.SPACE_TRACK_PASSWORD = originalPass
    vi.unstubAllGlobals()
  })

  it("authenticates and fetches TLE records", async () => {
    const sampleRecords = [{ NORAD_CAT_ID: 25544, OBJECT_NAME: "ISS (ZARYA)" }]
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ "set-cookie": "chocolatechip=abc123; Path=/; HttpOnly" }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => sampleRecords,
      })
    vi.stubGlobal("fetch", fetchMock)

    const data = await fetchTLEData(250)

    expect(data).toEqual(sampleRecords)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls[0][0]).toBe("https://www.space-track.org/ajaxauth/login")
    expect(fetchMock.mock.calls[1][0]).toContain("/limit/250/format/json")
    expect(fetchMock.mock.calls[1][1].headers.Cookie).toBe("chocolatechip=abc123")
  })

  it("fetches a single object by NORAD ID and returns null if not found", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ "set-cookie": "chocolatechip=xyz789; Path=/" }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      })
    vi.stubGlobal("fetch", fetchMock)

    const obj = await fetchObjectByNoradId(99999)
    expect(obj).toBeNull()
    expect(fetchMock.mock.calls[1][0]).toContain("/NORAD_CAT_ID/99999/format/json")
  })

  it("throws when login fails or session cookie is missing", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 401,
      })
    )
    await expect(fetchTLEData()).rejects.toThrow("Space-Track login failed: 401")

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ "set-cookie": "other=123" }),
      })
    )
    await expect(fetchTLEData()).rejects.toThrow("Session cookie not found in response")
  })
})
