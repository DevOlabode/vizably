import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import ProblemView from '../views/ProblemView'
import { toScanViewModel } from '../lib/scanAdapter'
import { scanResultFixture } from './fixtures/scanResult'

const vm = toScanViewModel(scanResultFixture, 'https://example.com')
const contrast = vm.categories[0].problems[0]

describe('ProblemView', () => {
  it('renders name, severity, WCAG criterion and occurrence count', () => {
    render(<ProblemView problem={contrast} onBack={() => {}} />)

    expect(screen.getByText('Elements must meet minimum color contrast ratio thresholds')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /serious severity/i })).toBeInTheDocument()
    expect(screen.getByText('WCAG 1.4.3')).toBeInTheDocument()
    expect(screen.getByText('6 occurrences')).toBeInTheDocument()
  })

  it('renders the root cause and offending code', () => {
    render(<ProblemView problem={contrast} onBack={() => {}} />)

    expect(screen.getByText('Root cause')).toBeInTheDocument()
    expect(screen.getByText(contrast.rootCause)).toBeInTheDocument()
    expect(screen.getByText(contrast.code)).toBeInTheDocument()
  })

  it('renders numbered fix steps', () => {
    render(<ProblemView problem={contrast} onBack={() => {}} />)

    expect(screen.getByText('How to fix')).toBeInTheDocument()
    expect(screen.getByText(contrast.solution[0])).toBeInTheDocument()
  })

  it('calls onBack from the back link', () => {
    const onBack = vi.fn()
    render(<ProblemView problem={contrast} onBack={onBack} />)

    fireEvent.click(screen.getByText('Back to results'))
    expect(onBack).toHaveBeenCalled()
  })

  it('frames a needs-review item as something to check, not a failure', () => {
    render(<ProblemView problem={vm.needsReview[0]} onBack={() => {}} />)

    expect(screen.getByRole('note')).toHaveTextContent(/couldn’t tell whether this passes or fails/)
    expect(screen.getByText('What to check')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Needs review' })).toBeInTheDocument()
    expect(screen.queryByText('Serious')).not.toBeInTheDocument()
    expect(screen.queryByText('Root cause')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /mark as checked/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /check again/i })).not.toBeInTheDocument()
  })

  describe('Check again', () => {
    const checkAgain = (onRecheck) => {
      render(<ProblemView problem={contrast} onBack={() => {}} onRecheck={onRecheck} />)
      fireEvent.click(screen.getByRole('button', { name: 'Check again' }))
    }

    it('disables the button while the check runs, then says it is fixed', async () => {
      let finish
      const onRecheck = vi.fn(() => new Promise((resolve) => { finish = resolve }))
      checkAgain(onRecheck)

      expect(onRecheck).toHaveBeenCalledWith(contrast)
      expect(screen.getByRole('button', { name: 'Checking…' })).toBeDisabled()

      await act(async () => finish({ status: 'fixed', count: 0 }))
      expect(screen.getByRole('status')).toHaveTextContent('Fixed: not found any more.')
      expect(screen.getByRole('button', { name: 'Check again' })).toBeEnabled()
    })

    it.each([
      [{ status: 'failing', count: 3 }, 'Still failing on 3 elements.'],
      [{ status: 'failing', count: 1 }, 'Still failing on 1 element.'],
      [{ status: 'review', count: 2 }, 'No longer failing, but the scanner couldn’t tell for 2 elements. Check by hand.'],
    ])('says what the new scan found: %o', async (outcome, message) => {
      checkAgain(vi.fn().mockResolvedValue(outcome))
      expect(await screen.findByText(message)).toBeInTheDocument()
    })

    it('says when to try again once the scan limit is hit', async () => {
      checkAgain(vi.fn().mockRejectedValue(Object.assign(new Error('Too many scans'), { status: 429, retryAfter: 841 })))
      expect(await screen.findByText('You can check again in 15 min.')).toBeInTheDocument()
    })

    it('never reports a failed scan as fixed', async () => {
      checkAgain(vi.fn().mockRejectedValue(new Error('The scanner returned no results')))
      expect(await screen.findByText(/couldn’t check again: the scanner returned no results/i)).toBeInTheDocument()
      expect(screen.queryByText(/fixed/i)).not.toBeInTheDocument()
    })
  })
})
