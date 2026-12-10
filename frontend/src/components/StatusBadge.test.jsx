import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import StatusBadge from './StatusBadge'

describe('StatusBadge component', () => {
  it('displays the pending status correctly', () => {
    render(<StatusBadge status="pending" />)

    expect(screen.getByText('Pending')).toBeInTheDocument()
  })

  it('converts hyphenated status into readable text', () => {
    render(<StatusBadge status="in-progress" />)

    expect(screen.getByText('In Progress')).toBeInTheDocument()
  })

  it('uses the default color for an unknown status', () => {
    render(<StatusBadge status="unknown" />)

    expect(screen.getByText('Unknown')).toHaveStyle({
      color: '#64748B',
    })
  })
})
