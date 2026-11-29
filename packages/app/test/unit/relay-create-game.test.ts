import { describe, it, expect, beforeEach, vi } from 'vitest'

// When the player server can't be reached, the error has to say which one and why
const g = globalThis as Record<string, unknown>
g.useRuntimeConfig = () => ({ public: { stagingUrl: 'http://localhost:3002' } })
g.createError = (o: { statusCode: number, message: string, data?: unknown }) => Object.assign(new Error(o.message), { statusCode: o.statusCode, data: o.data })

const { createRelayGame, putRelayFile } = await import('../../server/utils/relay')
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

describe('uploading a file to the player server', () => {
  const auth = { relay_game_id: 'game', relay_dm_token: 'token' }
  const refuse = (message: string) => {
    g.$fetch = vi.fn().mockRejectedValue(Object.assign(new Error(message), { statusCode: 413, data: { message } }))
  }

  it('tells a full game storage apart from a file that is too large', async () => {
    refuse('Storage limit of this game reached')
    await expect(putRelayFile(auth, 'f', new Uint8Array(1))).rejects.toMatchObject({ statusCode: 413, data: { code: 'STORAGE_FULL' } })

    refuse('File too large')
    await expect(putRelayFile(auth, 'f', new Uint8Array(1))).rejects.toMatchObject({ statusCode: 413, data: { code: 'FILE_TOO_LARGE' } })
  })
})
