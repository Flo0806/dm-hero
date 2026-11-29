import { describe, it, expect, beforeEach, vi } from 'vitest'

// When the player server can't be reached, the error has to say which one and why
const g = globalThis as Record<string, unknown>
g.useRuntimeConfig = () => ({ public: { stagingUrl: 'http://localhost:3002' } })
g.createError = (o: { statusCode: number, message: string }) => Object.assign(new Error(o.message), { statusCode: o.statusCode })

const { createRelayGame } = await import('../../server/utils/relay')
const keys = { signing: 's', exchange: 'e' }

beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}))

describe('creating the game on the player server', () => {
  it('names the server it could not reach and logs the cause', async () => {
    const cause = Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNREFUSED' } })
    g.$fetch = vi.fn().mockRejectedValue(cause)

    await expect(createRelayGame(keys)).rejects.toMatchObject({ statusCode: 502, message: 'Player server not reachable (http://localhost:3002)' })
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('http://localhost:3002'), cause)
  })

  it('says what the server answered when it refused', async () => {
    g.$fetch = vi.fn().mockRejectedValue(Object.assign(new Error('Too many requests'), { statusCode: 429 }))
    await expect(createRelayGame(keys)).rejects.toMatchObject({ statusCode: 502, message: 'Player server answered 429 (http://localhost:3002)' })
  })
})
