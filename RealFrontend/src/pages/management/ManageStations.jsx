import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { DismissibleNotice } from '../../components/ui/DismissibleNotice';
import {
  deactivateStation,
  loadStations,
  updateStation,
} from '../../api/stations';
import { AnalyticsPageFrame } from './AnalyticsPageFrame';
import { AddStation } from './AddStation';
import {
  DangerConfirmation,
  DetailValue,
  ManagementCreateDrawer,
  ManagementResourceCard,
  ResourceDrawer,
  ResourceField,
  StatusBadge,
} from './ManagementResourceControls';

export function ManageStations() {
  const navigate = useNavigate();
  const location = useLocation();
  const isAddingStation = location.pathname.endsWith('/new');
  const [stations, setStations] = useState([]);
  const [selectedStation, setSelectedStation] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [successMessage, setSuccessMessage] = useState('');

  function openAddStation() {
    setSuccessMessage('');
    navigate('/management/manage/stations/new');
  }

  function closeAddStation() {
    navigate('/management/manage/stations');
  }

  function handleStationCreated(station) {
    setStations((current) => [...current, station].sort((first, second) => first.displayOrder - second.displayOrder));
    setSuccessMessage(`${station.name} station was created successfully.`);
    closeAddStation();
  }

  useEffect(() => {
    let isCancelled = false;

    async function load() {
      try {
        const result = await loadStations({ activeOnly: false });
        if (!isCancelled) {
          setStations(result);
          setError('');
        }
      } catch (requestError) {
        if (!isCancelled) {
          setStations([]);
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

  function handleStationChanged(updatedStation) {
    setStations((current) => current.map((station) => (
      station.id === updatedStation.id ? updatedStation : station
    )));
    setSelectedStation(updatedStation);
  }

  return (
    <AnalyticsPageFrame eyebrow="BUSINESS MANAGEMENT" title="Manage stations">
      <ManagementResourceCard
        title="Stations"
        countLabel={`${stations.length} station${stations.length === 1 ? '' : 's'} registered`}
        addLabel="Add station"
        onAdd={openAddStation}
        isLoading={isLoading}
        error={error}
        onRetry={retry}
        isEmpty={stations.length === 0}
        emptyMessage="No preparation stations have been added yet."
      >
        <div className="min-h-0 flex-1 overflow-y-auto">
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-[#10231d]">
              <tr className="border-b border-white/[0.07] text-xs uppercase tracking-[0.1em] text-[#8da99c]">
                <th className="px-6 py-4 font-bold">Station</th>
                <th className="px-4 py-4 font-bold">Code</th>
                <th className="px-4 py-4 font-bold">Order</th>
                <th className="px-4 py-4 font-bold">Status</th>
                <th className="px-6 py-4 text-right font-bold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {stations.map((station) => (
                <tr key={station.id} className="border-b border-white/[0.06] transition last:border-b-0 hover:bg-white/[0.035]">
                  <td className="px-6 py-4">
                    <p className="font-bold text-white">{station.name}</p>
                    <p className="mt-1 text-xs text-[#8da99c]">{station.description ?? 'No description'}</p>
                  </td>
                  <td className="px-4 py-4 text-sm font-semibold text-[#c7d8d0]">{station.code}</td>
                  <td className="px-4 py-4 text-sm text-[#a9c0b5]">{station.displayOrder}</td>
                  <td className="px-4 py-4"><StatusBadge active={station.isActive} /></td>
                  <td className="px-6 py-4 text-right">
                    <button type="button" onClick={() => setSelectedStation(station)} className="min-h-10 rounded-lg border border-white/10 bg-white/[0.035] px-4 text-sm font-bold text-[#c7d8d0] transition hover:border-emerald-200/25 hover:bg-emerald-300/10 hover:text-white">Manage</button>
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

      {isAddingStation && (
        <ManagementCreateDrawer eyebrow="Manage stations" title="Add station" onClose={closeAddStation}>
          <AddStation embedded onCreated={handleStationCreated} />
        </ManagementCreateDrawer>
      )}

      {selectedStation && (
        <StationPanel
          key={selectedStation.id}
          station={selectedStation}
          onClose={() => setSelectedStation(null)}
          onChanged={handleStationChanged}
        />
      )}
    </AnalyticsPageFrame>
  );
}

function StationPanel({ station, onClose, onChanged }) {
  const [currentStation, setCurrentStation] = useState(station);
  const [form, setForm] = useState({
    name: station.name,
    description: station.description ?? '',
    displayOrder: String(station.displayOrder),
  });
  const [mode, setMode] = useState('view');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [reason, setReason] = useState('');

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setActionError('');
  }

  async function handleSave(event) {
    event.preventDefault();
    if (!form.name.trim() || form.displayOrder === '' || Number(form.displayOrder) < 0) {
      setActionError('Enter a station name and a valid display order.');
      return;
    }
    setIsSubmitting(true);
    setActionError('');
    try {
      const updated = await updateStation({ stationId: currentStation.id, ...form });
      setCurrentStation(updated);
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
      setActionError('Enter a reason for deactivating this station.');
      return;
    }
    setIsSubmitting(true);
    setActionError('');
    try {
      const updated = await deactivateStation({ stationId: currentStation.id, reason });
      setCurrentStation(updated);
      setMode('view');
      onChanged(updated);
    } catch (error) {
      setActionError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ResourceDrawer eyebrow="Station details" title={currentStation.name} onClose={onClose}>
      {mode === 'view' && (
        <>
          <div className="mt-6 flex-1 space-y-4 overflow-y-auto">
            <DetailValue label="Station code" value={currentStation.code} />
            <DetailValue label="Description" value={currentStation.description ?? 'No description'} />
            <DetailValue label="Display order" value={currentStation.displayOrder} />
            <DetailValue label="Status" value={currentStation.isActive ? 'Active' : 'Inactive'} />
          </div>
          <footer className="mt-6 flex gap-3 border-t border-white/10 pt-5">
            <button type="button" onClick={() => setMode('edit')} disabled={!currentStation.isActive} className="min-h-12 flex-1 rounded-xl bg-emerald-300 px-5 text-sm font-black text-[#052e25] transition hover:bg-emerald-200 disabled:opacity-45">Edit station</button>
            <button type="button" onClick={() => setMode('deactivate')} disabled={!currentStation.isActive} className="min-h-12 flex-1 rounded-xl border border-red-300/30 bg-red-400/10 px-5 text-sm font-bold text-red-100 transition hover:bg-red-400/20 disabled:opacity-45">Deactivate</button>
          </footer>
        </>
      )}

      {mode === 'edit' && (
        <form onSubmit={handleSave} className="mt-6 flex flex-1 flex-col">
          <div className="space-y-5">
            <ResourceField label="Station name" name="name" value={form.name} onChange={handleChange} />
            <ResourceField label="Description (optional)" name="description" value={form.description} onChange={handleChange} />
            <ResourceField label="Display order" name="displayOrder" type="number" min="0" step="1" value={form.displayOrder} onChange={handleChange} />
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
            title={`Deactivate ${currentStation.name}?`}
            message="The station can no longer receive new tickets. Active routing rules must be removed or changed first."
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
