import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'

// The whole app, wired the way it runs, with only the network mocked. This is
// what catches a prop App.jsx forgets to pass, or a page that gets remounted:
// the view tests render DashboardView directly and hand it every prop.
const { apiClient } = vi.hoisted(() => ({
  apiClient: {
    getAuthStatus: vi.fn(),
    getUser: vi.fn(),
    listScans: vi.fn(),
    deleteScan: vi.fn(),
    deleteScans: vi.fn(),
    runScan: vi.fn(),
    getScanResults: vi.fn(),
    getSavedScan: vi.fn(),
  },
}))
vi.mock('../lib/apiClient', () => ({ apiClient }))

import App from '../App'
import { scanResultFixture } from './fixtures/scanResult'

const SCANS = [
  { id: 's1', url: 'https://example.com', host: 'example.com', score: 80, scannedAt: '2026-11-01T12:00:00Z', topSeverity: 'serious' },
  { id: 's2', url: 'https://other.org', host: 'other.org', score: 60, scannedAt: '2026-11-02T12:00:00Z', topSeverity: 'moderate' },
]

/** Open the dashboard and let the list refresh it runs on open finish. */
async function openDashboard() {
  render(<App />)
  await screen.findByLabelText(/^select all scans$/i)
  await waitFor(() => expect(apiClient.listScans).toHaveBeenCalledTimes(2))
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)))
}

describe('App dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.scrollTo = vi.fn()
    window.history.pushState({}, '', '/dashboard')
    apiClient.getAuthStatus.mockResolvedValue({ authenticated: true })
    apiClient.getUser.mockResolvedValue({
      username: 'sam',
      email: 'sam@example.com',
      provider: 'github',
      storage: { id: 'R_kg', full_name: 'sam/viz_scans' },
      account: { settings: {}, scanCount: 2 },
    })
    apiClient.listScans.mockResolvedValue({ scanCount: 2, scans: SCANS })
  })

  it('shows the per-row delete next to the checkboxes and deletes one scan', async () => {
    apiClient.deleteScan.mockResolvedValue({ scanCount: 1, scans: [SCANS[1]] })
    await openDashboard()

    expect(screen.getByLabelText(/select scan example.com/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /delete scan example.com/i }))
    fireEvent.click(screen.getByRole('button', { name: /yes, delete/i }))

    await waitFor(() => expect(apiClient.deleteScan).toHaveBeenCalledWith('s1'))
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /delete scan example.com/i })).not.toBeInTheDocument(),
    )
  })

  it('bulk-deletes the selected scans by id', async () => {
    apiClient.deleteScans.mockResolvedValue({ deletedCount: 2, scanCount: 0, scans: [] })
    await openDashboard()

    fireEvent.click(screen.getByLabelText(/^select all scans$/i))
    fireEvent.click(screen.getByRole('button', { name: /delete 2 selected/i }))
    fireEvent.click(screen.getByRole('button', { name: /yes, delete/i }))

    await waitFor(() => expect(apiClient.deleteScans).toHaveBeenCalledWith(['s1', 's2']))
  })

  it('keeps the selection and focus when the scan list refreshes', async () => {
    let finishRefresh
    apiClient.listScans
      .mockResolvedValueOnce({ scanCount: 2, scans: SCANS }) // sign-in load
      .mockImplementationOnce(() => new Promise((resolve) => { // refresh on opening the dashboard
        finishRefresh = () => resolve({ scanCount: 2, scans: SCANS })
      }))
    render(<App />)

    const box = await screen.findByLabelText(/select scan example.com/i)
    box.focus()
    fireEvent.click(box)
    await waitFor(() => expect(finishRefresh).toBeDefined())
    await act(async () => finishRefresh())

    expect(screen.getByLabelText(/select scan example.com/i)).toBe(box)
    expect(box).toBeChecked()
    expect(document.activeElement).toBe(box)
  })

  it('shows the error when a bulk delete fails, after resyncing the list', async () => {
    apiClient.deleteScans.mockRejectedValue(new Error('GitHub refused the delete'))
    await openDashboard()

    fireEvent.click(screen.getByLabelText(/^select all scans$/i))
    fireEvent.click(screen.getByRole('button', { name: /delete 2 selected/i }))
    fireEvent.click(screen.getByRole('button', { name: /yes, delete/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/refused the delete/i)
    expect(apiClient.listScans).toHaveBeenCalledTimes(3)
  })

  it('still guards the account page: signed in shows it, signed out goes to sign in', async () => {
    window.history.pushState({}, '', '/account')
    const { unmount } = render(<App />)
    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument()
    unmount()

    apiClient.getAuthStatus.mockResolvedValue({ authenticated: false })
    window.history.pushState({}, '', '/dashboard')
    render(<App />)
    expect(await screen.findByRole('heading', { name: /connect to save your scans/i })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/signin')
  })
})

describe('App "Check again"', () => {
  const URL = 'https://example.com/page?id=1'
  const RULE = 'Images must have alternate text'
  // Same scan, with the image-alt problem fixed.
  const FIXED = {
    ...scanResultFixture,
    problems: {
      ...scanResultFixture.problems,
      structureAndSemantics: scanResultFixture.problems.structureAndSemantics.filter((p) => p.id !== 'image-alt'),
    },
  }

  async function openProblem(path) {
    window.history.pushState({}, '', path)
    render(<App />)
    fireEvent.click(await screen.findByText(RULE))
    fireEvent.click(await screen.findByRole('button', { name: 'Check again' }))
  }

  beforeEach(() => {
    vi.clearAllMocks()
    window.scrollTo = vi.fn()
    apiClient.getAuthStatus.mockResolvedValue({ authenticated: false })
    apiClient.getScanResults.mockResolvedValue(scanResultFixture)
    apiClient.getSavedScan.mockResolvedValue({ id: 's1', url: URL, result: scanResultFixture })
    apiClient.runScan.mockResolvedValue(FIXED)
  })

  it('re-scans the same URL, and a live report then shows the new results', async () => {
    await openProblem(`/results?url=${encodeURIComponent(URL)}`)

    expect(await screen.findByText('Fixed: not found any more.')).toBeInTheDocument()
    expect(apiClient.runScan).toHaveBeenCalledWith(URL)
    expect(screen.getByRole('heading', { name: RULE })).toBeInTheDocument()

    fireEvent.click(screen.getByText('Back to results'))
    expect(await screen.findByText('Heading levels should only increase by one')).toBeInTheDocument()
    expect(screen.queryByText(RULE)).not.toBeInTheDocument()
    // Going back used the new results instead of spending another scan.
    expect(apiClient.getScanResults).toHaveBeenCalledTimes(1)
  })

  it('goes where a link points when leaving a fixed problem, not to the homepage', async () => {
    await openProblem(`/results?url=${encodeURIComponent(URL)}`)
    await screen.findByText('Fixed: not found any more.')

    fireEvent.click(screen.getByText('Privacy'))
    await waitFor(() => expect(window.location.pathname).toBe('/privacy'))
  })

  it('leaves a saved report as it was', async () => {
    await openProblem('/results?scanId=s1')

    expect(await screen.findByText('Fixed: not found any more.')).toBeInTheDocument()
    expect(apiClient.runScan).toHaveBeenCalledWith(URL)

    fireEvent.click(screen.getByText('Back to results'))
    expect(await screen.findByText(RULE)).toBeInTheDocument()
  })

  it.each([['signed out', null], ['signed in', { account: { scanCount: 1, scans: [] } }]])(
    'does not report a failed scan as fixed (%s)',
    async (_who, response) => {
      apiClient.runScan.mockResolvedValue(response)
      await openProblem(`/results?url=${encodeURIComponent(URL)}`)

      expect(await screen.findByText(/couldn’t check again/i)).toBeInTheDocument()
      expect(screen.queryByText(/fixed: not found/i)).not.toBeInTheDocument()
    },
  )
})
