"use client";
import { usePathname } from "next/navigation";
export function Navigation() {
  const path = usePathname();
  const active =
    path.startsWith("/culture/") || path === "/scan" ? "/explore" : path;
  return (
    <>
      {!path.startsWith("/culture/") && path !== "/scan" && (
        <header className="px-gutter-xl pt-section pb-gutter-lg flex items-center justify-between gap-gutter-md">
          <div className="flex flex-col">
            <span className="font-headline text-headline-md text-light-primary tracking-tight">
              local<span className="text-light-secondary">buddy.</span>
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Your cultural companion
            </span>
          </div>

          <a
            href="/about"
            aria-label="About Local-Buddy"
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant shadow-[0_6px_16px_-4px_rgba(22,36,31,0.10),inset_0_1px_0_rgba(255,255,255,0.9)] hover:bg-light-surface-container-low active:scale-[0.95] transition-transform duration-press ease-press focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <span
              className="material-symbols-outlined text-[20px]"
              aria-hidden="true"
            >
              info
            </span>
          </a>
        </header>
      )}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-[358px] z-40 rounded-full bg-light-surface-container-lowest/95 border border-light-outline-variant/60 p-gutter-xs shadow-[0_16px_36px_-6px_rgba(22,36,31,0.18),inset_0_1px_0_rgba(255,255,255,0.95)] grid grid-cols-3 gap-gutter-xs"
      >
        {[
          ["/", "home", "Home"],
          ["/explore", "explore", "Explore"],
          ["/talk", "forum", "Talk"],
        ].map(([url, icon, label]) => (
          <a
            key={url}
            href={url}
            aria-current={active === url ? "page" : undefined}
            className="flex items-center justify-center gap-1 min-h-12 rounded-full text-light-on-surface-variant aria-[current=page]:bg-light-primary aria-[current=page]:text-white"
          >
            <span aria-hidden className="material-symbols-outlined text-[20px]">
              {icon}
            </span>
            <span className="text-label-sm">{label}</span>
          </a>
        ))}
      </nav>
    </>
  );
}
