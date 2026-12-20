import type { NavItem } from "@/lib/navigation";

const PATHS: Record<NavItem["icon"], React.ReactNode> = {
  home: (
    <>
      <path d="M4 10.5 12 4l8 6.5" />
      <path d="M6 9v10h12V9" />
    </>
  ),
  learn: (
    <>
      <path d="M4 5.5c2.6-.9 5.3-.6 8 1v13c-2.7-1.6-5.4-1.9-8-1z" />
      <path d="M20 5.5c-2.6-.9-5.3-.6-8 1v13c2.7-1.6 5.4-1.9 8-1z" />
    </>
  ),
  quiz: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M9.8 9.6a2.3 2.3 0 1 1 3.2 2.1c-.6.3-1 .8-1 1.5v.4" />
      <path d="M12 16.4v.1" />
    </>
  ),
  cafe: (
    <>
      <path d="M12 20.5s-6-5.2-6-10a6 6 0 0 1 12 0c0 4.8-6 10-6 10Z" />
      <circle cx="12" cy="10.5" r="2" />
    </>
  ),
  mypage: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 19.5c1.3-3.2 3.9-4.8 7-4.8s5.7 1.6 7 4.8" />
    </>
  ),
};

export function NavIcon({ name, className = "" }: { name: NavItem["icon"]; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {PATHS[name]}
    </svg>
  );
}
