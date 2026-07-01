/**
 * Tests for the Modal component.
 *
 * Modal accepts three props:
 *   title    – heading displayed at the top
 *   onClose  – callback fired when the × button is clicked
 *   children – arbitrary content rendered in the body
 *
 * Run: npm test -- --testPathPattern=Modal
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Modal from '@/components/Modal'

describe('Modal', () => {
  const onClose = jest.fn()

  beforeEach(() => {
    onClose.mockClear()
  })

  it('renders the title', () => {
    render(<Modal title="Add Book" onClose={onClose}><p>body</p></Modal>)
    expect(screen.getByText('Add Book')).toBeInTheDocument()
  })

  it('renders children inside the modal body', () => {
    render(
      <Modal title="Test" onClose={onClose}>
        <p>Hello from the body</p>
      </Modal>,
    )
    expect(screen.getByText('Hello from the body')).toBeInTheDocument()
  })

  it('calls onClose when the × button is clicked', async () => {
    render(<Modal title="Test" onClose={onClose}><p>body</p></Modal>)
    // The close button renders the × character
    await userEvent.click(screen.getByRole('button'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('renders the × symbol on the close button', () => {
    render(<Modal title="Test" onClose={onClose}><p>body</p></Modal>)
    expect(screen.getByRole('button').textContent).toBe('×')
  })
})
