/**
 * Tests for app/loans/page.tsx – the Loans management page.
 *
 * The API module is fully mocked so no network calls are made.
 * Tests exercise:
 *   - initial render with active loans filter
 *   - "no loans found" empty state
 *   - filter buttons (active / returned / all)
 *   - opening the Borrow Book modal
 *   - Return button appearing only on active loans
 *
 * Run: npm test -- --testPathPattern=LoansPage
 */
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LoansPage from '@/app/loans/page'
import * as api from '@/lib/api'

// ---------------------------------------------------------------------------
// Mock the entire API module
// ---------------------------------------------------------------------------
jest.mock('@/lib/api', () => ({
  getLoans:   jest.fn(),
  getBooks:   jest.fn(),
  getMembers: jest.fn(),
  borrowBook: jest.fn(),
  returnBook: jest.fn(),
}))

const mockGetLoans   = api.getLoans   as jest.MockedFunction<typeof api.getLoans>
const mockGetBooks   = api.getBooks   as jest.MockedFunction<typeof api.getBooks>
const mockGetMembers = api.getMembers as jest.MockedFunction<typeof api.getMembers>

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------
const BOOK: api.Book = {
  id: 'book-1',
  title: 'Dune',
  author: 'Frank Herbert',
  isbn: null,
  published_year: 1965,
  total_copies: 2,
  available_copies: 1,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
}

const MEMBER: api.Member = {
  id: 'member-1',
  name: 'Alice Smith',
  email: 'alice@example.com',
  phone: null,
  address: null,
  is_active: true,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
}

const ACTIVE_LOAN: api.Loan = {
  id: 'loan-1',
  book_id: 'book-1',
  member_id: 'member-1',
  borrowed_at: '2025-06-01T10:00:00Z',
  due_date: '2025-06-15',
  returned_at: null,
  created_at: '2025-06-01T10:00:00Z',
  book: BOOK,
  member: MEMBER,
}

const RETURNED_LOAN: api.Loan = {
  ...ACTIVE_LOAN,
  id: 'loan-2',
  returned_at: '2025-06-10T15:00:00Z',
}

beforeEach(() => {
  // Default: active filter → one active loan
  mockGetLoans.mockResolvedValue([ACTIVE_LOAN])
  mockGetBooks.mockResolvedValue([BOOK])
  mockGetMembers.mockResolvedValue([MEMBER])
})

afterEach(() => {
  jest.clearAllMocks()
})

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('LoansPage', () => {
  it('renders the "Loans" heading', async () => {
    render(<LoansPage />)
    expect(screen.getByRole('heading', { name: /loans/i })).toBeInTheDocument()
  })

  it('shows a "Borrow Book" button', async () => {
    render(<LoansPage />)
    expect(screen.getByRole('button', { name: /borrow book/i })).toBeInTheDocument()
  })

  it('renders three filter buttons: active, returned, all', async () => {
    render(<LoansPage />)
    expect(screen.getByRole('button', { name: /^active$/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^returned$/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^all$/i })).toBeInTheDocument()
  })

  it('displays loans returned by the API on initial load', async () => {
    render(<LoansPage />)
    expect(await screen.findByText('Dune')).toBeInTheDocument()
    expect(screen.getByText('Alice Smith')).toBeInTheDocument()
  })

  it('shows "No loans found" when the list is empty', async () => {
    mockGetLoans.mockResolvedValue([])
    render(<LoansPage />)
    expect(await screen.findByText(/no loans found/i)).toBeInTheDocument()
  })

  it('shows a Return button for active (unreturned) loans', async () => {
    render(<LoansPage />)
    await screen.findByText('Dune')
    // Use anchored regex so we match "Return" exactly, not the "returned" filter tab
    expect(screen.getByRole('button', { name: /^Return$/ })).toBeInTheDocument()
  })

  it('does not show a Return button for already-returned loans', async () => {
    mockGetLoans.mockResolvedValue([RETURNED_LOAN])
    render(<LoansPage />)
    await screen.findByText('Dune')
    expect(screen.queryByRole('button', { name: /^Return$/ })).not.toBeInTheDocument()
  })

  it('calls getLoans with status=returned when "returned" filter is clicked', async () => {
    render(<LoansPage />)
    await screen.findByText('Dune') // wait for initial load

    mockGetLoans.mockResolvedValue([RETURNED_LOAN])
    await userEvent.click(screen.getByRole('button', { name: /^returned$/i }))

    await waitFor(() => {
      expect(mockGetLoans).toHaveBeenCalledWith({ status: 'returned' })
    })
  })

  it('calls getLoans with no status when "all" filter is clicked', async () => {
    render(<LoansPage />)
    await screen.findByText('Dune')

    mockGetLoans.mockResolvedValue([ACTIVE_LOAN, RETURNED_LOAN])
    await userEvent.click(screen.getByRole('button', { name: /^all$/i }))

    await waitFor(() => {
      // "all" → status is undefined → getLoans called with empty object or no status
      expect(mockGetLoans).toHaveBeenCalledWith({})
    })
  })

  describe('Borrow Book modal', () => {
    it('opens the modal when "Borrow Book" is clicked', async () => {
      render(<LoansPage />)
      await userEvent.click(screen.getByRole('button', { name: /borrow book/i }))
      expect(await screen.findByRole('heading', { name: /borrow a book/i })).toBeInTheDocument()
    })

    it('closes the modal when "Cancel" is clicked', async () => {
      render(<LoansPage />)
      await userEvent.click(screen.getByRole('button', { name: /borrow book/i }))
      await screen.findByRole('heading', { name: /borrow a book/i })
      await userEvent.click(screen.getByRole('button', { name: /cancel/i }))
      await waitFor(() => {
        expect(screen.queryByRole('heading', { name: /borrow a book/i })).not.toBeInTheDocument()
      })
    })

    it('shows only books with available copies in the select', async () => {
      const unavailableBook: api.Book = { ...BOOK, id: 'book-2', title: 'Unavailable', available_copies: 0 }
      mockGetBooks.mockResolvedValue([BOOK, unavailableBook])

      render(<LoansPage />)
      await userEvent.click(screen.getByRole('button', { name: /borrow book/i }))
      await screen.findByRole('heading', { name: /borrow a book/i })

      // "Dune" is available (1 copy), "Unavailable" should not appear
      expect(await screen.findByText(/dune by frank herbert/i)).toBeInTheDocument()
      expect(screen.queryByText(/unavailable/i)).not.toBeInTheDocument()
    })
  })
})
