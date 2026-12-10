/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { NestedListItem } from '../../types';

interface NestedStudyGuideRendererProps {
  items: NestedListItem[];
  className?: string;
  renderText?: (text: string) => React.ReactNode;
  renderItemFooter?: (item: NestedListItem, path: string) => React.ReactNode;
}

const LEVEL_STYLES: Record<number, string> = {
  0: 'border-l-2 border-[#5B0617]/25 pl-4 space-y-2.5',
  1: 'border-l-2 border-[#B99A68]/50 pl-4 mt-2 space-y-2',
  2: 'border-l border-[#E4E4E7] pl-3.5 mt-1.5 space-y-1.5',
};

const NestedBranch: React.FC<{
  items: NestedListItem[];
  parentPath: string;
  renderText?: (text: string) => React.ReactNode;
  renderItemFooter?: (item: NestedListItem, path: string) => React.ReactNode;
}> = ({ items, parentPath, renderText, renderItemFooter }) => {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <ul className="space-y-2.5">
      {items.map((item, idx) => {
        const path = parentPath ? `${parentPath}.${idx}` : String(idx);
        const depth = Math.max(0, Number(item.level) || 0);
        const branchClass = LEVEL_STYLES[Math.min(depth, 2)] || LEVEL_STYLES[2];
        const hasChildren = Array.isArray(item.children) && item.children.length > 0;

        return (
          <li key={path} className={depth > 0 ? branchClass : 'space-y-1.5'}>
            <div className="flex items-start gap-2.5">
              {item.marker ? (
                <span
                  className={`shrink-0 font-bold tabular-nums ${
                    depth === 0
                      ? 'inline-flex items-center justify-center min-w-[1.5rem] px-1.5 py-0.5 rounded bg-[#5B0617]/10 text-[#5B0617] text-xs mt-0.5'
                      : 'text-xs text-[#7A1F2B] mt-0.5'
                  }`}
                >
                  {item.marker}
                </span>
              ) : (
                <span
                  className={`shrink-0 rounded-full mt-2 ${
                    depth === 0
                      ? 'w-2 h-2 bg-[#5B0617]'
                      : depth === 1
                      ? 'w-1.5 h-1.5 bg-[#B99A68]'
                      : 'w-1.5 h-1.5 bg-[#71717A]'
                  }`}
                />
              )}

              <div className="flex-1 min-w-0">
                <p
                  className={`leading-relaxed break-words ${
                    depth === 0
                      ? 'text-sm sm:text-[15px] text-[#18181B] font-medium'
                      : 'text-xs sm:text-sm text-[#3F3F46]'
                  }`}
                >
                  {renderText ? renderText(item.text) : item.text}
                </p>
                {renderItemFooter ? renderItemFooter(item, path) : null}
              </div>
            </div>

            {hasChildren && (
              <div className="pl-3 sm:pl-5 pt-1">
                <NestedBranch
                  items={item.children}
                  parentPath={path}
                  renderText={renderText}
                  renderItemFooter={renderItemFooter}
                />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
};

export const NestedStudyGuideRenderer: React.FC<NestedStudyGuideRendererProps> = ({
  items,
  className = '',
  renderText,
  renderItemFooter,
}) => {
  if (!Array.isArray(items) || items.length === 0) {
    return null;
  }

  return (
    <div className={`space-y-3 ${className}`} data-testid="nested-study-guide-renderer">
      <NestedBranch
        items={items}
        parentPath=""
        renderText={renderText}
        renderItemFooter={renderItemFooter}
      />
    </div>
  );
};

export default NestedStudyGuideRenderer;
