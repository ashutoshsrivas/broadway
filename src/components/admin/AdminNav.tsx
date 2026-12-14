"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  CreditCard,
  FileText,
  GalleryHorizontal,
  Gift,
  LayoutDashboard,
  LogOut,
  Package,
  Pencil,
  Receipt,
  ScrollText,
  Gem,
  Store,
  Tags,
  Upload,
} from "lucide-react";
import { EDIT_COOKIE } from "@/lib/edit-cookie";

const LINKS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/uploads", label: "Uploads", icon: Upload },
  { href: "/admin/banners", label: "Homepage", icon: GalleryHorizontal },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/brands", label: "Brands", icon: Gem },
  { href: "/admin/orders", label: "Orders", icon: Receipt },
  { href: "/admin/gift-cards", label: "Gift Cards", icon: Gift },
  { href: "/admin/pages", label: "Website Text", icon: FileText },
  { href: "/admin/policies", label: "Policies", icon: ScrollText },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="px-3 pb-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:px-3 lg:pb-6">
      <ul className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
        {LINKS.map(({ href, label, icon: Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                className={`label flex shrink-0 items-center gap-3 whitespace-nowrap px-4 py-3 transition-colors ${
                  active ? "bg-paper/10 text-brass" : "text-paper/55 hover:text-paper"
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={1.5} />
                {label}
              </Link>
            </li>
          );
        })}

        {/* Opens the shop with the wording marked and clickable. The cookie
            is set here so the server renders the marks on the first page,
            rather than the site loading plain and then changing under you. */}
        <li className="lg:mt-6 lg:border-t lg:border-paper/10 lg:pt-4">
          <Link
            href="/"
            onClick={() => {
              document.cookie = `${EDIT_COOKIE}=1; path=/; max-age=31536000; samesite=lax`;
            }}
            className="label flex shrink-0 items-center gap-3 whitespace-nowrap px-4 py-3 text-brass transition-colors hover:text-brass-soft"
          >
            <Pencil className="h-4 w-4" strokeWidth={1.5} />
            Edit Website
          </Link>
        </li>
        <li>
          <Link
            href="/"
            onClick={() => {
              document.cookie = `${EDIT_COOKIE}=0; path=/; max-age=31536000; samesite=lax`;
            }}
            className="label flex shrink-0 items-center gap-3 whitespace-nowrap px-4 py-3 text-paper/55 transition-colors hover:text-paper"
          >
            <Store className="h-4 w-4" strokeWidth={1.5} />
            View Store
          </Link>
        </li>
        <li>
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            className="label flex w-full shrink-0 items-center gap-3 whitespace-nowrap px-4 py-3 text-paper/55 transition-colors hover:text-clay"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.5} />
            Sign Out
          </button>
        </li>
      </ul>
    </nav>
  );
}
