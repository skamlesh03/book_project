import Link from "next/link";

const links = [
  { href: "/", label: "Dashboard" },
  { href: "/books", label: "Books" },
  { href: "/members", label: "Members" },
  { href: "/loans", label: "Loans" },
];

export default function Navbar() {
  return (
    <nav className="bg-indigo-700 text-white px-6 py-3 flex items-center gap-6 shadow">
      <span className="font-bold text-lg mr-4">Library</span>
      {links.map((l) => (
        <Link key={l.href} href={l.href} className="hover:underline text-sm font-medium">
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
