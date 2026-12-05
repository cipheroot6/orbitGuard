import { describe, expect, it } from "vitest"
import { cn, formatDate, formatKm, formatProbability } from "@/lib/utils"

describe("utils", () => {
  describe("cn", () => {
    it("merges conditional class names and resolves Tailwind conflicts", () => {
      expect(cn("px-2 py-1", false && "hidden", "px-4")).toBe("py-1 px-4")
    })
  })

  describe("formatKm", () => {
    it("formats distances under 1000 km with one decimal", () => {
      expect(formatKm(420.36)).toBe("420.4 km")
      expect(formatKm(0)).toBe("0.0 km")
    })

    it("formats distances >= 1000 km using k km suffix", () => {
      expect(formatKm(1000)).toBe("1.0k km")
      expect(formatKm(35786)).toBe("35.8k km")
    })
  })

  describe("formatDate", () => {
    it("formats a Date into a readable US English timestamp", () => {
      const formatted = formatDate(new Date("2026-05-01T14:30:00Z"))
      expect(formatted).toContain("2026")
      expect(formatted).toContain("May")
    })
  })

  describe("formatProbability", () => {
    it("returns < 0.01% for very small probabilities", () => {
      expect(formatProbability(0)).toBe("< 0.01%")
      expect(formatProbability(0.00005)).toBe("< 0.01%")
    })

    it("formats probabilities >= 0.0001 as percentage with 4 decimals", () => {
      expect(formatProbability(0.0001)).toBe("0.0100%")
      expect(formatProbability(0.123456)).toBe("12.3456%")
    })
  })
})
