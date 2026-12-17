import { useCallback, useEffect, useState } from 'react';
import {
  createSimulatedOrder,
  loadDevelopmentState,
  resetDevelopmentSimulation,
  subscribeToStationEvents,
} from '../api/ticketsApi.js';
import { Button } from '../components/Button.jsx';

const sampleOrder = {
  tableRef: 'Table 9',
  items: [
    {
      name: 'Cappuccino',
      qty: 2,
      modifiers: 'Oat milk, extra hot',
    },
  ],
};

export function PosSimulator() {
  const [tableRef, setTableRef] = useState('Table 9');
  const [itemName, setItemName] = useState('Cappuccino');
  const [quantity, setQuantity] = useState(1);
  const [modifiers, setModifiers] = useState('');
  const [developmentState, setDevelopmentState] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const refreshState = useCallback(async () => {
    try {
      const state = await loadDevelopmentState();
      setDevelopmentState(state);
    } catch (error) {
      setErrorMessage(error.message);
    }
  }, []);

  useEffect(() => {
    refreshState();

    const unsubscribe = subscribeToStationEvents({
      onQueueChanged: refreshState,
      onError: () => {},
    });

    return unsubscribe;
  }, [refreshState]);

  const sendOrder = useCallback(async (order) => {
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setMessage('');
    setErrorMessage('');

    try {
      const result = await createSimulatedOrder(order);
      setMessage(
        `Created ticket #${result.ticket.id} for ${result.ticket.tableRef}.`,
      );
      await refreshState();
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }, [isSubmitting, refreshState]);

  useEffect(() => {
    function handleKeyDown(event) {
      const elementName = document.activeElement?.tagName;
      const isTyping = elementName === 'INPUT' || elementName === 'TEXTAREA';

      if (event.key.toLowerCase() === 'n' && !isTyping && !isSubmitting) {
        sendOrder(sampleOrder);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSubmitting, sendOrder]);

  async function handleCustomSubmit(event) {
    event.preventDefault();

    await sendOrder({
      tableRef,
      items: [
        {
          name: itemName,
          qty: Number(quantity),
          modifiers,
        },
      ],
    });
  }

  async function handleReset() {
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setMessage('');
    setErrorMessage('');

    try {
      const state = await resetDevelopmentSimulation();
      setDevelopmentState(state);
      setMessage('Simulation restored to its original three-ticket queue.');
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="pos-page">
      <header className="pos-header">
        <div>
          <p className="eyebrow">DEVELOPMENT TOOL</p>
          <h1>Simulated POS</h1>
          <p>Send orders through a real HTTP request and watch SSE update the tablet.</p>
        </div>

        <Button
          variant="danger"
          onClick={handleReset}
          disabled={isSubmitting}
        >
          Reset simulation
        </Button>
      </header>

      <div className="pos-grid">
        <section className="panel">
          <h2>Quick test</h2>
          <p>
            Add a prepared Coffee order. You can also press <kbd>N</kbd> while
            you are not typing in a field.
          </p>
          <Button
            variant="worker"
            onClick={() => sendOrder(sampleOrder)}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Sending...' : 'Add sample coffee order'}
          </Button>
        </section>

        <section className="panel">
          <h2>Custom order</h2>
          <form className="order-form" onSubmit={handleCustomSubmit}>
            <label>
              Table
              <input
                value={tableRef}
                onChange={(event) => setTableRef(event.target.value)}
                required
              />
            </label>

            <label>
              Drink
              <input
                value={itemName}
                onChange={(event) => setItemName(event.target.value)}
                required
              />
            </label>

            <label>
              Quantity
              <input
                type="number"
                min="1"
                max="99"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                required
              />
            </label>

            <label>
              Modifiers
              <input
                value={modifiers}
                onChange={(event) => setModifiers(event.target.value)}
                placeholder="Oat milk, no sugar..."
              />
            </label>

            <Button variant="worker" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Sending...' : 'Send order'}
            </Button>
          </form>
        </section>

        <section className="panel state-panel">
          <h2>Backend state</h2>
          <dl className="state-list">
            <div>
              <dt>Waiting</dt>
              <dd>{developmentState?.queueLength ?? '—'}</dd>
            </div>
            <div>
              <dt>Active ticket</dt>
              <dd>{developmentState?.activeWork?.ticket.id ?? 'None'}</dd>
            </div>
            <div>
              <dt>Completed</dt>
              <dd>{developmentState?.completedTickets.length ?? '—'}</dd>
            </div>
          </dl>

          <p className="small-note">
            This state lives in server memory. Restarting the server resets it.
          </p>
        </section>
      </div>

      {message && <div className="success-card">{message}</div>}
      {errorMessage && <div className="error-card">{errorMessage}</div>}
    </main>
  );
}

