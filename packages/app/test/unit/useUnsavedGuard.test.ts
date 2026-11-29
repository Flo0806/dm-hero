import { describe, it, expect } from 'vitest'
import { ref } from 'vue'
import { useUnsavedGuard } from '../../app/composables/useUnsavedGuard'

// A dialog must know whether closing it would lose input
describe('useUnsavedGuard', () => {
  const setup = () => {
    const form = ref({ title: 'Session 1', notes: '' })
    const attendance = ref<Record<number, boolean>>({ 7: true })
    const guard = useUnsavedGuard(() => ({ form: form.value, attendance: attendance.value }))
    return { form, attendance, guard }
  }

  it('is clean right after the state was marked as saved', () => {
    const { guard } = setup()
    guard.markSaved()
    expect(guard.isDirty()).toBe(false)
  })

  it('notices a change in any part of the state, also a nested one', () => {
    const { form, attendance, guard } = setup()
    guard.markSaved()

    form.value.notes = 'The party met the dragon'
    expect(guard.isDirty()).toBe(true)

    form.value.notes = ''
    expect(guard.isDirty()).toBe(false)

    attendance.value[7] = false
    expect(guard.isDirty()).toBe(true)
  })

  it('is clean again once the changed state is marked as saved', () => {
    const { form, guard } = setup()
    guard.markSaved()
    form.value.title = 'Session 2'
    guard.markSaved()
    expect(guard.isDirty()).toBe(false)
  })

  it('marking one part as saved keeps edits made elsewhere in the meantime', () => {
    const { form, attendance, guard } = setup()
    guard.markSaved()

    // The user types while the attendance is still loading
    form.value.notes = 'typed during loading'
    attendance.value[7] = false
    guard.markSaved('attendance')

    expect(guard.isDirty()).toBe(true)
    form.value.notes = ''
    expect(guard.isDirty()).toBe(false)
  })

  it('is not dirty before anything was marked: nothing is open yet', () => {
    expect(setup().guard.isDirty()).toBe(false)
  })
})
