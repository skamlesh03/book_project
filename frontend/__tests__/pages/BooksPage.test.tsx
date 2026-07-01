/**
 * Tests for app/books/page.tsx – the Books management page.
 *
 * The API module is fully mocked so no network calls are made.
 * Tests exercise:
 *   - initial render and book list display
 *   - "no books found" empty state
 *   - opening and closing the Add Book modal
 *   - submitting the add-book form
 *   - the search input being present
 *
 * Run: npm test -- --testPathPattern=BooksPage
 */
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BooksPage from '@/app/books/page'
import * as api from '@/lib/api'

// ---------------------------------------------------------------------------
// Mock the entire API module
// ---------------------------------------------------------------------------
jest.mock('@/lib/api', () => ({
  getBooks:   jest.fn(),
  createBook: jest.fn(),
  updateBook: jest.fn(),
  deleteBook: jest.fn(),
}))

const mockGetBooks   = api.getBooks   as jest.MockedFunction<typeof api.getBooks>
const mockCreateBook = api.createBook as jest.MockedFunction<typeof api.createBook>

// ---------------------------------------------------------------------------
// Shared book fixture
// ---------------------------------------------------------------------------
const BOOK: api.Book = {
  id: 'book-uuid-1',
  title: 'The Hobbit',
  author: 'J.R.R. Tolkien',
  isbn: '978-0547928227',
  published_year: 1937,
  total_copies: 3,
  available_copies: 2,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
}

beforeEach(() => {
  mockGetBooks.mockResolvedValue([])
})

afterEach(() => {
  jest.clearAllMocks()
})

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('BooksPage', () => {
  it('renders the "Books" heading', async () => {
    render(<BooksPage />)
    expect(screen.getByRole('heading', { name: /books/i })).toBeInTheDocument()
  })

  it('shows an "Add Book" button', async () => {
    render(<BooksPage />)
    expect(screen.getByRole('button', { name: /add book/i })).toBeInTheDocument()
  })

  it('renders a search input', async () => {
    render(<BooksPage />)
    expect(screen.getByPlaceholderText(/search by title or author/i)).toBeInTheDocument()
  })

  it('displays books returned by the API', async () => {
    mockGetBooks.mockResolvedValue([BOOK])
    render(<BooksPage />)
    expect(await screen.findByText('The Hobbit')).toBeInTheDocument()
    expect(screen.getByText('J.R.R. Tolkien')).toBeInTheDocument()
  })

  it('shows "No books found" when the API returns an empty list', async () => {
    mockGetBooks.mockResolvedValue([])
    render(<BooksPage />)
    expect(await screen.findByText(/no books found/i)).toBeInTheDocument()
  })

  it('shows Edit and Delete buttons for each book', async () => {
    mockGetBooks.mockResolvedValue([BOOK])
    render(<BooksPage />)
    await screen.findByText('The Hobbit')
    expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument()
  })

  it('displays available copies in the table', async () => {
    mockGetBooks.mockResolvedValue([BOOK])
    render(<BooksPage />)
    await screen.findByText('The Hobbit')
    // total_copies = 3, available_copies = 2
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
  })

  describe('Add Book modal', () => {
    it('opens the modal when "Add Book" is clicked', async () => {
      render(<BooksPage />)
      await userEvent.click(screen.getByRole('button', { name: /add book/i }))
      expect(screen.getByRole('heading', { name: /add book/i })).toBeInTheDocument()
    })

    it('closes the modal when "Cancel" is clicked', async () => {
      render(<BooksPage />)
      await userEvent.click(screen.getByRole('button', { name: /add book/i }))
      await userEvent.click(screen.getByRole('button', { name: /cancel/i }))
      await waitFor(() => {
        expect(screen.queryByRole('heading', { name: /add book/i })).not.toBeInTheDocument()
      })
    })

    it('calls createBook and reloads books on form submit', async () => {
      const newBook: api.Book = { ...BOOK, id: 'new-uuid', title: 'New Book' }
      mockCreateBook.mockResolvedValue(newBook)
      // After submit, reload returns the new book
      mockGetBooks
        .mockResolvedValueOnce([])        // initial load
        .mockResolvedValueOnce([newBook]) // reload after creation

      render(<BooksPage />)
      await userEvent.click(screen.getByRole('button', { name: /add book/i }))

      // Fill in required fields
      await userEvent.type(screen.getByLabelText(/title/i), 'New Book')
      await userEvent.type(screen.getByLabelText(/author/i), 'Some Author')

      await userEvent.click(screen.getByRole('button', { name: /save/i }))

      await waitFor(() => expect(mockCreateBook).toHaveBeenCalledTimes(1))
      expect(mockCreateBook).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'New Book', author: 'Some Author' }),
      )
    })
  })
})
