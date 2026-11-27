import Link from "next/link";
import type { ReactNode } from "react";
import { membershipHidden, MEMBERSHIP_PATH } from "@/lib/payments";

// A link to the Membership page that leaves itself out while the page is
// hidden (payments set aside, lib/payments.ts). Every in-page button that
// points at Membership goes through this, so bringing the page back
// brings its buttons back with it and nothing has to be edited.
export async function MembershipLink({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  if (await membershipHidden()) return null;
  return (
    <Link className={className} href={MEMBERSHIP_PATH}>
      {children}
    </Link>
  );
}
