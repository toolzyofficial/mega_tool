import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Edit3, FolderCog, Power, Search } from 'lucide-react';
import { useAppData } from '../../contexts/AppDataContext';
import { ToolCategory, ToolCategoryId, ToolItem } from '../../types';
import { AVAILABLE_ICON_NAMES, ToolIcon } from '../../components/common/ToolIcon';
import { Modal } from '../../components/common/Modal';
import { FormField, inputClassName } from '../../components/common/FormField';
import { useToast } from '../../contexts/ToastContext';

export const AdminToolsPage: React.FC = () => {
  const { tools, setTools, categories, setCategories } = useAppData();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<ToolCategoryId | 'all'>('all');
  const [editingTool, setEditingTool] = useState<ToolItem | null>(null);
  const [catModalOpen, setCatModalOpen] = useState(false);

  const sortedTools = useMemo(
    () => [...tools].sort((a, b) => a.order - b.order),
    [tools]
  );

  const filteredTools = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedTools.filter((t) => {
      if (catFilter !== 'all' && t.categoryId !== catFilter) return false;
      if (!q) return true;
      return t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q);
    });
  }, [catFilter, search, sortedTools]);

  const toggleToolEnabled = (tool: ToolItem) => {
    setTools((prev) =>
      prev.map((t) => (t.id === tool.id ? { ...t, enabled: !t.enabled } : t))
    );
    showToast(`${tool.name} ${tool.enabled ? 'disabled' : 'enabled'}`, 'info');
  };

  const moveToolOrder = (toolId: string, direction: -1 | 1) => {
    const idx = sortedTools.findIndex((t) => t.id === toolId);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= sortedTools.length) return;
    const reordered = [...sortedTools];
    [reordered[idx], reordered[swapIdx]] = [reordered[swapIdx], reordered[idx]];
    const normalized = reordered.map((item, i) => ({ ...item, order: i + 1 }));
    setTools(normalized);
  };

  const saveToolEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTool) return;
    setTools((prev) =>
      prev.map((t) => (t.id === editingTool.id ? editingTool : t))
    );
    showToast(`Updated ${editingTool.name}`, 'success');
    setEditingTool(null);
  };

  const updateCategoryField = (catId: ToolCategoryId, patch: Partial<ToolCategory>) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === catId ? { ...c, ...patch } : c))
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            Tools Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Enable/disable tools, customize names, descriptions, icons, categories, and card order.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCatModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-850 px-4 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-navy-800"
        >
          <FolderCog className="h-4 w-4 text-brand-purple" />
          Manage Categories
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter tools..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 pl-10 pr-3 py-2.5 text-xs sm:text-sm focus:border-brand-purple focus:outline-none"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value as ToolCategoryId | 'all')}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 px-3.5 py-2.5 text-xs sm:text-sm focus:border-brand-purple focus:outline-none"
        >
          <option value="all">All Categories ({tools.length})</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Tools List */}
      <div className="space-y-2.5">
        {filteredTools.map((tool) => {
          const cat = categories.find((c) => c.id === tool.categoryId);
          return (
            <div
              key={tool.id}
              className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                tool.enabled
                  ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850'
                  : 'border-slate-200/60 dark:border-slate-800/60 bg-slate-100/60 dark:bg-navy-900/50 opacity-75'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-purple/10 dark:bg-brand-purple/25 text-brand-purple dark:text-violet-300">
                  <ToolIcon name={tool.iconName} className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {tool.name}
                    </h3>
                    <span className="rounded-md bg-slate-100 dark:bg-navy-800 px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      {cat?.name}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">#{tool.order}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                    {tool.description}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => moveToolOrder(tool.id, -1)}
                  aria-label={`Move ${tool.name} up`}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 hover:bg-slate-100 dark:hover:bg-navy-800"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveToolOrder(tool.id, 1)}
                  aria-label={`Move ${tool.name} down`}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 hover:bg-slate-100 dark:hover:bg-navy-800"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingTool({ ...tool })}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-navy-800"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => toggleToolEnabled(tool)}
                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                    tool.enabled
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : 'bg-slate-200 dark:bg-navy-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Power className="h-3.5 w-3.5" />
                  {tool.enabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Tool Modal */}
      <Modal
        open={Boolean(editingTool)}
        onClose={() => setEditingTool(null)}
        title="Edit Tool Card"
      >
        {editingTool && (
          <form onSubmit={saveToolEdit} className="space-y-4">
            <FormField label="Tool Name" required>
              <input
                type="text"
                value={editingTool.name}
                onChange={(e) => setEditingTool({ ...editingTool, name: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField label="Description" required>
              <textarea
                rows={3}
                value={editingTool.description}
                onChange={(e) => setEditingTool({ ...editingTool, description: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <div className="grid grid-cols-2 gap-3">
              <FormField label="Category">
                <select
                  value={editingTool.categoryId}
                  onChange={(e) =>
                    setEditingTool({
                      ...editingTool,
                      categoryId: e.target.value as ToolCategoryId,
                    })
                  }
                  className={inputClassName}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Icon">
                <select
                  value={editingTool.iconName}
                  onChange={(e) => setEditingTool({ ...editingTool, iconName: e.target.value })}
                  className={inputClassName}
                >
                  {AVAILABLE_ICON_NAMES.map((icon) => (
                    <option key={icon} value={icon}>
                      {icon}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingTool(null)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-2 text-xs font-semibold text-white"
              >
                Save Changes
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Manage Categories Modal */}
      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title="Manage Tool Categories"
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-3">
          {[...categories]
            .sort((a, b) => a.order - b.order)
            .map((cat) => (
              <div
                key={cat.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={cat.name}
                    onChange={(e) => updateCategoryField(cat.id, { name: e.target.value })}
                    className={inputClassName}
                  />
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={cat.order}
                    onChange={(e) =>
                      updateCategoryField(cat.id, { order: Number(e.target.value) || 1 })
                    }
                    className={inputClassName}
                  />
                </div>
                <input
                  type="text"
                  value={cat.description}
                  onChange={(e) => updateCategoryField(cat.id, { description: e.target.value })}
                  className={inputClassName}
                />
              </div>
            ))}
        </div>
      </Modal>
    </div>
  );
};
