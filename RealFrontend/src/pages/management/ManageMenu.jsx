import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { DismissibleNotice } from '../../components/ui/DismissibleNotice';
import {
  deactivateMenuCategory,
  deactivateMenuItem,
  loadMenuCategories,
  loadMenuItems,
  updateMenuCategory,
  updateMenuItem,
} from '../../api/catalog';
import { AnalyticsPageFrame } from './AnalyticsPageFrame';
import { AddMenuCategory } from './AddMenuCategory';
import { AddMenuItem } from './AddMenuItem';
import { CategoryRoutingContent } from './CategoryRouting';
import {
  DangerConfirmation,
  DetailValue,
  ManagementCreateDrawer,
  ManagementResourceCard,
  ResourceDrawer,
  ResourceField,
  StatusBadge,
} from './ManagementResourceControls';

const tabs = [
  { id: 'categories', label: 'Categories' },
  { id: 'items', label: 'Items' },
  { id: 'routing', label: 'Routing' },
];

export function ManageMenu() {
  const navigate = useNavigate();
  const location = useLocation();
  const isAddingCategory = location.pathname.endsWith('/categories/new');
  const isAddingItem = location.pathname.endsWith('/items/new');
  const [activeTab, setActiveTab] = useState(isAddingItem ? 'items' : 'categories');
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    let isCancelled = false;

    async function load() {
      try {
        const [loadedCategories, loadedItems] = await Promise.all([
          loadMenuCategories({ activeOnly: false }),
          loadMenuItems({ activeOnly: false }),
        ]);
        if (!isCancelled) {
          setCategories(loadedCategories);
          setItems(loadedItems);
          setError('');
        }
      } catch (requestError) {
        if (!isCancelled) {
          setCategories([]);
          setItems([]);
          setError(requestError.message);
        }
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    }

    load();
    return () => { isCancelled = true; };
  }, [reloadKey]);

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  );

  const records = activeTab === 'categories' ? categories : items;
  const singular = activeTab === 'categories' ? 'category' : 'item';

  function retry() {
    setIsLoading(true);
    setError('');
    setReloadKey((value) => value + 1);
  }

  function handleChanged(updatedRecord) {
    const setter = activeTab === 'categories' ? setCategories : setItems;
    setter((current) => current.map((record) => (
      record.id === updatedRecord.id ? updatedRecord : record
    )));
    setSelectedRecord(updatedRecord);
  }

  function addCurrentType() {
    setSuccessMessage('');
    navigate(activeTab === 'categories' ? '/management/manage/menu/categories/new' : '/management/manage/menu/items/new');
  }

  function closeCreateDrawer() {
    navigate('/management/manage/menu');
  }

  function handleCategoryCreated(category) {
    setCategories((current) => [...current, category]);
    setSuccessMessage(`${category.name} was created successfully.`);
    closeCreateDrawer();
  }

  function handleItemCreated(item) {
    setItems((current) => [...current, item]);
    setSuccessMessage(`${item.name} was created successfully.`);
    closeCreateDrawer();
  }

  return (
    <AnalyticsPageFrame eyebrow="BUSINESS MANAGEMENT" title="Manage menu">
      <nav aria-label="Menu management sections" className="liquid-glass flex shrink-0 gap-2 rounded-[20px] p-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => { setActiveTab(tab.id); setSelectedRecord(null); }}
            className={`min-h-11 rounded-xl border px-5 text-sm font-bold transition ${activeTab === tab.id ? 'border-emerald-200/35 bg-emerald-300/15 text-white' : 'border-transparent text-[#a9c0b5] hover:bg-white/[0.05] hover:text-white'}`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {activeTab === 'routing' ? (
        <CategoryRoutingContent />
      ) : (
        <ManagementResourceCard
          title={activeTab === 'categories' ? 'Menu categories' : 'Menu items'}
          countLabel={`${records.length} ${singular}${records.length === 1 ? '' : 's'} registered`}
          addLabel={`Add ${singular}`}
          onAdd={addCurrentType}
          isLoading={isLoading}
          error={error}
          onRetry={retry}
          isEmpty={records.length === 0}
          emptyMessage={`No menu ${activeTab} have been added yet.`}
        >
          <div className="min-h-0 flex-1 overflow-y-auto">
            <table className="w-full border-collapse text-left">
              <thead className="sticky top-0 z-10 bg-[#10231d]">
                <tr className="border-b border-white/[0.07] text-xs uppercase tracking-[0.1em] text-[#8da99c]">
                  <th className="px-6 py-4 font-bold">Name</th>
                  <th className="px-4 py-4 font-bold">Code</th>
                  {activeTab === 'items' && <th className="px-4 py-4 font-bold">Category</th>}
                  <th className="px-4 py-4 font-bold">Status</th>
                  <th className="px-6 py-4 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id} className="border-b border-white/[0.06] transition last:border-b-0 hover:bg-white/[0.035]">
                    <td className="px-6 py-4">
                      <p className="font-bold text-white">{record.name}</p>
                      <p className="mt-1 text-xs text-[#8da99c]">{record.description ?? 'No description'}</p>
                    </td>
                    <td className="px-4 py-4 text-sm font-semibold text-[#c7d8d0]">{record.code}</td>
                    {activeTab === 'items' && <td className="px-4 py-4 text-sm text-[#a9c0b5]">{categoryById.get(record.menuCategoryId)?.name ?? 'Unknown category'}</td>}
                    <td className="px-4 py-4"><StatusBadge active={record.isActive} /></td>
                    <td className="px-6 py-4 text-right">
                      <button type="button" onClick={() => setSelectedRecord(record)} className="min-h-10 rounded-lg border border-white/10 bg-white/[0.035] px-4 text-sm font-bold text-[#c7d8d0] transition hover:border-emerald-200/25 hover:bg-emerald-300/10 hover:text-white">Manage</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ManagementResourceCard>
      )}

      {selectedRecord && (
        <MenuRecordPanel
          key={`${activeTab}-${selectedRecord.id}`}
          type={activeTab === 'categories' ? 'category' : 'item'}
          record={selectedRecord}
          categoryName={activeTab === 'items' ? categoryById.get(selectedRecord.menuCategoryId)?.name : null}
          onClose={() => setSelectedRecord(null)}
          onChanged={handleChanged}
        />
      )}

      {successMessage && (
        <div role="status" className="fixed bottom-6 right-6 z-40 rounded-xl border border-emerald-200/25 bg-[#16382d] px-5 py-3 text-sm font-bold text-emerald-100 shadow-2xl">
          {successMessage}
        </div>
      )}

      {isAddingCategory && (
        <ManagementCreateDrawer eyebrow="Manage menu" title="Add menu category" onClose={closeCreateDrawer}>
          <AddMenuCategory embedded onCreated={handleCategoryCreated} />
        </ManagementCreateDrawer>
      )}

      {isAddingItem && (
        <ManagementCreateDrawer eyebrow="Manage menu" title="Add menu item" onClose={closeCreateDrawer}>
          <AddMenuItem embedded onCreated={handleItemCreated} />
        </ManagementCreateDrawer>
      )}
    </AnalyticsPageFrame>
  );
}

function MenuRecordPanel({ type, record, categoryName, onClose, onChanged }) {
  const [currentRecord, setCurrentRecord] = useState(record);
  const [form, setForm] = useState({ name: record.name, description: record.description ?? '' });
  const [mode, setMode] = useState('view');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [reason, setReason] = useState('');
  const label = type === 'category' ? 'category' : 'item';

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setActionError('');
  }

  async function handleSave(event) {
    event.preventDefault();
    if (!form.name.trim()) {
      setActionError(`Enter a ${label} name.`);
      return;
    }
    setIsSubmitting(true);
    setActionError('');
    try {
      const updated = type === 'category'
        ? await updateMenuCategory({ menuCategoryId: currentRecord.id, ...form })
        : await updateMenuItem({ menuItemId: currentRecord.id, ...form });
      setCurrentRecord(updated);
      setMode('view');
      onChanged(updated);
    } catch (error) {
      setActionError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDeactivate(event) {
    event.preventDefault();
    if (!reason.trim()) {
      setActionError(`Enter a reason for deactivating this ${label}.`);
      return;
    }
    setIsSubmitting(true);
    setActionError('');
    try {
      const updated = type === 'category'
        ? await deactivateMenuCategory({ menuCategoryId: currentRecord.id, reason })
        : await deactivateMenuItem({ menuItemId: currentRecord.id, reason });
      setCurrentRecord(updated);
      setMode('view');
      onChanged(updated);
    } catch (error) {
      setActionError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ResourceDrawer eyebrow={`Menu ${label} details`} title={currentRecord.name} onClose={onClose}>
      {mode === 'view' && (
        <>
          <div className="mt-6 flex-1 space-y-4 overflow-y-auto">
            <DetailValue label={`${label} code`} value={currentRecord.code} />
            {type === 'item' && <DetailValue label="Category" value={categoryName ?? 'Unknown category'} />}
            <DetailValue label="Description" value={currentRecord.description ?? 'No description'} />
            <DetailValue label="Status" value={currentRecord.isActive ? 'Active' : 'Inactive'} />
          </div>
          <footer className="mt-6 flex gap-3 border-t border-white/10 pt-5">
            <button type="button" onClick={() => setMode('edit')} disabled={!currentRecord.isActive} className="min-h-12 flex-1 rounded-xl bg-emerald-300 px-5 text-sm font-black text-[#052e25] transition hover:bg-emerald-200 disabled:opacity-45">Edit {label}</button>
            <button type="button" onClick={() => setMode('deactivate')} disabled={!currentRecord.isActive} className="min-h-12 flex-1 rounded-xl border border-red-300/30 bg-red-400/10 px-5 text-sm font-bold text-red-100 transition hover:bg-red-400/20 disabled:opacity-45">Deactivate</button>
          </footer>
        </>
      )}

      {mode === 'edit' && (
        <form onSubmit={handleSave} className="mt-6 flex flex-1 flex-col">
          <div className="space-y-5">
            <ResourceField label={`${label[0].toUpperCase()}${label.slice(1)} name`} name="name" value={form.name} onChange={handleChange} />
            <ResourceField label="Description (optional)" name="description" value={form.description} onChange={handleChange} />
            {actionError && <DismissibleNotice appearance="dark">{actionError}</DismissibleNotice>}
          </div>
          <div className="mt-auto flex gap-3 border-t border-white/10 pt-5">
            <button type="button" onClick={() => { setMode('view'); setActionError(''); }} disabled={isSubmitting} className="min-h-12 flex-1 rounded-xl border border-white/10 bg-white/[0.04] text-sm font-bold text-white">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="min-h-12 flex-1 rounded-xl bg-emerald-300 text-sm font-black text-[#052e25] disabled:opacity-50">{isSubmitting ? 'Saving...' : 'Save changes'}</button>
          </div>
        </form>
      )}

      {mode === 'deactivate' && (
        <div className="mt-6">
          <DangerConfirmation
            title={`Deactivate ${currentRecord.name}?`}
            message={type === 'category' ? 'A category can be deactivated only after all of its active menu items are deactivated.' : 'The item will stop being available for future POS orders, while its history remains available.'}
            reason={reason}
            onReasonChange={(event) => { setReason(event.target.value); setActionError(''); }}
            error={actionError}
            onCancel={() => { setMode('view'); setReason(''); setActionError(''); }}
            onSubmit={handleDeactivate}
            isSubmitting={isSubmitting}
            submitLabel="Confirm deactivation"
          />
        </div>
      )}
    </ResourceDrawer>
  );
}
