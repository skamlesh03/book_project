"use client";
import { useEffect, useState } from "react";
import { Book, createBook, deleteBook, getBooks, updateBook } from "@/lib/api";
import Modal from "@/components/Modal";

const EMPTY_FORM = { title: "", author: "", isbn: "", published_year: "", total_copies: "1" };

export default function BooksPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<"add" | "edit" | null>(null);
  const [selected, setSelected] = useState<Book | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");

  const load = async () => setBooks(await getBooks(search || undefined));

  useEffect(() => { load(); }, [search]);

  const openAdd = () => { setForm(EMPTY_FORM); setError(""); setModal("add"); };
  const openEdit = (b: Book) => {
    setSelected(b);
    setForm({
      title: b.title,
      author: b.author,
      isbn: b.isbn ?? "",
      published_year: b.published_year?.toString() ?? "",
      total_copies: b.total_copies.toString(),
    });
    setError("");
    setModal("edit");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const payload = {
      title: form.title.trim(),
      author: form.author.trim(),
      isbn: form.isbn.trim() || null,
      published_year: form.published_year ? parseInt(form.published_year) : null,
      total_copies: parseInt(form.total_copies),
    };
    try {
      if (modal === "add") {
        await createBook(payload as Parameters<typeof createBook>[0]);
      } else if (selected) {
        await updateBook(selected.id, payload);
      }
      setModal(null);
      load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred");
    }
  };

  const handleDelete = async (b: Book) => {
    if (!confirm(`Delete "${b.title}"?`)) return;
    try {
      await deleteBook(b.id);
      load();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Delete failed");
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Books</h1>
        <button onClick={openAdd} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700">
          + Add Book
        </button>
      </div>

      <input
        type="text"
        placeholder="Search by title or author…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="mb-4 w-full max-w-sm border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
      />

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-100 text-gray-600 uppercase text-xs">
            <tr>
              <th className="px-4 py-3 text-left">Title</th>
              <th className="px-4 py-3 text-left">Author</th>
              <th className="px-4 py-3 text-left">ISBN</th>
              <th className="px-4 py-3 text-center">Total</th>
              <th className="px-4 py-3 text-center">Available</th>
              <th className="px-4 py-3 text-left">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {books.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-gray-400">No books found.</td></tr>
            )}
            {books.map((b) => (
              <tr key={b.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{b.title}</td>
                <td className="px-4 py-3">{b.author}</td>
                <td className="px-4 py-3 text-gray-500">{b.isbn ?? "—"}</td>
                <td className="px-4 py-3 text-center">{b.total_copies}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`font-semibold ${b.available_copies === 0 ? "text-red-500" : "text-green-600"}`}>
                    {b.available_copies}
                  </span>
                </td>
                <td className="px-4 py-3 flex gap-2">
                  <button onClick={() => openEdit(b)} className="text-indigo-600 hover:underline text-xs">Edit</button>
                  <button onClick={() => handleDelete(b)} className="text-red-500 hover:underline text-xs">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <Modal title={modal === "add" ? "Add Book" : "Edit Book"} onClose={() => setModal(null)}>
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <label className="text-sm font-medium">Title *
              <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="mt-1 w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </label>
            <label className="text-sm font-medium">Author *
              <input required value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })}
                className="mt-1 w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </label>
            <label className="text-sm font-medium">ISBN
              <input value={form.isbn} onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                className="mt-1 w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </label>
            <label className="text-sm font-medium">Published Year
              <input type="number" value={form.published_year} onChange={(e) => setForm({ ...form, published_year: e.target.value })}
                className="mt-1 w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </label>
            <label className="text-sm font-medium">Total Copies *
              <input type="number" min="1" required value={form.total_copies} onChange={(e) => setForm({ ...form, total_copies: e.target.value })}
                className="mt-1 w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </label>
            <div className="flex justify-end gap-2 mt-2">
              <button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded text-sm border hover:bg-gray-50">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded text-sm bg-indigo-600 text-white hover:bg-indigo-700">Save</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
