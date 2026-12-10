/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Plus, Trash2, CornerDownRight } from 'lucide-react';
import { NestedListItem } from '../../types';

interface NestedStudyGuideEditorProps {
  items: NestedListItem[];
  onChange: (updated: NestedListItem[]) => void;
  idPrefix?: string;
}

function updateAtPath(
  list: NestedListItem[],
  path: number[],
  updater: (item: NestedListItem) => NestedListItem | null
): NestedListItem[] {
  if (path.length === 0) return list;
  const [head, ...rest] = path;
  return list
    .map((item, idx) => {
      if (idx !== head) return item;
      if (rest.length === 0) {
        return updater(item);
      }
      return {
        ...item,
        children: updateAtPath(item.children || [], rest, updater),
      };
    })
    .filter((item): item is NestedListItem => item !== null);
}

function addChildAtPath(
  list: NestedListItem[],
  path: number[],
  newChild: Omit<NestedListItem, 'level'>
): NestedListItem[] {
  if (path.length === 0) {
    return [...list, { ...newChild, level: 0 }];
  }
  const [head, ...rest] = path;
  return list.map((item, idx) => {
    if (idx !== head) return item;
    if (rest.length === 0) {
      const nextLevel = (Number(item.level) || 0) + 1;
      return {
        ...item,
        children: [
          ...(item.children || []),
          { ...newChild, level: nextLevel },
        ],
      };
    }
    return {
      ...item,
      children: addChildAtPath(item.children || [], rest, newChild),
    };
  });
}

const NestedEditorBranch: React.FC<{
  items: NestedListItem[];
  parentPath: number[];
  rootItems: NestedListItem[];
  onChange: (updated: NestedListItem[]) => void;
  idPrefix: string;
}> = ({ items, parentPath, rootItems, onChange, idPrefix }) => {
  return (
    <div className="space-y-2">
      {items.map((item, idx) => {
        const currentPath = [...parentPath, idx];
        const pathKey = currentPath.join('-');
        const depth = Math.max(0, Number(item.level) || parentPath.length);

        return (
          <div
            key={pathKey}
            className={`rounded-xl border border-[#E4E4E7] bg-white p-2.5 space-y-2 ${
              depth > 0 ? 'ml-4 sm:ml-6 border-l-2 border-l-[#5B0617]/30' : ''
            }`}
          >
            <div className="flex flex-wrap sm:flex-nowrap items-start gap-2">
              <input
                type="text"
                value={item.marker ?? ''}
                onChange={(e) => {
                  const val = e.target.value;
                  onChange(
                    updateAtPath(rootItems, currentPath, (node) => ({
                      ...node,
                      marker: val === '' ? null : val,
                    }))
                  );
                }}
                placeholder="1."
                aria-label={`Marker for item ${pathKey}`}
                id={`${idPrefix}-marker-${pathKey}`}
                className="w-14 shrink-0 px-2 py-1.5 rounded-lg border border-[#E4E4E7] text-xs font-bold text-center text-[#5B0617] focus:outline-none focus:border-[#5B0617]"
              />
              <textarea
                rows={2}
                value={item.text}
                onChange={(e) => {
                  const val = e.target.value;
                  onChange(
                    updateAtPath(rootItems, currentPath, (node) => ({
                      ...node,
                      text: val,
                    }))
                  );
                }}
                placeholder="Study guide point or sub-question..."
                aria-label={`Text for item ${pathKey}`}
                id={`${idPrefix}-text-${pathKey}`}
                className="flex-1 min-w-[180px] px-2.5 py-1.5 rounded-lg border border-[#E4E4E7] text-xs text-[#18181B] focus:outline-none focus:border-[#5B0617]"
              />
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onChange(
                      addChildAtPath(rootItems, currentPath, {
                        marker: `${(item.children?.length || 0) + 1}.`,
                        text: '',
                        children: [],
                      })
                    )
                  }
                  className="px-2 py-1.5 rounded-lg bg-[#FAF8F5] hover:bg-[#5B0617]/10 text-[#5B0617] text-[11px] font-bold flex items-center gap-1 border border-[#E4E4E7] cursor-pointer"
                  title="Add sub-item under this point"
                  id={`${idPrefix}-add-child-${pathKey}`}
                >
                  <CornerDownRight className="w-3 h-3" />
                  <span>Sub-item</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChange(updateAtPath(rootItems, currentPath, () => null))}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  title="Remove item and children"
                  id={`${idPrefix}-delete-${pathKey}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {Array.isArray(item.children) && item.children.length > 0 && (
              <NestedEditorBranch
                items={item.children}
                parentPath={currentPath}
                rootItems={rootItems}
                onChange={onChange}
                idPrefix={idPrefix}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};

export const NestedStudyGuideEditor: React.FC<NestedStudyGuideEditorProps> = ({
  items,
  onChange,
  idPrefix = 'nested-guide',
}) => {
  const safeItems = Array.isArray(items) ? items : [];

  const handleAddTopLevel = () => {
    onChange([
      ...safeItems,
      {
        marker: `${safeItems.length + 1}.`,
        text: '',
        level: 0,
        children: [],
      },
    ]);
  };

  return (
    <div className="space-y-2.5" data-testid="nested-study-guide-editor">
      {safeItems.length === 0 ? (
        <p className="text-[11px] text-[#71717A] italic">
          No nested study guide points extracted for this lesson yet.
        </p>
      ) : (
        <NestedEditorBranch
          items={safeItems}
          parentPath={[]}
          rootItems={safeItems}
          onChange={onChange}
          idPrefix={idPrefix}
        />
      )}

      <button
        type="button"
        onClick={handleAddTopLevel}
        id={`${idPrefix}-add-root`}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-[#18181B] font-bold text-xs cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>Add Study Guide Point</span>
      </button>
    </div>
  );
};

export default NestedStudyGuideEditor;
