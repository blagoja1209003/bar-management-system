import { useEffect, useState } from 'react';

import {
  createMenuItem,
  loadMenuCategories,
  loadRoutingRules,
} from '../../api/catalog';
import { ManagementFormFrame } from './ManagementResourceControls';
import { MessageBox } from './AddEmployee';
import {
  FormSubmitButton,
  MenuManagementField,
  MenuManagementSelect,
} from './MenuManagementControls';

const emptyForm = {
  menuCategoryId: '',
  code: '',
  name: '',
  description: '',
};

export function AddMenuItem({ embedded = false, onCreated }) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [requestError, setRequestError] = useState('');
  const [createdMenuItem, setCreatedMenuItem] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [categories, setCategories] = useState([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [categoryLoadError, setCategoryLoadError] = useState('');
  const [categoryReloadVersion, setCategoryReloadVersion] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    async function loadRoutedCategories() {
      try {
        const [loadedCategories, routingRules] = await Promise.all([
          loadMenuCategories(),
          loadRoutingRules(),
        ]);

        const routedCategoryIds = new Set(
          routingRules
            .filter((rule) => rule.menuCategoryId)
            .map((rule) => rule.menuCategoryId),
        );

        const categoriesWithRouting = loadedCategories.map(
          (category) => ({
            ...category,
            hasRoutingRule: routedCategoryIds.has(category.id),
          }),
        );

        if (!isCancelled) {
          setCategories(categoriesWithRouting);
          setCategoryLoadError('');
        }
      } catch (error) {
        if (!isCancelled) {
          setCategories([]);
          setCategoryLoadError(error.message);
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingCategories(false);
        }
      }
    }

    loadRoutedCategories();

    return () => {
      isCancelled = true;
    };
  }, [categoryReloadVersion]);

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
    setCreatedMenuItem(null);
  }

  function handleRetryCategoryLoad() {
    setIsLoadingCategories(true);
    setCategoryLoadError('');
    setCategoryReloadVersion((version) => version + 1);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const validationErrors = validateMenuItem(form);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setRequestError('');
    setCreatedMenuItem(null);
    setIsSubmitting(true);

    try {
      const menuItem = await createMenuItem(form);

      setCreatedMenuItem(menuItem);
      setForm(emptyForm);
      onCreated?.(menuItem);
    } catch (error) {
      setRequestError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  const routableCategories = categories.filter(
    (category) => category.hasRoutingRule,
  );

  const cannotCreateMenuItem =
    isLoadingCategories ||
    Boolean(categoryLoadError) ||
    routableCategories.length === 0;

  return (
    <ManagementFormFrame
      embedded={embedded}
      title="Add menu item"
      eyebrow="MENU MANAGEMENT"
      subtypes={[]}
    >
      <div className="h-full min-h-0 overflow-y-auto pr-1">
        <section className="liquid-glass min-h-full overflow-hidden rounded-[20px] border border-white/[0.07]">
          <form
            className="p-6"
            onSubmit={handleSubmit}
            noValidate
          >
            <div>
              <h2 className="text-xl font-bold text-white">
                New menu item
              </h2>

              <p className="mt-1 max-w-2xl text-sm leading-6 text-[#a9c0b5]">
                Add a product to an existing category. Its preparation station is inherited from that category.
              </p>
            </div>

            {categoryLoadError && (
              <MessageBox tone="error" resetKey={categoryLoadError} actions={
                <button
                  type="button"
                  onClick={handleRetryCategoryLoad}
                  className="mt-3 inline-flex min-h-10 items-center justify-center rounded-lg border border-red-100/25 bg-red-100/10 px-4 text-xs font-black text-red-50 transition hover:bg-red-100/20"
                >
                  Retry loading categories
                </button>
              }>
                {categoryLoadError}
              </MessageBox>
            )}

            {!isLoadingCategories &&
              !categoryLoadError &&
              routableCategories.length === 0 && (
                <MessageBox tone="error">
                  Create and route a menu category before adding a menu item.
                </MessageBox>
              )}

            {requestError && (
              <MessageBox tone="error">
                {requestError}
              </MessageBox>
            )}

            {createdMenuItem && (
              <MessageBox tone="success">
                {createdMenuItem.name} was added successfully and will follow its category routing.
              </MessageBox>
            )}

            <div className="mt-6 grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-2">
              <div className="md:col-span-2">
                <MenuManagementSelect
                  label="Menu category"
                  name="menuCategoryId"
                  value={form.menuCategoryId}
                  onChange={handleChange}
                  error={errors.menuCategoryId}
                  disabled={cannotCreateMenuItem}
                >
                  <option value="">
                    {isLoadingCategories
                      ? 'Loading categories...'
                      : 'Choose a category'}
                  </option>

                  {categories.map((category) => (
                    <option
                      key={category.id}
                      value={category.id}
                      disabled={!category.hasRoutingRule}
                    >
                      {category.name} · {category.code}
                      {!category.hasRoutingRule
                        ? ' · routing not configured'
                        : ''}
                    </option>
                  ))}
                </MenuManagementSelect>
              </div>

              <MenuManagementField
                label="Item code"
                name="code"
                value={form.code}
                onChange={handleChange}
                error={errors.code}
                placeholder="CAPPUCCINO"
                autoComplete="off"
                maxLength={80}
              />

              <MenuManagementField
                label="Item name"
                name="name"
                value={form.name}
                onChange={handleChange}
                error={errors.name}
                placeholder="Cappuccino"
                autoComplete="off"
                maxLength={150}
              />

              <div className="md:col-span-2">
                <MenuManagementField
                  label="Description (optional)"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  error={errors.description}
                  placeholder="Espresso with steamed milk"
                  maxLength={2000}
                  multiline
                />
              </div>
            </div>

            <div className="mt-7 flex items-center justify-end border-t border-white/[0.07] pt-5">
              <FormSubmitButton
                isSubmitting={isSubmitting}
                idleLabel="Create menu item"
                submittingLabel="Creating item..."
                disabled={cannotCreateMenuItem}
              />
            </div>
          </form>
        </section>
      </div>
    </ManagementFormFrame>
  );
}

function validateMenuItem(form) {
  const errors = {};

  if (!form.menuCategoryId) {
    errors.menuCategoryId = 'Choose a menu category.';
  }

  if (!form.code.trim()) {
    errors.code = 'Menu item code is required.';
  } else if (form.code.trim().length > 80) {
    errors.code = 'Menu item code must not exceed 80 characters.';
  }

  if (!form.name.trim()) {
    errors.name = 'Menu item name is required.';
  } else if (form.name.trim().length > 150) {
    errors.name = 'Menu item name must not exceed 150 characters.';
  }

  if (form.description.trim().length > 2000) {
    errors.description = 'Description must not exceed 2000 characters.';
  }

  return errors;
}
