/**
 * Tells whether a form differs from its last saved state.
 * `state` returns the parts that would be lost on close; call `markSaved` when the
 * form was opened or saved, and `markSaved(part)` when one part finished loading -
 * edits the user made to the other parts in the meantime stay unsaved.
 */
export function useUnsavedGuard<T extends Record<string, unknown>>(state: () => T) {
  let saved: Record<string, string> | null = null

  const snapshot = () => Object.fromEntries(Object.entries(state()).map(([part, value]) => [part, JSON.stringify(value)]))

  return {
    markSaved: (part?: keyof T & string) => {
      const now = snapshot()
      saved = part && saved ? { ...saved, [part]: now[part]! } : now
    },
    isDirty: () => {
      if (!saved) return false
      const baseline = saved
      return Object.entries(snapshot()).some(([part, value]) => baseline[part] !== value)
    },
  }
}
