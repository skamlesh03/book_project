/**
 * Tests for the Navbar component.
 *
 * Verifies that the brand name and all four navigation links are rendered
 * with the correct href values.
 *
 * Run: npm test -- --testPathPattern=Navbar
 */
import { render, screen } from '@testing-library/react'
import Navbar from '@/components/Navbar'

describe('Navbar', () => {
  beforeEach(() => {
    render(<Navbar />)
  })

  it('shows the "Library" brand name', () => {
    expect(screen.getByText('Library')).toBeInTheDocument()
  })

  it('has a Dashboard link pointing to /', () => {
    const link = screen.getByRole('link', { name: 'Dashboard' })
    expect(link).toBeInTheDocument()
    expect(link).toHaveAttribute('href', '/')
  })

  it('has a Books link pointing to /books', () => {
    const link = screen.getByRole('link', { name: 'Books' })
    expect(link).toHaveAttribute('href', '/books')
  })

  it('has a Members link pointing to /members', () => {
    const link = screen.getByRole('link', { name: 'Members' })
    expect(link).toHaveAttribute('href', '/members')
  })

  it('has a Loans link pointing to /loans', () => {
    const link = screen.getByRole('link', { name: 'Loans' })
    expect(link).toHaveAttribute('href', '/loans')
  })
})
