'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, ShoppingBag, Plus } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/', label: 'Home', Icon: Home },
  { href: '/aquarium', label: 'Shop', Icon: ShoppingBag },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-50">
      <div className="mx-auto mb-3 max-w-5xl px-3 sm:px-5">
        <div className="aqua-card flex items-center gap-1 rounded-3xl px-2 py-2">
          {NAV_ITEMS.map(({ href, label, Icon }) => {
            const active = pathname === href;

            return (
              <Link
                key={href}
                href={href}
                className={`flex min-h-11 flex-1 flex-col items-center justify-center rounded-2xl text-[11px] font-bold transition-colors ${
                  active ? 'bg-aqua-600 text-white' : 'text-slate-500'
                }`}
              >
                <Icon size={18} />
                <span>{label}</span>
              </Link>
            );
          })}

          <Link
            href="/listings/new"
            className="inline-flex min-h-11 items-center justify-center gap-1 rounded-2xl bg-orange-500 px-4 text-[11px] font-extrabold text-white"
          >
            <Plus size={17} />
            Sell
          </Link>
        </div>
      </div>
    </nav>
  );
}
