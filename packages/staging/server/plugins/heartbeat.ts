// Well below the ~50 s after which proxies cut a silent connection
const HEARTBEAT_MS = 20_000

export default defineNitroPlugin((nitro) => {
  if (import.meta.prerender || process.env.NUXT_BUILD || process.env.NITRO_PRERENDER) return

  const timer = setInterval(sendHeartbeat, HEARTBEAT_MS)
  nitro.hooks.hook('close', () => clearInterval(timer))
})
