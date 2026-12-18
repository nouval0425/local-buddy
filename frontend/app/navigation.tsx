"use client";
import { usePathname } from "next/navigation";

export function Navigation() {
  const path = usePathname();
  const active =
    path.startsWith("/culture/") || path === "/scan" ? "/explore" : path;

  return (
    <header className="masthead">
      <a href="/" className="wordmark" aria-label="Local-Buddy home">
        local<span>buddy.</span>
      </a>
      <nav aria-label="Primary navigation">
        {[
          ["/", "home", "Home"],
          ["/explore", "explore", "Explore"],
          ["/talk", "forum", "Talk"],
        ].map(([url, icon, label]) => (
          <a
            key={url}
            href={url}
            aria-current={active === url ? "page" : undefined}
          >
            <span aria-hidden className="material-symbols-outlined">
              {icon}
            </span>
            {label}
          </a>
        ))}
      </nav>
      <a
        href="/about"
        aria-label="About Local-Buddy"
        aria-current={path === "/about" ? "page" : undefined}
      >
        <span aria-hidden className="material-symbols-outlined">
          info
        </span>
        About
      </a>
    </header>
  );
}
