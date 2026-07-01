/**
 * Tests for lib/api.ts – the typed API client.
 *
 * All tests mock global.fetch so no real HTTP calls are made.
 * Each test verifies that the correct URL, method, and body are sent,
 * and that the parsed JSON is returned to the caller.
 *
 * Run: npm test -- --testPathPattern=api
 */
import {
  borrowBook,
  createBook,
  createMember,
  deleteBook,
  getBook,
  getBooks,
  getLoans,
  getMemberLoans,
  getMembers,
  returnBook,
  updateBook,
  updateMember,
} from '@/lib/api'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const mockFetch = jest.fn()
global.fetch = mockFetch

/** Make fetch resolve with a JSON body and an optional HTTP status. */
function mockOk(body: unknown, status = 200) {
  mockFetch.mockResolvedValueOnce({
    ok: true,
    status,
    json: () => Promise.resolve(body),
  } as Response)
}

/** Make fetch resolve with a non-ok response (simulates API errors). */
function mockError(detail: string, status = 400) {
  mockFetch.mockResolvedValueOnce({
    ok: false,
    status,
    statusText: 'Bad Request',
    json: () => Promise.resolve({ detail }),
  } as Response)
}

beforeEach(() => mockFetch.mockClear())

// ---------------------------------------------------------------------------
// Books
// ---------------------------------------------------------------------------

describe('getBooks', () => {
  it('fetches /books', async () => {
    mockOk([])
    await getBooks()
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('/books'),
      expect.objectContaining({ headers: expect.anything() }),
    )
  })

  it('appends ?search= when a search term is provided', async () => {
    mockOk([])
    await getBooks('tolkien')
    const url: string = mockFetch.mock.calls[0][0]
    expect(url).toContain('search=tolkien')
  })

  it('returns the parsed JSON array', async () => {
    const books = [{ id: '1', title: 'Dune' }]
    mockOk(books)
    expect(await getBooks()).toEqual(books)
  })
})

describe('getBook', () => {
  it('fetches /books/{id}', async () => {
    mockOk({ id: 'abc' })
    await getBook('abc')
    expect(mockFetch.mock.calls[0][0]).toContain('/books/abc')
  })
})

describe('createBook', () => {
  it('sends POST /books with a JSON body', async () => {
    const book = { title: 'Dune', author: 'Herbert', total_copies: 2 }
    mockOk({ id: '1', ...book })
    await createBook(book as never)
    const [, init] = mockFetch.mock.calls[0]
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toMatchObject(book)
  })
})

describe('updateBook', () => {
  it('sends PUT /books/{id}', async () => {
    mockOk({ id: '1', title: 'New Title' })
    await updateBook('1', { title: 'New Title' })
    const [url, init] = mockFetch.mock.calls[0]
    expect(url).toContain('/books/1')
    expect(init.method).toBe('PUT')
  })
})

describe('deleteBook', () => {
  it('sends DELETE /books/{id}', async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, status: 204, json: () => Promise.resolve(undefined) } as Response)
    await deleteBook('1')
    const [url, init] = mockFetch.mock.calls[0]
    expect(url).toContain('/books/1')
    expect(init.method).toBe('DELETE')
  })
})

// ---------------------------------------------------------------------------
// Members
// ---------------------------------------------------------------------------

describe('getMembers', () => {
  it('fetches /members', async () => {
    mockOk([])
    await getMembers()
    expect(mockFetch.mock.calls[0][0]).toContain('/members')
  })
})

describe('createMember', () => {
  it('sends POST /members with a JSON body', async () => {
    const payload = { name: 'Alice', email: 'a@example.com' }
    mockOk({ id: '1', ...payload })
    await createMember(payload as never)
    const [, init] = mockFetch.mock.calls[0]
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toMatchObject(payload)
  })
})

describe('updateMember', () => {
  it('sends PUT /members/{id}', async () => {
    mockOk({ id: '1' })
    await updateMember('1', { name: 'Updated' })
    const [url, init] = mockFetch.mock.calls[0]
    expect(url).toContain('/members/1')
    expect(init.method).toBe('PUT')
  })
})

// ---------------------------------------------------------------------------
// Loans
// ---------------------------------------------------------------------------

describe('getLoans', () => {
  it('fetches /loans with no query params when called with no args', async () => {
    mockOk([])
    await getLoans()
    expect(mockFetch.mock.calls[0][0]).toMatch(/\/loans$/)
  })

  it('appends ?status=active when status filter is provided', async () => {
    mockOk([])
    await getLoans({ status: 'active' })
    expect(mockFetch.mock.calls[0][0]).toContain('status=active')
  })

  it('appends ?member_id= when member_id filter is provided', async () => {
    mockOk([])
    await getLoans({ member_id: 'uuid-123' })
    expect(mockFetch.mock.calls[0][0]).toContain('member_id=uuid-123')
  })
})

describe('getMemberLoans', () => {
  it('fetches /members/{id}/loans', async () => {
    mockOk([])
    await getMemberLoans('uuid-abc')
    expect(mockFetch.mock.calls[0][0]).toContain('/members/uuid-abc/loans')
  })
})

describe('borrowBook', () => {
  it('sends POST /loans with book_id and member_id', async () => {
    mockOk({ id: 'loan1' })
    await borrowBook('book-uuid', 'member-uuid')
    const [url, init] = mockFetch.mock.calls[0]
    expect(url).toContain('/loans')
    expect(init.method).toBe('POST')
    const body = JSON.parse(init.body)
    expect(body.book_id).toBe('book-uuid')
    expect(body.member_id).toBe('member-uuid')
  })
})

describe('returnBook', () => {
  it('sends PUT /loans/{id}/return', async () => {
    mockOk({ id: 'loan1', returned_at: '2025-01-01T00:00:00Z' })
    await returnBook('loan1')
    const [url, init] = mockFetch.mock.calls[0]
    expect(url).toContain('/loans/loan1/return')
    expect(init.method).toBe('PUT')
  })
})

// ---------------------------------------------------------------------------
// Error handling
// ---------------------------------------------------------------------------

describe('error handling', () => {
  it('throws an Error with the API detail message on non-ok response', async () => {
    mockError('No copies available', 409)
    await expect(borrowBook('b', 'm')).rejects.toThrow('No copies available')
  })

  it('falls back to statusText when the body has no detail field', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
      json: () => Promise.reject(new Error('invalid json')),
    } as unknown as Response)
    await expect(getBooks()).rejects.toThrow('Internal Server Error')
  })
})
