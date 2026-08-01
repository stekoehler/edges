/**
 * DecimalStepper — component/DOM behaviour.
 *
 * Reference example for the vitest layer: mounts a real Svelte component, drives it
 * the way a coach would, and asserts on rendered output. Pure-logic tests belong in
 * the vite-node `scripts/*-test.ts` suite instead.
 */
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/svelte'
import DecimalStepper from './DecimalStepper.svelte'

describe('DecimalStepper', () => {
  it('renders the formatted value', () => {
    render(DecimalStepper, { value: 2.5, format: (n: number) => n.toFixed(1) })
    expect(screen.getByText('2.5')).toBeTruthy()
  })

  it('renders emptyLabel when value is null', () => {
    render(DecimalStepper, { value: null, emptyLabel: '—' })
    expect(screen.getByText('—')).toBeTruthy()
  })

  it('steps up by one step and snaps the result', async () => {
    const onChange = vi.fn()
    const { getByLabelText } = render(DecimalStepper, {
      value: 2.5,
      step: 0.5,
      min: 0,
      max: 10,
      ariaLabel: 'GOE',
      onChange,
    })

    getByLabelText('Increase GOE').click()

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0]).toBeCloseTo(3)
  })

  it('disables the decrease button at min and does not fire onChange', () => {
    const onChange = vi.fn()
    const { getByLabelText } = render(DecimalStepper, {
      value: 0,
      min: 0,
      max: 10,
      step: 1,
      ariaLabel: 'GOE',
      onChange,
    })

    const decrease = getByLabelText('Decrease GOE') as HTMLButtonElement
    expect(decrease.disabled).toBe(true)

    decrease.click()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('does not mutate on step when readonly', () => {
    const onChange = vi.fn()
    const { getByLabelText } = render(DecimalStepper, {
      value: 5,
      min: 0,
      max: 10,
      step: 1,
      readonly: true,
      ariaLabel: 'GOE',
      onChange,
    })

    ;(getByLabelText('Increase GOE') as HTMLButtonElement).click()
    expect(onChange).not.toHaveBeenCalled()
  })
})
