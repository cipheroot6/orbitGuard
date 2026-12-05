import { beforeEach, describe, expect, it, vi } from "vitest"

const { mockDb } = vi.hoisted(() => ({
  mockDb: {
    select: vi.fn(),
    insert: vi.fn(),
  },
}))

vi.mock("@/lib/db", () => ({
  db: mockDb,
}))

import { getActiveConjunctions, insertConjunctionEvent } from "@/lib/db/queries/conjunctions"
import {
  getAllDebris,
  getDebrisByNoradId,
  getHighRiskDebris,
  upsertDebrisObjects,
} from "@/lib/db/queries/debris"

function createChain(resolvedValue: unknown) {
  const chain: Record<string, unknown> = {}
  const methods = ["from", "innerJoin", "where", "orderBy", "limit", "values", "onConflictDoUpdate"]
  for (const method of methods) {
    chain[method] = vi.fn(() => chain)
  }
  chain.then = (resolve: (val: unknown) => void) => Promise.resolve(resolvedValue).then(resolve)
  return chain
}

describe("db queries", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("getActiveConjunctions queries unresolved future conjunctions", async () => {
    const rows = [{ id: "c1", severity: "ALERT" }]
    mockDb.select.mockReturnValue(createChain(rows))

    const result = await getActiveConjunctions()
    expect(result).toEqual(rows)
    expect(mockDb.select).toHaveBeenCalledTimes(1)
  })

  it("insertConjunctionEvent inserts conjunction payload", async () => {
    const insertChain = createChain({ rowCount: 1 })
    mockDb.insert.mockReturnValue(insertChain)

    await insertConjunctionEvent({
      object1Id: "u1",
      object2Id: "u2",
      timeOfClosestApproach: new Date(),
      missDistanceKm: 0.4,
      severity: "WATCH",
    })

    expect(mockDb.insert).toHaveBeenCalledTimes(1)
  })

  it("getAllDebris and getHighRiskDebris return queried rows", async () => {
    mockDb.select.mockReturnValueOnce(createChain([{ noradId: 25544 }]))
    expect(await getAllDebris(10)).toEqual([{ noradId: 25544 }])

    mockDb.select.mockReturnValueOnce(createChain([{ debris: { noradId: 1 }, risk: { riskScore: 90 } }]))
    expect(await getHighRiskDebris()).toHaveLength(1)
  })

  it("getDebrisByNoradId returns first match or null", async () => {
    mockDb.select.mockReturnValueOnce(createChain([{ noradId: 25544 }]))
    expect(await getDebrisByNoradId(25544)).toEqual({ noradId: 25544 })

    mockDb.select.mockReturnValueOnce(createChain([]))
    expect(await getDebrisByNoradId(99999)).toBeNull()
  })

  it("upsertDebrisObjects executes upsert on conflict", async () => {
    mockDb.insert.mockReturnValue(createChain({ rowCount: 1 }))

    await upsertDebrisObjects([
      {
        noradId: 25544,
        name: "ISS",
        tleLine1: "1 25544U ...",
        tleLine2: "2 25544  ...",
      },
    ])

    expect(mockDb.insert).toHaveBeenCalledTimes(1)
  })
})
