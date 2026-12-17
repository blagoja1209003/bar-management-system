import { useState } from 'react';
import { Link } from 'react-router-dom';

import { createMenuCategory } from '../../api/catalog';
import { ManagementFormFrame } from './ManagementResourceControls';
import { MessageBox } from './AddEmployee';
import {
  FormSubmitButton,
  MenuManagementField,
} from './MenuManagementControls';

const emptyForm = {
  code: '',
  name: '',
  description: '',
};

export function AddMenuCategory({ embedded = false, onCreated }) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [requestError, setRequestError] = useState('');
  const [createdMenuCategory, setCreatedMenuCategory] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    setCreatedMenuCategory(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const validationErrors = validateMenuCategory(form);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setRequestError('');
    setCreatedMenuCategory(null);
    setIsSubmitting(true);

    try {
      const category = await createMenuCategory(form);

      setCreatedMenuCategory(category);
      setForm(emptyForm);
      onCreated?.(category);
    } catch (error) {
      setRequestError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ManagementFormFrame
      embedded={embedded}
      title="Add menu category"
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
                New menu category
              </h2>

              <p className="mt-1 max-w-2xl text-sm leading-6 text-[#a9c0b5]">
                Create a reusable group for related menu items. Station routing is configured separately after the category exists.
              </p>
            </div>

            {requestError && (
              <MessageBox tone="error">
                {requestError}
              </MessageBox>
            )}

            {createdMenuCategory && (
              <MessageBox tone="success">
                <span>
                  {createdMenuCategory.name} was created successfully.
                </span>

                <Link
                  to="/management/category-routing"
                  className="mt-3 inline-flex min-h-10 items-center justify-center rounded-lg border border-emerald-100/25 bg-emerald-100/10 px-4 text-xs font-black text-emerald-50 transition hover:bg-emerald-100/20"
                >
                  Assign it to a station
                </Link>
              </MessageBox>
            )}

            <div className="mt-6 grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-2">
              <MenuManagementField
                label="Category code"
                name="code"
                value={form.code}
                onChange={handleChange}
                error={errors.code}
                placeholder="COFFEE"
                autoComplete="off"
                maxLength={50}
              />

              <MenuManagementField
                label="Category name"
                name="name"
                value={form.name}
                onChange={handleChange}
                error={errors.name}
                placeholder="Coffee"
                autoComplete="off"
                maxLength={100}
              />

              <div className="md:col-span-2">
                <MenuManagementField
                  label="Description (optional)"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  error={errors.description}
                  placeholder="Coffee-based products"
                  maxLength={2000}
                  multiline
                />
              </div>
            </div>

            <div className="mt-7 flex items-center justify-end border-t border-white/[0.07] pt-5">
              <FormSubmitButton
                isSubmitting={isSubmitting}
                idleLabel="Create menu category"
                submittingLabel="Creating category..."
              />
            </div>
          </form>
        </section>
      </div>
    </ManagementFormFrame>
  );
}

function validateMenuCategory(form) {
  const errors = {};

  if (!form.code.trim()) {
    errors.code = 'Menu category code is required.';
  } else if (form.code.trim().length > 50) {
    errors.code = 'Category code must not exceed 50 characters.';
  }

  if (!form.name.trim()) {
    errors.name = 'Category name is required.';
  } else if (form.name.trim().length > 100) {
    errors.name = 'Category name must not exceed 100 characters.';
  }

  if (form.description.trim().length > 2000) {
    errors.description = 'Description must not exceed 2000 characters.';
  }

  return errors;
}
