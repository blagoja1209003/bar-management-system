import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { DismissibleNotice } from '../../components/ui/DismissibleNotice';
import {
  loadTablets,
  revokeTablet,
  updateTablet,
} from '../../api/tablets';
import { AnalyticsPageFrame } from './AnalyticsPageFrame';
import { TabletRegistration } from './TabletRegistration';
import {
  DangerConfirmation,
  DetailValue,
  ManagementCreateDrawer,
  ManagementResourceCard,
  ResourceDrawer,
  ResourceField,
} from './ManagementResourceControls';

export function ManageTablets() {
  const navigate = useNavigate();
  const location = useLocation();
  const isRegisteringTablet = location.pathname.endsWith('/register');
  const [tablets, setTablets] = useState([]);
  const [total, setTotal] = useState(0);
  const [selectedTablet, setSelectedTablet] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [successMessage, setSuccessMessage] = useState('');

  function openTabletRegistration() {
    setSuccessMessage('');
    navigate('/management/manage/tablets/register');
  }

  function closeTabletRegistration() {
    navigate('/management/manage/tablets');
  }

  function handleTabletRegistered(tablet) {
    setTablets((current) => [tablet, ...current.filter((item) => item.id !== tablet.id)]);
    setTotal((current) => current + (tablets.some((item) => item.id === tablet.id) ? 0 : 1));
    setSuccessMessage(`${tablet.displayName} was registered successfully.`);
    closeTabletRegistration();
  }

  useEffect(() => {
    let isCancelled = false;

    async function load() {
      try {
        const result = await loadTablets();
        if (!isCancelled) {
          setTablets(result.tablets);
          setTotal(result.total);
          setError('');
        }
      } catch (requestError) {
        if (!isCancelled) {
          setTablets([]);
          setTotal(0);
          setError(requestError.message);
        }
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    }

    load();
    return () => { isCancelled = true; };
  }, [reloadKey]);

  function retry() {
    setIsLoading(true);
    setError('');
    setReloadKey((value) => value + 1);
  }

  function handleTabletChanged(updatedTablet) {
    setTablets((current) => current.map((tablet) => (
      tablet.id === updatedTablet.id ? updatedTablet : tablet
    )));
    setSelectedTablet(updatedTablet);
  }

  return (
    <AnalyticsPageFrame eyebrow="BUSINESS MANAGEMENT" title="Manage tablets">
      <ManagementResourceCard
        title="Tablets"
        countLabel={`${total} tablet${total === 1 ? '' : 's'} registered`}
        addLabel="Register tablet"
        onAdd={openTabletRegistration}
        isLoading={isLoading}
        error={error}
        onRetry={retry}
        isEmpty={tablets.length === 0}
        emptyMessage="No tablets have been registered yet."
        showAdd={false}
      >
        <div className="min-h-0 flex-1 overflow-y-auto">
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-[#10231d]">
              <tr className="border-b border-white/[0.07] text-xs uppercase tracking-[0.1em] text-[#8da99c]">
                <th className="px-6 py-4 font-bold">Tablet</th>
                <th className="px-4 py-4 font-bold">Device code</th>
                <th className="px-4 py-4 font-bold">Last seen</th>
                <th className="px-4 py-4 font-bold">Status</th>
                <th className="px-6 py-4 text-right font-bold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {tablets.map((tablet) => (
                <tr key={tablet.id} className="border-b border-white/[0.06] transition last:border-b-0 hover:bg-white/[0.035]">
                  <td className="px-6 py-4 font-bold text-white">{tablet.displayName}</td>
                  <td className="px-4 py-4 text-sm font-semibold text-[#c7d8d0]">{tablet.deviceCode}</td>
                  <td className="px-4 py-4 text-sm text-[#a9c0b5]">{formatDate(tablet.lastSeenAt)}</td>
                  <td className="px-4 py-4"><TabletStatus status={tablet.status} /></td>
                  <td className="px-6 py-4 text-right">
                    <button type="button" onClick={() => setSelectedTablet(tablet)} className="min-h-10 rounded-lg border border-white/10 bg-white/[0.035] px-4 text-sm font-bold text-[#c7d8d0] transition hover:border-emerald-200/25 hover:bg-emerald-300/10 hover:text-white">Manage</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ManagementResourceCard>

      {successMessage && (
        <div role="status" className="fixed bottom-6 right-6 z-40 rounded-xl border border-emerald-200/25 bg-[#16382d] px-5 py-3 text-sm font-bold text-emerald-100 shadow-2xl">
          {successMessage}
        </div>
      )}

      {isRegisteringTablet && (
        <ManagementCreateDrawer eyebrow="Manage tablets" title="Register this tablet" onClose={closeTabletRegistration}>
          <TabletRegistration embedded onRegistered={handleTabletRegistered} />
        </ManagementCreateDrawer>
      )}

      {selectedTablet && (
        <TabletPanel
          key={selectedTablet.id}
          tablet={selectedTablet}
          onClose={() => setSelectedTablet(null)}
          onChanged={handleTabletChanged}
        />
      )}
    </AnalyticsPageFrame>
  );
}

function TabletPanel({ tablet, onClose, onChanged }) {
  const [currentTablet, setCurrentTablet] = useState(tablet);
  const [displayName, setDisplayName] = useState(tablet.displayName);
  const [mode, setMode] = useState('view');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [reason, setReason] = useState('');

  async function handleSave(event) {
    event.preventDefault();
    if (!displayName.trim()) {
      setActionError('Enter a display name.');
      return;
    }
    setIsSubmitting(true);
    setActionError('');
    try {
      const updated = await updateTablet({ tabletId: currentTablet.id, displayName });
      setCurrentTablet(updated);
      setMode('view');
      onChanged(updated);
    } catch (error) {
      setActionError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRevoke(event) {
    event.preventDefault();
    if (!reason.trim()) {
      setActionError('Enter a reason for revoking this tablet.');
      return;
    }
    setIsSubmitting(true);
    setActionError('');
    try {
      const updated = await revokeTablet({ tabletId: currentTablet.id, reason });
      setCurrentTablet(updated);
      setMode('view');
      onChanged(updated);
    } catch (error) {
      setActionError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ResourceDrawer eyebrow="Tablet details" title={currentTablet.displayName} onClose={onClose}>
      {mode === 'view' && (
        <>
          <div className="mt-6 flex-1 space-y-4 overflow-y-auto">
            <DetailValue label="Device code" value={currentTablet.deviceCode} />
            <DetailValue label="Status" value={currentTablet.status} />
            <DetailValue label="Registered" value={formatDate(currentTablet.registeredAt)} />
            <DetailValue label="Last seen" value={formatDate(currentTablet.lastSeenAt)} />
            {currentTablet.revokedAt && <DetailValue label="Revoked" value={formatDate(currentTablet.revokedAt)} />}
          </div>
          <footer className="mt-6 flex gap-3 border-t border-white/10 pt-5">
            <button type="button" onClick={() => setMode('edit')} disabled={currentTablet.status === 'REVOKED'} className="min-h-12 flex-1 rounded-xl bg-emerald-300 px-5 text-sm font-black text-[#052e25] transition hover:bg-emerald-200 disabled:opacity-45">Rename tablet</button>
            <button type="button" onClick={() => setMode('revoke')} disabled={currentTablet.status === 'REVOKED'} className="min-h-12 flex-1 rounded-xl border border-red-300/30 bg-red-400/10 px-5 text-sm font-bold text-red-100 transition hover:bg-red-400/20 disabled:opacity-45">Revoke</button>
          </footer>
        </>
      )}

      {mode === 'edit' && (
        <form onSubmit={handleSave} className="mt-6 flex flex-1 flex-col">
          <div className="space-y-5">
            <ResourceField label="Display name" name="tabletDisplayName" value={displayName} onChange={(event) => { setDisplayName(event.target.value); setActionError(''); }} />
            <p className="text-sm leading-6 text-[#8da99c]">The stable device code stays unchanged. Only the readable name shown to managers and workers is updated.</p>
            {actionError && <DismissibleNotice appearance="dark">{actionError}</DismissibleNotice>}
          </div>
          <div className="mt-auto flex gap-3 border-t border-white/10 pt-5">
            <button type="button" onClick={() => { setMode('view'); setDisplayName(currentTablet.displayName); setActionError(''); }} disabled={isSubmitting} className="min-h-12 flex-1 rounded-xl border border-white/10 bg-white/[0.04] text-sm font-bold text-white">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="min-h-12 flex-1 rounded-xl bg-emerald-300 text-sm font-black text-[#052e25] disabled:opacity-50">{isSubmitting ? 'Saving...' : 'Save name'}</button>
          </div>
        </form>
      )}

      {mode === 'revoke' && (
        <div className="mt-6">
          <DangerConfirmation
            title={`Revoke ${currentTablet.displayName}?`}
            message="The tablet token becomes invalid immediately and any active station assignment is ended. The physical tablet must be registered again before workers can use it."
            reason={reason}
            onReasonChange={(event) => { setReason(event.target.value); setActionError(''); }}
            error={actionError}
            onCancel={() => { setMode('view'); setReason(''); setActionError(''); }}
            onSubmit={handleRevoke}
            isSubmitting={isSubmitting}
            submitLabel="Confirm revocation"
          />
        </div>
      )}
    </ResourceDrawer>
  );
}

function TabletStatus({ status }) {
  const styles = {
    ACTIVE: 'border-emerald-200/20 bg-emerald-300/10 text-emerald-100',
    PENDING: 'border-amber-200/20 bg-amber-300/10 text-amber-100',
    REVOKED: 'border-red-200/20 bg-red-300/10 text-red-100',
  };
  return <span className={`inline-flex min-h-7 items-center rounded-full border px-3 text-xs font-bold ${styles[status] ?? 'border-white/10 bg-white/[0.04] text-[#a9c0b5]'}`}>{status}</span>;
}

function formatDate(value) {
  if (!value) return 'Not available';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Not available' : date.toLocaleString();
}
