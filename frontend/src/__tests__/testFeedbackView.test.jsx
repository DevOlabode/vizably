import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import TestFeedbackView from '../views/TestFeedbackView'

describe('TestFeedbackView', () => {
  it('shows the five tasks and the questions that matter most', () => {
    render(
      <MemoryRouter>
        <TestFeedbackView />
      </MemoryRouter>,
    )

    expect(screen.getByText(/without looking at any documentation/i)).toBeInTheDocument()
    expect(screen.getByText(/scan a website you know/i)).toBeInTheDocument()
    expect(screen.getByText(/pick one issue/i)).toBeInTheDocument()
    expect(screen.getByText(/do you know how you would fix it/i)).toBeInTheDocument()
    expect(screen.getByText(/normal development workflow/i)).toBeInTheDocument()
    // Testers must work out what Vizably does on their own, so the page never says.
    expect(screen.queryByText(/explain how vizably works/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/accessibility|wcag/i)).not.toBeInTheDocument()
    expect(screen.getByLabelText(/what did you think vizably was for/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/would you use vizably again/i)).toBeInTheDocument()
    const scanner = screen.getByRole('link', { name: /open the scanner/i })
    expect(scanner).toHaveAttribute('href', '/')
    // A new tab, so answers already typed are not lost.
    expect(scanner).toHaveAttribute('target', '_blank')
  })

  function fillIn(sendFeedback) {
    render(
      <MemoryRouter>
        <TestFeedbackView client={{ sendFeedback }} />
      </MemoryRouter>,
    )
    fireEvent.change(screen.getByLabelText(/was anything confusing/i), { target: { value: 'The score' } })
    fireEvent.change(screen.getByLabelText(/how easy was it/i), { target: { value: '4' } })
    fireEvent.change(screen.getByLabelText(/your email/i), { target: { value: 'tester@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send feedback' }))
  }

  it('sends every question with its answer, then thanks the tester', async () => {
    let finish
    const sendFeedback = vi.fn(() => new Promise((resolve) => { finish = resolve }))
    fillIn(sendFeedback)

    expect(screen.getByRole('button', { name: 'Sending…' })).toBeDisabled()
    const [{ answers, replyTo }] = sendFeedback.mock.calls[0]
    expect(replyTo).toBe('tester@example.com')
    expect(answers).toHaveLength(14)
    expect(answers).toContainEqual({ question: 'Was anything confusing?', answer: 'The score' })
    expect(answers).toContainEqual({ question: 'How easy was it to run a scan?', answer: '4' })
    expect(answers).toContainEqual({ question: 'What would you change?', answer: '' })

    await act(async () => finish({ success: true }))
    expect(screen.getByRole('heading', { name: 'Thank you for your feedback' })).toHaveFocus()
    expect(screen.queryByRole('button', { name: /send feedback/i })).not.toBeInTheDocument()
  })

  it('includes the LinkedIn profile only when the tester gives one', () => {
    const sendFeedback = vi.fn(() => new Promise(() => {}))
    render(
      <MemoryRouter>
        <TestFeedbackView client={{ sendFeedback }} />
      </MemoryRouter>,
    )
    fireEvent.change(screen.getByLabelText(/your linkedin \(optional\)/i), { target: { value: 'linkedin.com/in/tester' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send feedback' }))

    const [{ answers }] = sendFeedback.mock.calls[0]
    expect(answers.at(-1)).toEqual({ question: 'LinkedIn', answer: 'linkedin.com/in/tester' })
  })

  it('keeps the answers when sending fails, so the tester can try again', async () => {
    fillIn(vi.fn().mockRejectedValue(new Error('Your feedback couldn’t be sent.')))

    expect(await screen.findByRole('alert')).toHaveTextContent('Your feedback couldn’t be sent.')
    expect(screen.getByLabelText(/was anything confusing/i)).toHaveValue('The score')
    expect(screen.getByRole('button', { name: 'Send feedback' })).toBeEnabled()
  })
})
