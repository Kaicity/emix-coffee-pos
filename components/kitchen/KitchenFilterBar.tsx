'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { OrderType } from '@/types/database.types';
import { LayoutGrid, Coffee, ShoppingBag } from 'lucide-react';

interface KitchenFilterBarProps {
  activeFilter: 'all' | OrderType;
  onFilterChange: (filter: 'all' | OrderType) => void;
  counts: {
    all: number;
    dine_in: number;
    takeaway: number;
  };
}

const filters: {
  key: 'all' | OrderType;
  label: string;
  icon: React.ElementType;
}[] = [
  { key: 'all', label: 'Tất cả', icon: LayoutGrid },
  { key: 'dine_in', label: 'Tại quán', icon: Coffee },
  { key: 'takeaway', label: 'Mang đi', icon: ShoppingBag },
];

export default function KitchenFilterBar({
  activeFilter,
  onFilterChange,
  counts,
}: KitchenFilterBarProps) {
  return (
    <div className="flex items-center gap-2">
      {filters.map(({ key, label, icon: Icon }) => {
        const count = counts[key];
        const isActive = activeFilter === key;
        return (
          <button
            key={key}
            type="button"
            onClick={() => onFilterChange(key)}
            className={cn(
              'flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border',
              isActive
                ? 'bg-amber-800 text-amber-50 border-amber-900 shadow-sm shadow-amber-900/20'
                : 'bg-white text-stone-600 border-stone-200 hover:border-amber-300 hover:text-amber-900 hover:bg-amber-50'
            )}
          >
            <Icon className="size-3.5" />
            <span>{label}</span>
            {count > 0 && (
              <span
                className={cn(
                  'ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold font-mono',
                  isActive ? 'bg-amber-950/30 text-amber-100' : 'bg-stone-100 text-stone-700'
                )}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
