import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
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
    expect(screen.getByRole('link', { name: /open the scanner/i })).toHaveAttribute('href', '/')
  })
})
