"use client";
import { useEffect, useState } from "react";
import { Book, Loan, Member, borrowBook, getBooks, getLoans, getMembers, returnBook } from "@/lib/api";
import Modal from "@/components/Modal";

export default function LoansPage() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [filter, setFilter] = useState<"all" | "active" | "returned">("active");
  const [showBorrow, setShowBorrow] = useState(false);
  const [books, setBooks] = useState<Book[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [bookId, setBookId] = useState("");
  const [memberId, setMemberId] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    const status = filter === "all" ? undefined : filter;
    setLoans(await getLoans({ status }));
  };

  useEffect(() => { load(); }, [filter]);

  const openBorrow = async () => {
    setError("");
    setBookId("");
    setMemberId("");
    const [b, m] = await Promise.all([getBooks(), getMembers()]);
    setBooks(b);
    setMembers(m.filter((member) => member.is_active));
    setShowBorrow(true);
  };

  const handleBorrow = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await borrowBook(bookId, memberId);
      setShowBorrow(false);
      load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred");
    }
  };

  const handleReturn = async (loan: Loan) => {
    if (!confirm(`Return "${loan.book?.title}"?`)) return;
    try {
      await returnBook(loan.id);
      load();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Return failed");
    }
  };

  const isOverdue = (loan: Loan) =>
    !loan.returned_at && new Date(loan.due_date) < new Date();

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Loans</h1>
        <button onClick={openBorrow} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700">
          + Borrow Book
        </button>
      </div>

      <div className="flex gap-2 mb-4">
        {(["active", "returned", "all"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize ${filter === s ? "bg-indigo-600 text-white" : "bg-white border text-gray-600 hover:bg-gray-50"}`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-100 text-gray-600 uppercase text-xs">
            <tr>
              <th className="px-4 py-3 text-left">Book</th>
              <th className="px-4 py-3 text-left">Member</th>
              <th className="px-4 py-3 text-left">Borrowed</th>
              <th className="px-4 py-3 text-left">Due Date</th>
              <th className="px-4 py-3 text-left">Returned</th>
              <th className="px-4 py-3 text-left">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loans.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-gray-400">No loans found.</td></tr>
            )}
            {loans.map((loan) => (
              <tr key={loan.id} className={`hover:bg-gray-50 ${isOverdue(loan) ? "bg-red-50" : ""}`}>
                <td className="px-4 py-3 font-medium">{loan.book?.title ?? loan.book_id}</td>
                <td className="px-4 py-3">{loan.member?.name ?? loan.member_id}</td>
                <td className="px-4 py-3 text-gray-500">{new Date(loan.borrowed_at).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  <span className={isOverdue(loan) ? "text-red-600 font-semibold" : ""}>{loan.due_date}</span>
                  {isOverdue(loan) && <span className="ml-1 text-xs text-red-500">(overdue)</span>}
                </td>
                <td className="px-4 py-3 text-gray-500">
                  {loan.returned_at ? new Date(loan.returned_at).toLocaleDateString() : "—"}
                </td>
                <td className="px-4 py-3">
                  {!loan.returned_at && (
                    <button onClick={() => handleReturn(loan)} className="text-green-600 hover:underline text-xs font-medium">
                      Return
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showBorrow && (
        <Modal title="Borrow a Book" onClose={() => setShowBorrow(false)}>
          <form onSubmit={handleBorrow} className="flex flex-col gap-3">
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <label className="text-sm font-medium">Book *
              <select required value={bookId} onChange={(e) => setBookId(e.target.value)}
                className="mt-1 w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
                <option value="">— Select a book —</option>
                {books.filter((b) => b.available_copies > 0).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} by {b.author} ({b.available_copies} available)
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium">Member *
              <select required value={memberId} onChange={(e) => setMemberId(e.target.value)}
                className="mt-1 w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
                <option value="">— Select a member —</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name} ({m.email})</option>
                ))}
              </select>
            </label>
            <p className="text-xs text-gray-500">Loan period: 14 days from today.</p>
            <div className="flex justify-end gap-2 mt-2">
              <button type="button" onClick={() => setShowBorrow(false)} className="px-4 py-2 rounded text-sm border hover:bg-gray-50">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded text-sm bg-indigo-600 text-white hover:bg-indigo-700">Confirm Borrow</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
