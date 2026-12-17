import { useEffect, useMemo, useState } from 'react';

import {
  createRoutingRule,
  deactivateRoutingRule,
  loadMenuCategories,
  loadRoutingRules,
} from '../../api/catalog';
import { loadStations } from '../../api/stations';
import { AnalyticsPageFrame } from './AnalyticsPageFrame';
import { MessageBox } from './AddEmployee';
import {
  FormSubmitButton,
  MenuManagementSelect,
} from './MenuManagementControls';

const CATEGORY_ROUTING_PRIORITY = 10;

const emptyForm = {
  menuCategoryId: '',
  destinationStationId: '',
};

export function CategoryRouting() {
  return (
    <AnalyticsPageFrame
      title="Category routing"
      eyebrow="MENU MANAGEMENT"
      subtypes={[]}
    >
      <CategoryRoutingContent />
    </AnalyticsPageFrame>
  );
}

export function CategoryRoutingContent() {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [categories, setCategories] = useState([]);
  const [stations, setStations] = useState([]);
  const [routingRules, setRoutingRules] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [requestError, setRequestError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rulePendingRemovalId, setRulePendingRemovalId] = useState(null);
  const [ruleBeingRemovedId, setRuleBeingRemovedId] = useState(null);
  const [reloadVersion, setReloadVersion] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    async function loadRoutingSetup() {
      try {
        const [loadedCategories, loadedStations, loadedRules] =
          await Promise.all([
            loadMenuCategories(),
            loadStations(),
            loadRoutingRules(),
          ]);

        if (!isCancelled) {
          setCategories(loadedCategories);
          setStations(loadedStations);
          setRoutingRules(loadedRules);
          setLoadError('');
        }
      } catch (error) {
        if (!isCancelled) {
          setCategories([]);
          setStations([]);
          setRoutingRules([]);
          setLoadError(error.message);
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    loadRoutingSetup();

    return () => {
      isCancelled = true;
    };
  }, [reloadVersion]);

  const categoryRules = useMemo(
    () =>
      routingRules.filter(
        (rule) => rule.menuCategoryId && rule.isActive,
      ),
    [routingRules],
  );

  const routedCategoryIds = useMemo(
    () => new Set(categoryRules.map((rule) => rule.menuCategoryId)),
    [categoryRules],
  );

  const unroutedCategories = categories.filter(
    (category) => !routedCategoryIds.has(category.id),
  );

  const stationById = useMemo(
    () => new Map(stations.map((station) => [station.id, station])),
    [stations],
  );

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
    setErrors((currentErrors) => ({
      ...currentErrors,
      [name]: '',
    }));
    setRequestError('');
    setSuccessMessage('');
  }

  function handleReload() {
    setIsLoading(true);
    setLoadError('');
    setReloadVersion((version) => version + 1);
  }

  async function handleRemoveRoute(rule) {
    if (ruleBeingRemovedId || isSubmitting) {
      return;
    }

    setRuleBeingRemovedId(rule.id);
    setRequestError('');
    setSuccessMessage('');

    try {
      await deactivateRoutingRule(
        rule.id,
        'Category is being assigned to another station.',
      );

      const category = categories.find(
        (item) => item.id === rule.menuCategoryId,
      );

      setRoutingRules((currentRules) =>
        currentRules.filter((item) => item.id !== rule.id),
      );
      setForm({
        menuCategoryId: rule.menuCategoryId,
        destinationStationId: '',
      });
      setErrors({});
      setRulePendingRemovalId(null);
      setSuccessMessage(
        `${category?.name ?? 'Category'} is ready for a new station assignment.`,
      );
    } catch (error) {
      setRequestError(error.message);
    } finally {
      setRuleBeingRemovedId(null);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const validationErrors = validateRouting(form);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    if (routedCategoryIds.has(form.menuCategoryId)) {
      setRequestError(
        'This category already has an active station route. Reload the page to see its latest assignment.',
      );
      return;
    }

    setRequestError('');
    setSuccessMessage('');
    setIsSubmitting(true);

    try {
      const createdRule = await createRoutingRule({
        menuCategoryId: form.menuCategoryId,
        destinationStationId: form.destinationStationId,
        priority: CATEGORY_ROUTING_PRIORITY,
      });

      const category = categories.find(
        (item) => item.id === form.menuCategoryId,
      );
      const station = stationById.get(form.destinationStationId);

      setRoutingRules((currentRules) => [
        ...currentRules,
        createdRule,
      ]);
      setSuccessMessage(
        `${category?.name ?? 'Category'} now routes to ${station?.name ?? 'the selected station'}.`,
      );
      setForm(emptyForm);
    } catch (error) {
      setRequestError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  const cannotSubmit =
    isLoading ||
    Boolean(loadError) ||
    unroutedCategories.length === 0 ||
    stations.length === 0 ||
    Boolean(ruleBeingRemovedId);

  return (
    <div className="h-full min-h-0 overflow-y-auto pr-1">
        <section className="liquid-glass min-h-full overflow-hidden rounded-[20px] border border-white/[0.07] p-6">
          <div>
            <h2 className="text-xl font-bold text-white">
              Assign categories to stations
            </h2>

            <p className="mt-1 max-w-3xl text-sm leading-6 text-[#a9c0b5]">
              A category can exist before it is routed. Menu items can be added only after their category has a preparation station.
            </p>
          </div>

          {loadError && (
            <MessageBox tone="error" resetKey={loadError} actions={
              <button
                type="button"
                onClick={handleReload}
                className="mt-3 inline-flex min-h-10 items-center justify-center rounded-lg border border-red-100/25 bg-red-100/10 px-4 text-xs font-black text-red-50 transition hover:bg-red-100/20"
              >
                Retry loading routing setup
              </button>
            }>
              {loadError}
            </MessageBox>
          )}

          {requestError && (
            <MessageBox tone="error">
              {requestError}
            </MessageBox>
          )}

          {successMessage && (
            <MessageBox tone="success">
              {successMessage}
            </MessageBox>
          )}

          <form
            className="mt-6 rounded-2xl border border-white/[0.07] bg-black/10 p-5"
            onSubmit={handleSubmit}
            noValidate
          >
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <MenuManagementSelect
                label="Unrouted category"
                name="menuCategoryId"
                value={form.menuCategoryId}
                onChange={handleChange}
                error={errors.menuCategoryId}
                disabled={cannotSubmit}
              >
                <option value="">
                  {isLoading
                    ? 'Loading categories...'
                    : 'Choose a category'}
                </option>

                {unroutedCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name} · {category.code}
                  </option>
                ))}
              </MenuManagementSelect>

              <MenuManagementSelect
                label="Preparation station"
                name="destinationStationId"
                value={form.destinationStationId}
                onChange={handleChange}
                error={errors.destinationStationId}
                disabled={cannotSubmit}
              >
                <option value="">
                  {isLoading
                    ? 'Loading stations...'
                    : 'Choose a station'}
                </option>

                {stations.map((station) => (
                  <option key={station.id} value={station.id}>
                    {station.name} · {station.code}
                  </option>
                ))}
              </MenuManagementSelect>
            </div>

            {!isLoading && !loadError && unroutedCategories.length === 0 && (
              <p className="mt-4 text-sm font-semibold text-emerald-100">
                Every active category currently has a station route.
              </p>
            )}

            {!isLoading && !loadError && stations.length === 0 && (
              <p className="mt-4 text-sm font-semibold text-amber-100">
                Create an active station before assigning category routes.
              </p>
            )}

            <div className="mt-5 flex justify-end border-t border-white/[0.07] pt-5">
              <FormSubmitButton
                isSubmitting={isSubmitting}
                idleLabel="Assign station"
                submittingLabel="Assigning station..."
                disabled={cannotSubmit}
              />
            </div>
          </form>

          <div className="mt-6">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-base font-bold text-white">
                Current category routes
              </h3>

              <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#8da99c]">
                {categoryRules.length} assigned · {unroutedCategories.length} waiting
              </span>
            </div>

            <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {categoryRules.map((rule) => {
                const category = categories.find(
                  (item) => item.id === rule.menuCategoryId,
                );
                const station = stationById.get(
                  rule.destinationStationId,
                );

                return (
                  <article
                    key={rule.id}
                    className="rounded-xl border border-emerald-200/15 bg-emerald-300/[0.06] p-4"
                  >
                    <p className="font-bold text-white">
                      {category?.name ?? 'Unknown category'}
                    </p>
                    <p className="mt-1 text-sm text-[#a9c0b5]">
                      Routes to {station?.name ?? 'Unknown station'}
                    </p>

                    {rulePendingRemovalId === rule.id ? (
                      <div className="mt-4 rounded-lg border border-amber-200/20 bg-amber-300/[0.07] p-3">
                        <p className="text-xs font-semibold leading-5 text-amber-50">
                          Remove this route? The category will remain saved, but new items cannot use it until another station is assigned.
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleRemoveRoute(rule)}
                            disabled={Boolean(ruleBeingRemovedId)}
                            className="inline-flex min-h-9 items-center justify-center rounded-lg border border-amber-100/25 bg-amber-200/15 px-3 text-xs font-black text-amber-50 transition hover:bg-amber-200/25 disabled:cursor-wait disabled:opacity-55"
                          >
                            {ruleBeingRemovedId === rule.id
                              ? 'Removing route...'
                              : 'Remove and reassign'}
                          </button>

                          <button
                            type="button"
                            onClick={() => setRulePendingRemovalId(null)}
                            disabled={Boolean(ruleBeingRemovedId)}
                            className="inline-flex min-h-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] px-3 text-xs font-bold text-[#c7d8d0] transition hover:bg-white/[0.08] hover:text-white disabled:opacity-55"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setRulePendingRemovalId(rule.id);
                          setRequestError('');
                          setSuccessMessage('');
                        }}
                        disabled={Boolean(ruleBeingRemovedId) || isSubmitting}
                        className="mt-4 inline-flex min-h-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] px-3 text-xs font-bold text-[#c7d8d0] transition hover:border-amber-200/20 hover:bg-amber-300/[0.08] hover:text-white disabled:opacity-55"
                      >
                        Change station
                      </button>
                    )}
                  </article>
                );
              })}

              {unroutedCategories.map((category) => (
                <article
                  key={category.id}
                  className="rounded-xl border border-amber-200/15 bg-amber-300/[0.06] p-4"
                >
                  <p className="font-bold text-white">
                    {category.name}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-amber-100">
                    Station not assigned
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
    </div>
  );
}

function validateRouting(form) {
  const errors = {};

  if (!form.menuCategoryId) {
    errors.menuCategoryId = 'Choose a menu category.';
  }

  if (!form.destinationStationId) {
    errors.destinationStationId = 'Choose a preparation station.';
  }

  return errors;
}
