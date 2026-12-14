/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Search, X } from 'lucide-react';

interface HymnSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
  placeholder?: string;
  autoFocus?: boolean;
  className?: string;
}

export default function HymnSearchBar({
  value,
  onChange,
  onClear,
  placeholder = 'Search number, title, or lyrics...',
  autoFocus = false,
  className = '',
}: HymnSearchBarProps) {
  return (
    <div className={`relative ${className}`} id="hymn-search-bar-wrapper">
      <div className="hymn-search relative flex items-center">
        <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-[var(--color-primary)] pointer-events-none">
          <Search className="w-4 h-4" />
        </span>

        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoFocus={autoFocus}
          aria-label="Search hymns"
          className="hymn-search-input pl-11 pr-11 w-full rounded-full placeholder:text-[var(--color-text-light)]"
          id="hymn-search-input"
        />

        {value && (
          <button
            type="button"
            onClick={onClear}
            className="absolute inset-y-0 right-0 pr-3.5 min-w-[44px] flex items-center justify-end text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors cursor-pointer"
            aria-label="Clear hymn search"
            id="clear-hymn-search-btn"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
