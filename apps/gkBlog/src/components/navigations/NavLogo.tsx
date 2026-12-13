import Link from "next/link";

import Logo from "@/components/Logo";

interface NavLogoProps {
  href: string;
  title: string;
}

function NavLogo({ href, title }: NavLogoProps) {
  return (
    <Link
      href={href}
      className="nav-logo"
      aria-label={title}
    >
      <Logo />
    </Link>
  );
}

export default NavLogo;
