import { useState } from 'react';

import { createStation } from '../../api/stations';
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
  displayOrder: '0',
};

export function AddStation({ embedded = false, onCreated }) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [requestError, setRequestError] = useState('');
  const [createdStation, setCreatedStation] = useState(null);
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
    setCreatedStation(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const validationErrors = validateStation(form);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setRequestError('');
    setCreatedStation(null);
    setIsSubmitting(true);

    try {
      const station = await createStation({
        ...form,
        displayOrder: Number(form.displayOrder),
      });

      setCreatedStation(station);
      setForm(emptyForm);
      onCreated?.(station);
    } catch (error) {
      setRequestError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ManagementFormFrame
      embedded={embedded}
      title="Add station"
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
                New preparation station
              </h2>

              <p className="mt-1 max-w-xl text-sm leading-6 text-[#a9c0b5]">
                Create a station first. Menu categories can be routed to it afterward.
              </p>
            </div>

            {requestError && (
              <MessageBox tone="error">
                {requestError}
              </MessageBox>
            )}

            {createdStation && (
              <MessageBox tone="success">
                {createdStation.name} station was created successfully.
              </MessageBox>
            )}

            <div className="mt-6 grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-2">
              <MenuManagementField
                label="Station code"
                name="code"
                value={form.code}
                onChange={handleChange}
                error={errors.code}
                placeholder="COFFEE"
                autoComplete="off"
                maxLength={50}
              />

              <MenuManagementField
                label="Station name"
                name="name"
                value={form.name}
                onChange={handleChange}
                error={errors.name}
                placeholder="Coffee"
                autoComplete="off"
                maxLength={100}
              />

              <MenuManagementField
                label="Display order"
                name="displayOrder"
                type="number"
                min="0"
                step="1"
                value={form.displayOrder}
                onChange={handleChange}
                error={errors.displayOrder}
              />

              <div className="md:col-span-2">
                <MenuManagementField
                  label="Description (optional)"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  error={errors.description}
                  placeholder="Coffee preparation station"
                  maxLength={2000}
                  multiline
                />
              </div>
            </div>

            <div className="mt-7 flex items-center justify-end border-t border-white/[0.07] pt-5">
              <FormSubmitButton
                isSubmitting={isSubmitting}
                idleLabel="Create station"
                submittingLabel="Creating station..."
              />
            </div>
          </form>
        </section>
      </div>
    </ManagementFormFrame>
  );
}

function validateStation(form) {
  const errors = {};

  if (!form.code.trim()) {
    errors.code = 'Station code is required.';
  } else if (form.code.trim().length > 50) {
    errors.code = 'Station code must not exceed 50 characters.';
  }

  if (!form.name.trim()) {
    errors.name = 'Station name is required.';
  } else if (form.name.trim().length > 100) {
    errors.name = 'Station name must not exceed 100 characters.';
  }

  if (form.description.trim().length > 2000) {
    errors.description = 'Description must not exceed 2000 characters.';
  }

  const displayOrder = Number(form.displayOrder);

  if (
    form.displayOrder === '' ||
    !Number.isInteger(displayOrder) ||
    displayOrder < 0
  ) {
    errors.displayOrder = 'Display order must be a whole number of zero or more.';
  }

  return errors;
}
