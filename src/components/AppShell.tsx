"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import {
  CloseIcon,
  DashboardIcon,
  MenuIcon,
  NotesIcon,
  ProjectsIcon,
  SubjectsIcon,
  TasksIcon,
} from "./icons";

const navigation = [
  { href: "/", label: "Dashboard", icon: DashboardIcon },
  { href: "/subjects", label: "Subjects", icon: SubjectsIcon },
  { href: "/projects", label: "Projects", icon: ProjectsIcon },
  { href: "/tasks", label: "Tasks", icon: TasksIcon },
  { href: "/notes", label: "Notes", icon: NotesIcon },
] as const;

type NavItem = (typeof navigation)[number];

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
  ).filter((element) => element.getAttribute("aria-hidden") !== "true");
}

function Brand({
  compact = false,
  onNavigate,
}: {
  compact?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href="/"
      onClick={onNavigate}
      aria-label="TaskFlow home"
      className="flex min-w-0 items-center gap-3 rounded-lg text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
        <DashboardIcon className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-base font-semibold leading-tight tracking-tight">
          TaskFlow
        </span>
        {!compact && (
          <span className="block truncate text-[11px] leading-tight text-slate-500">
            Student workspace
          </span>
        )}
      </span>
    </Link>
  );
}

function NavLink({
  item,
  active,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
        active
          ? "bg-blue-50 text-blue-700"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
      }`}
    >
      <Icon className="h-5 w-5 shrink-0" />
      <span className="truncate">{item.label}</span>
      {active && (
        <span
          className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600"
          aria-hidden="true"
        />
      )}
    </Link>
  );
}

function SidebarFooter() {
  return (
    <div className="mt-auto border-t border-slate-200 p-4">
      <div className="rounded-xl bg-slate-50 p-3">
        <p className="text-xs font-semibold text-slate-700">Classroom demo</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          UI shell only. CRUD will be connected in a later stage.
        </p>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileNavPathname, setMobileNavPathname] = useState<string | null>(
    null
  );
  const mobileOpen = mobileNavPathname === pathname;
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) setMobileNavPathname(null);
    };

    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;

    const drawer = drawerRef.current;
    const menuButton = menuButtonRef.current;
    if (!drawer) return;

    drawer.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMobileNavPathname(null);
        return;
      }

      if (event.key !== "Tab") return;

      const focusable = getFocusableElements(drawer);

      if (focusable.length === 0) {
        event.preventDefault();
        drawer.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (!drawer.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }

      if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === drawer)
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
      if (menuButton && !isDesktop) menuButton.focus();
    };
  }, [mobileOpen]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-blue-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <aside className="hidden lg:fixed lg:inset-y-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
        <div className="flex h-16 items-center border-b border-slate-200 px-5">
          <Brand />
        </div>
        <nav aria-label="Primary navigation" className="flex-1 space-y-1 p-3">
          {navigation.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              active={isActive(pathname, item.href)}
            />
          ))}
        </nav>
        <SidebarFooter />
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
          <Brand compact />
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileNavPathname(pathname)}
            aria-label="Open navigation"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <MenuIcon className="h-5 w-5" />
          </button>
        </header>

        <div id="mobile-navigation" className="lg:hidden">
          {mobileOpen && (
            <div className="fixed inset-0 z-50">
              <button
                type="button"
                tabIndex={-1}
                aria-label="Close navigation overlay"
                onClick={() => setMobileNavPathname(null)}
                className="absolute inset-0 bg-slate-900/40"
              />
              <div
                ref={drawerRef}
                role="dialog"
                aria-modal="true"
                aria-label="Navigation menu"
                tabIndex={-1}
                className="relative flex h-full w-72 max-w-[85%] flex-col border-r border-slate-200 bg-white shadow-xl focus:outline-none"
              >
                <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
                  <Brand
                    compact
                    onNavigate={() => setMobileNavPathname(null)}
                  />
                  <button
                    type="button"
                    onClick={() => setMobileNavPathname(null)}
                    aria-label="Close navigation"
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    <CloseIcon className="h-5 w-5" />
                  </button>
                </div>
                <nav
                  aria-label="Mobile navigation"
                  className="flex-1 space-y-1 overflow-y-auto p-3"
                >
                  {navigation.map((item) => (
                    <NavLink
                      key={item.href}
                      item={item}
                      active={isActive(pathname, item.href)}
                      onNavigate={() => setMobileNavPathname(null)}
                    />
                  ))}
                </nav>
                <SidebarFooter />
              </div>
            </div>
          )}
        </div>

        <main
          id="main-content"
          className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
