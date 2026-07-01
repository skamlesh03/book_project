import { getBooks, getLoans, getMembers } from "@/lib/api";
import Link from "next/link";

export const dynamic = "force-dynamic";

async function StatCard({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Link href={href} className="bg-white rounded-xl shadow p-6 flex flex-col gap-2 hover:shadow-md transition-shadow">
      <span className="text-3xl font-bold text-indigo-600">{value}</span>
      <span className="text-gray-600 text-sm font-medium">{label}</span>
    </Link>
  );
}

export default async function DashboardPage() {
  const [books, members, activeLoans] = await Promise.all([
    getBooks(),
    getMembers(),
    getLoans({ status: "active" }),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6 text-gray-800">Dashboard</h1>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <StatCard label="Total Books" value={books.length} href="/books" />
        <StatCard label="Active Members" value={members.filter((m) => m.is_active).length} href="/members" />
        <StatCard label="Books on Loan" value={activeLoans.length} href="/loans" />
      </div>

      <section className="mt-10">
        <h2 className="text-lg font-semibold mb-4 text-gray-700">Currently Borrowed</h2>
        {activeLoans.length === 0 ? (
          <p className="text-gray-500 text-sm">No books are currently on loan.</p>
        ) : (
          <div className="bg-white rounded-xl shadow overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-100 text-gray-600 uppercase text-xs">
                <tr>
                  <th className="px-4 py-3 text-left">Book</th>
                  <th className="px-4 py-3 text-left">Member</th>
                  <th className="px-4 py-3 text-left">Due Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {activeLoans.map((loan) => (
                  <tr key={loan.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">{loan.book?.title ?? loan.book_id}</td>
                    <td className="px-4 py-3">{loan.member?.name ?? loan.member_id}</td>
                    <td className="px-4 py-3">{loan.due_date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
