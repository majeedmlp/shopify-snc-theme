"use client";

import Link from "next/link";
import { useCallback, useState } from "react";

import type { HeaderNav, MegaMenu, NavNode } from "../../lib/menu";

export function MegaNav({ nav, transparent = false }: { nav: HeaderNav; transparent?: boolean }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState(0);

  const openMenu = useCallback((menu: MegaMenu) => {
    setActiveId(menu.l1.id);
    // Default to the first L2 tab that actually has a thumbnail grid.
    const firstWithChildren = menu.l1.items.findIndex((item) => item.items.length > 0);
    setActiveTab(firstWithChildren === -1 ? 0 : firstWithChildren);
  }, []);

  const close = useCallback(() => setActiveId(null), []);

  const active = nav.find((menu) => menu.l1.id === activeId) ?? null;

  return (
    <div className="relative" onMouseLeave={close}>
      <ul className="flex items-center gap-7">
        {nav.map((menu) => {
          const isActive = menu.l1.id === activeId;
          return (
            <li key={menu.l1.id} onMouseEnter={() => openMenu(menu)}>
              <Link
                href={menu.l1.href}
                onFocus={() => openMenu(menu)}
                className={`relative inline-flex items-center py-4 text-sm font-semibold uppercase tracking-wide transition-colors ${
                  transparent
                    ? isActive
                      ? "text-white"
                      : "text-white/80 hover:text-white"
                    : isActive
                      ? "text-foreground"
                      : "text-zinc-700 hover:text-foreground"
                }`}
              >
                {menu.l1.label}
                <span
                  className={`absolute inset-x-0 -bottom-px h-0.5 transition-transform ${
                    transparent ? "bg-white" : "bg-foreground"
                  } ${isActive ? "scale-x-100" : "scale-x-0"}`}
                />
              </Link>
            </li>
          );
        })}
      </ul>

      {active && active.l1.items.length > 0 ? (
        <>
          {/* Invisible bridge fills the gap between the L1 row and the panel so
              the cursor never crosses a dead zone (which would fire mouseleave).
              It's a descendant of this wrapper, so moving onto it/the panel
              keeps the menu open; leaving to anything outside closes it. */}
          <span aria-hidden className="absolute inset-x-0 top-full h-6" />
          <MegaPanel
            menu={active}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onNavigate={close}
            floating={transparent}
          />
        </>
      ) : null}
    </div>
  );
}

function MegaPanel({
  menu,
  activeTab,
  onTabChange,
  onNavigate,
  floating = false,
}: {
  menu: MegaMenu;
  activeTab: number;
  onTabChange: (index: number) => void;
  onNavigate: () => void;
  floating?: boolean;
}) {
  const tabs = menu.l1.items;
  const current = tabs[activeTab];
  const gridItems = current?.items ?? [];

  return (
    <div
      className={
        floating
          ? "fixed inset-x-0 top-[4.75rem] z-20 px-4 sm:px-6"
          : "fixed inset-x-0 top-16 z-20 border-t border-zinc-200 bg-background shadow-lg"
      }
    >
      <div
        className={
          floating
            ? "mx-auto max-w-6xl rounded-2xl border border-zinc-200/70 bg-background px-6 shadow-2xl sm:px-8"
            : "mx-auto max-w-6xl px-4 sm:px-6"
        }
      >
        {/* L2 tabs */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-zinc-100 py-3">
          {tabs.map((tab, index) => {
            const isActive = index === activeTab;
            const emphasized = tab.highlight || isActive;
            const color = tab.highlight
              ? "text-red-600"
              : isActive
                ? "text-foreground"
                : "text-zinc-500 hover:text-foreground";
            return (
              <button
                key={tab.id}
                type="button"
                onMouseEnter={() => onTabChange(index)}
                onFocus={() => onTabChange(index)}
                className={`relative grid cursor-pointer py-1 text-sm transition-colors ${color}`}
              >
                {/* Invisible bold copy reserves the widest width so toggling
                    weight on hover/active doesn't shift the layout. */}
                <span aria-hidden className="col-start-1 row-start-1 invisible font-medium">
                  {tab.label}
                </span>
                <span className={`col-start-1 row-start-1 ${emphasized ? "font-medium" : ""}`}>
                  {tab.label}
                </span>
                {isActive ? (
                  <span className="absolute inset-x-0 -bottom-px h-0.5 bg-foreground" />
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="flex gap-8 py-6">
          {/* L3 thumbnail grid */}
          <div className="min-w-0 flex-1">
            {current ? (
              <p className="mb-5 text-lg font-semibold">Shop in {current.label}</p>
            ) : null}
            {gridItems.length > 0 ? (
              <ul className="grid grid-cols-2 gap-x-8 gap-y-5 md:grid-cols-3">
                {gridItems.map((item) => (
                  <li key={item.id}>
                    <ThumbLink item={item} onNavigate={onNavigate} />
                  </li>
                ))}
              </ul>
            ) : (
              <Link
                href={current?.href ?? "#"}
                onClick={onNavigate}
                className="text-sm text-zinc-600 hover:text-foreground"
              >
                Shop all {current?.label}
              </Link>
            )}
          </div>

          {/* Feature cards */}
          {menu.featureCards.length > 0 ? (
            <div className="hidden shrink-0 gap-4 lg:flex">
              {menu.featureCards.map((card) => (
                <Link
                  key={`${card.title}-${card.href}`}
                  href={card.href}
                  onClick={onNavigate}
                  className="group flex w-40 flex-col"
                >
                  <div className="aspect-[3/4] w-full overflow-hidden rounded-md bg-zinc-100">
                    {card.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={card.image.url}
                        alt={card.image.altText ?? card.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : null}
                  </div>
                  <span className="mt-2 text-sm font-medium">{card.title}</span>
                  {card.subtitle ? (
                    <span className="text-xs text-zinc-500">{card.subtitle}</span>
                  ) : null}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ThumbLink({ item, onNavigate }: { item: NavNode; onNavigate: () => void }) {
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className="group flex items-center gap-3 text-sm text-zinc-700 hover:text-foreground"
    >
      <span className="h-14 w-14 shrink-0 overflow-hidden rounded-full bg-zinc-100">
        {item.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image.url}
            alt={item.image.altText ?? item.label}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : null}
      </span>
      <span className="font-medium">{item.label}</span>
    </Link>
  );
}
