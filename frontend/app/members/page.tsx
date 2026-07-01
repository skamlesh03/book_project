"use client";
import { useEffect, useState } from "react";
import { Member, createMember, getMembers, updateMember } from "@/lib/api";
import Modal from "@/components/Modal";

const EMPTY_FORM = { name: "", email: "", phone: "", address: "" };

export default function MembersPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [modal, setModal] = useState<"add" | "edit" | null>(null);
  const [selected, setSelected] = useState<Member | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");

  const load = async () => setMembers(await getMembers());
  useEffect(() => { load(); }, []);

  const openAdd = () => { setForm(EMPTY_FORM); setError(""); setModal("add"); };
  const openEdit = (m: Member) => {
    setSelected(m);
    setForm({ name: m.name, email: m.email, phone: m.phone ?? "", address: m.address ?? "" });
    setError("");
    setModal("edit");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || null,
      address: form.address.trim() || null,
    };
    try {
      if (modal === "add") {
        await createMember(payload as Parameters<typeof createMember>[0]);
      } else if (selected) {
        await updateMember(selected.id, payload);
      }
      setModal(null);
      load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred");
    }
  };

  const toggleActive = async (m: Member) => {
    try {
      await updateMember(m.id, { is_active: !m.is_active });
      load();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Members</h1>
        <button onClick={openAdd} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700">
          + Add Member
        </button>
      </div>

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-100 text-gray-600 uppercase text-xs">
            <tr>
              <th className="px-4 py-3 text-left">Name</th>
              <th className="px-4 py-3 text-left">Email</th>
              <th className="px-4 py-3 text-left">Phone</th>
              <th className="px-4 py-3 text-center">Status</th>
              <th className="px-4 py-3 text-left">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {members.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-gray-400">No members found.</td></tr>
            )}
            {members.map((m) => (
              <tr key={m.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{m.name}</td>
                <td className="px-4 py-3">{m.email}</td>
                <td className="px-4 py-3 text-gray-500">{m.phone ?? "—"}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${m.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                    {m.is_active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-4 py-3 flex gap-2">
                  <button onClick={() => openEdit(m)} className="text-indigo-600 hover:underline text-xs">Edit</button>
                  <button onClick={() => toggleActive(m)} className="text-amber-600 hover:underline text-xs">
                    {m.is_active ? "Deactivate" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <Modal title={modal === "add" ? "Add Member" : "Edit Member"} onClose={() => setModal(null)}>
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <label className="text-sm font-medium">Name *
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </label>
            <label className="text-sm font-medium">Email *
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </label>
            <label className="text-sm font-medium">Phone
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="mt-1 w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </label>
            <label className="text-sm font-medium">Address
              <textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} rows={2}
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
