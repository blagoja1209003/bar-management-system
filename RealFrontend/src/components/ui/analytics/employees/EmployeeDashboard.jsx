import { AnalyticsChartCard } from '../AnalyticsChartCard';

function PerformanceList({ title, description, items }) {
  return (
    <section className="rounded-2xl border border-white/[0.07] bg-black/10 p-4">
      <h3 className="font-bold text-white">{title}</h3>
      <p className="mt-1 text-xs leading-5 text-[#9eb5aa]">
        {description}
      </p>

      <div className="mt-4 space-y-2">
        {items.length === 0 ? (
          <p className="text-sm text-[#b8cdc3]">
            Not enough completed tickets for comparison.
          </p>
        ) : (
          items.map((item) => {
            const difference = item.relativeDifferencePercentage;
            const direction = difference <= 0 ? 'faster' : 'slower';

            return (
              <div
                key={item.productId}
                className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.06] bg-white/[0.035] px-4 py-3"
              >
                <div>
                  <p className="font-semibold text-white">
                    {item.productName}
                  </p>
                  <p className="mt-0.5 text-xs text-[#9eb5aa]">
                    {item.employeeMedianMinutes.toFixed(1)} min employee
                    median · {item.barMedianMinutes.toFixed(1)} min bar
                    median · {item.relevantTicketCount} tickets
                  </p>
                </div>

                <span
                  className={[
                    'shrink-0 rounded-full px-3 py-1 text-xs font-bold',
                    difference <= 0
                      ? 'bg-emerald-300/15 text-emerald-200'
                      : 'bg-rose-300/15 text-rose-200',
                  ].join(' ')}
                >
                  {Math.abs(difference).toFixed(1)}% {direction}
                </span>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

export function EmployeeDashboard({
  employee,
  summary,
  bestItems = [],
  worstItems = [],
}) {
  return (
    <AnalyticsChartCard
      title={`${employee.name}'s performance dashboard`}
      description="A focused view of completed work and product-level preparation performance for the selected period."
    >
      <div className="grid h-full min-h-0 grid-rows-[auto_minmax(0,1fr)] gap-4">
        <div>
          <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-2xl border border-emerald-200/15 bg-emerald-300/[0.07] p-4">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#9eb5aa]">
              Finished tickets
            </p>
            <p className="mt-2 text-3xl font-black text-white">
              {summary.finishedTickets}
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-200/15 bg-emerald-300/[0.07] p-4">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#9eb5aa]">
              Median ticket time
            </p>
            <p className="mt-2 text-3xl font-black text-white">
              {summary.medianTicketMinutes.toFixed(1)} min
            </p>
          </div>
          </div>

          <p className="mt-3 text-xs leading-5 text-[#9eb5aa]">
            Product strengths and weaknesses below are based on{' '}
            <strong className="font-semibold text-[#c7d8d0]">
              {summary.comparedProducts} qualifying products
            </strong>{' '}
            with at least five relevant completed tickets.
          </p>
        </div>

        <div className="grid min-h-0 gap-4 overflow-y-auto lg:grid-cols-2">
          <PerformanceList
            title="Strongest products"
            description="Products where this employee's median time is furthest below the bar median."
            items={bestItems}
          />
          <PerformanceList
            title="Products needing attention"
            description="Products where this employee's median time is furthest above the bar median."
            items={worstItems}
          />
        </div>
      </div>
    </AnalyticsChartCard>
  );
}
