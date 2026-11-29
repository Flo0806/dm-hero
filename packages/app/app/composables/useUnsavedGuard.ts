/**
 * Tells whether a form differs from its last saved state.
 * `state` returns everything that would be lost on close; call `markSaved` when
 * the form was opened, loaded or saved.
 */
export function useUnsavedGuard(state: () => unknown) {
  let saved: string | null = null

  return {
    markSaved: () => {
      saved = JSON.stringify(state())
    },
    isDirty: () => saved !== null && JSON.stringify(state()) !== saved,
  }
}
