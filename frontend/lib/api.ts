const BASE_URL =
  typeof window === "undefined"
    ? (process.env.API_URL ?? "http://localhost:8000")          // server-side (SSR / Server Components)
    : (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"); // client-side (browser)

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail ?? "Request failed");
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// ── Types ──────────────────────────────────────────────────────────────────────

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string | null;
  published_year: number | null;
  total_copies: number;
  available_copies: number;
  created_at: string;
  updated_at: string;
}

export interface Member {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Loan {
  id: string;
  book_id: string;
  member_id: string;
  borrowed_at: string;
  due_date: string;
  returned_at: string | null;
  created_at: string;
  book: Book | null;
  member: Member | null;
}

// ── Books ──────────────────────────────────────────────────────────────────────

export const getBooks = (search?: string) =>
  request<Book[]>(`/books${search ? `?search=${encodeURIComponent(search)}` : ""}`);

export const getBook = (id: string) => request<Book>(`/books/${id}`);

export const createBook = (data: Omit<Book, "id" | "available_copies" | "created_at" | "updated_at">) =>
  request<Book>("/books", { method: "POST", body: JSON.stringify(data) });

export const updateBook = (id: string, data: Partial<Omit<Book, "id" | "available_copies" | "created_at" | "updated_at">>) =>
  request<Book>(`/books/${id}`, { method: "PUT", body: JSON.stringify(data) });

export const deleteBook = (id: string) =>
  request<void>(`/books/${id}`, { method: "DELETE" });

// ── Members ────────────────────────────────────────────────────────────────────

export const getMembers = () => request<Member[]>("/members");

export const getMember = (id: string) => request<Member>(`/members/${id}`);

export const createMember = (data: Omit<Member, "id" | "is_active" | "created_at" | "updated_at">) =>
  request<Member>("/members", { method: "POST", body: JSON.stringify(data) });

export const updateMember = (id: string, data: Partial<Omit<Member, "id" | "created_at" | "updated_at">>) =>
  request<Member>(`/members/${id}`, { method: "PUT", body: JSON.stringify(data) });

// ── Loans ──────────────────────────────────────────────────────────────────────

export const getLoans = (params?: { member_id?: string; status?: "active" | "returned" }) => {
  const q = new URLSearchParams();
  if (params?.member_id) q.set("member_id", params.member_id);
  if (params?.status) q.set("status", params.status);
  const qs = q.toString();
  return request<Loan[]>(`/loans${qs ? `?${qs}` : ""}`);
};

export const getMemberLoans = (memberId: string) =>
  request<Loan[]>(`/members/${memberId}/loans`);

export const borrowBook = (book_id: string, member_id: string) =>
  request<Loan>("/loans", { method: "POST", body: JSON.stringify({ book_id, member_id }) });

export const returnBook = (loanId: string) =>
  request<Loan>(`/loans/${loanId}/return`, { method: "PUT" });
