import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { chatCompletion } from "@/lib/ollama/client"

describe("ollama client", () => {
  const originalKey = process.env.OLLAMA_API_KEY

  beforeEach(() => {
    process.env.OLLAMA_API_KEY = "test-ollama-key"
  })

  afterEach(() => {
    process.env.OLLAMA_API_KEY = originalKey
    vi.unstubAllGlobals()
  })

  it("sends a chat completion request and returns message content", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ message: { content: "Assessment complete." } }),
    })
    vi.stubGlobal("fetch", fetchMock)

    const result = await chatCompletion(
      [{ role: "user", content: "Analyze debris" }],
      { maxTokens: 512, temperature: 0.2 }
    )

    expect(result).toBe("Assessment complete.")
    expect(fetchMock).toHaveBeenCalledTimes(1)

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toContain("/api/chat")
    expect(init.method).toBe("POST")
    expect(init.headers.Authorization).toBe("Bearer test-ollama-key")
    const body = JSON.parse(init.body)
    expect(body.model).toBe("glm-5.3-flash:cloud")
    expect(body.stream).toBe(false)
    expect(body.options).toEqual({ num_predict: 512, temperature: 0.2 })
  })

  it("returns empty string when response message content is missing", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({}),
      })
    )

    const result = await chatCompletion([{ role: "user", content: "Hi" }])
    expect(result).toBe("")
  })

  it("throws a descriptive error on non-OK HTTP responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        text: async () => "rate limited",
      })
    )

    await expect(
      chatCompletion([{ role: "user", content: "Hi" }])
    ).rejects.toThrow("Ollama Cloud error 429: rate limited")
  })
})
