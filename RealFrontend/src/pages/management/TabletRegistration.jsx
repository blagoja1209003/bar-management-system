import { useState } from 'react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';

import { useNavigate } from 'react-router-dom';

import { DismissibleNotice } from '../../components/ui/DismissibleNotice';
import {
  activateTablet,
  createTablet,
} from '../../api/tablets';

export function TabletRegistration({ embedded = false, onRegistered }) {
  const [deviceCode, setDeviceCode] = useState('');

  const [displayName, setDisplayName] = useState('');

  const [errors, setErrors] = useState({});

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [registrationError, setRegistrationError] = useState('');

  const [pendingActivation, setPendingActivation] = useState(null);

  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const validationErrors = {};

    if (!deviceCode.trim()) {
      validationErrors.deviceCode =
        'Device code is required.';
    }

    if (!displayName.trim()) {
      validationErrors.displayName =
        'Display name is required.';
    }

    setErrors(validationErrors);

    if (
      Object.keys(validationErrors).length > 0
    ) {
      return;
    }

    setIsSubmitting(true);
    setRegistrationError('');

    try {
      let activationDetails =
        pendingActivation;

      if (!activationDetails) {
        const creationResult =
          await createTablet({
            deviceCode: deviceCode.trim(),
            displayName: displayName.trim(),
          });

        activationDetails = {
          deviceCode:
            creationResult.tablet.deviceCode,

          registrationKey:
            creationResult.registrationKey,
        };

        setPendingActivation(
          activationDetails,
        );
      }

      const activationResult = await activateTablet(
        activationDetails,
      );

      setPendingActivation(null);
      onRegistered?.(activationResult.tablet);

      if (!embedded) {
        navigate('/management', {
          replace: true,
        });
      }
    } catch (error) {
      setRegistrationError(
        error.message,
      );
    } finally {
      setIsSubmitting(false);
    }
  }
  return (
    <TabletRegistrationShell embedded={embedded}>
      <section className="w-full max-w-2xl rounded-3xl border border-[#dce3df] bg-white p-10 shadow-xl">
        <p className="text-sm font-extrabold tracking-[0.14em] text-[#086c42]">
          MANAGER TABLET SETUP
        </p>

        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-[#064e3b]">
          Register this tablet
        </h1>

        <p className="mt-4 text-lg leading-relaxed text-[#65716b]">
          Give this tablet a unique device code and
          an understandable display name. This setup
          only needs to be completed once.
        </p>

        <form
          className="mt-8 flex flex-col gap-5"
          onSubmit={handleSubmit}
        >
          <Input
            id="device-code"
            label="Device code"
            value={deviceCode}
            error={errors.deviceCode}
            placeholder="coffee-tablet-01"
            onChange={(event) =>
              setDeviceCode(event.target.value)
            }
            disabled={
              isSubmitting ||
              Boolean(pendingActivation)
            }
          />

          <Input
            id="display-name"
            label="Display name"
            value={displayName}
            error={errors.displayName}
            placeholder="Coffee Tablet 1"
            onChange={(event) =>
              setDisplayName(event.target.value)
            }
            disabled={
              isSubmitting ||
              Boolean(pendingActivation)
            }
          />

          {registrationError && (
            <DismissibleNotice>
              {registrationError}
            </DismissibleNotice>
          )}

          <Button
            type="submit"
            variant="worker"
            className="mt-3 min-h-14 w-full text-lg"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? pendingActivation
                ? 'Activating tablet...'
                : 'Registering tablet...'
              : pendingActivation
                ? 'Retry activation'
                : 'Register tablet'}
          </Button>
        </form>
      </section>
    </TabletRegistrationShell>
  );
}

function TabletRegistrationShell({ embedded, children }) {
  if (embedded) {
    return (
      <div className="flex min-h-full w-full items-start justify-center p-2">
        {children}
      </div>
    );
  }

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-[#f7f8f6] p-6">
      {children}
    </main>
  );
}
