"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Compass, Home, Library, PenLine, User } from "lucide-react";

const ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/create", label: "Create", icon: PenLine },
  { href: "/library", label: "Library", icon: Library },
  { href: "/profile", label: "Profile", icon: User },
];

export default function Nav() {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  return (
    <>
      <aside className="sidebar">
        <Link href="/" className="brand">
          <BookOpen size={18} strokeWidth={1.5} />
          <span>KahaaniAI</span>
        </Link>
        <nav className="side-nav" aria-label="Main">
          {ITEMS.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={isActive(href) ? "side-link active" : "side-link"}>
              <Icon size={18} strokeWidth={1.5} /> {label}
            </Link>
          ))}
        </nav>
        <p className="side-note">Interactive stories in English, Hindi and Hinglish</p>
      </aside>
      <nav className="bottom-nav" aria-label="Main">
        {ITEMS.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={isActive(href) ? "bottom-link active" : "bottom-link"}>
            <Icon size={18} strokeWidth={1.5} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
