// Extends Jest's expect() with custom DOM matchers from @testing-library/jest-dom.
// After this import you can use assertions like:
//   expect(element).toBeInTheDocument()
//   expect(input).toHaveValue('hello')
//   expect(button).toBeDisabled()
import '@testing-library/jest-dom'

// Silence browser dialogs in tests.
// BooksPage uses window.confirm before deleting; LoansPage uses it before returning.
// We default confirm() to true so tests don't hang waiting for user interaction.
global.confirm = jest.fn(() => true)
global.alert = jest.fn()
