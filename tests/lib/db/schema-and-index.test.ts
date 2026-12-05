import { afterEach, describe, expect, it } from "vitest"
import { getDb } from "@/lib/db"
import {
  conjunctionEvents,
  debrisObjects,
  missionSimulations,
  missionStatusEnum,
  missionTypeEnum,
  objectTypeEnum,
  rcsSizeEnum,
  riskAssessments,
  riskLevelEnum,
  severityEnum,
  syncLogs,
} from "@/lib/db/schema"

describe("database schema and connection", () => {
  const originalUrl = process.env.DATABASE_URL

  afterEach(() => {
    process.env.DATABASE_URL = originalUrl
  })

  it("exports all expected Drizzle tables and enums", () => {
    expect(debrisObjects).toBeDefined()
    expect(riskAssessments).toBeDefined()
    expect(conjunctionEvents).toBeDefined()
    expect(missionSimulations).toBeDefined()
    expect(syncLogs).toBeDefined()

    expect(riskLevelEnum.enumValues).toEqual(["LOW", "MEDIUM", "HIGH", "CRITICAL"])
    expect(objectTypeEnum.enumValues).toEqual(["DEBRIS", "PAYLOAD", "ROCKET BODY", "UNKNOWN"])
    expect(rcsSizeEnum.enumValues).toEqual(["SMALL", "MEDIUM", "LARGE"])
    expect(missionTypeEnum.enumValues).toEqual(["CAPTURE", "DEORBIT", "NUDGE"])
    expect(missionStatusEnum.enumValues).toEqual(["draft", "simulated", "planned"])
    expect(severityEnum.enumValues).toEqual(["WARNING", "WATCH", "ALERT"])
  })

  it("throws a clear error when DATABASE_URL is missing", () => {
    delete process.env.DATABASE_URL
    expect(() => getDb()).toThrow("DATABASE_URL is not set")
  })
})
