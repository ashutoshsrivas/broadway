import { redirect } from "next/navigation";

/**
 * "Our Brands" has been folded into Shop by Brand.
 *
 * The shop had two pages answering the same question — a wall of logos here
 * and an A–Z of names there — and two menu entries pointing at them. There is
 * now one of each. This stays as a redirect rather than a deletion because
 * the old address is in the footer of every email the shop has ever sent, and
 * because `/brands/[slug]`, the page each house actually lives on, sits
 * underneath it and must keep working.
 */
export default function BrandsPage() {
  redirect("/shop-by-brand");
}
