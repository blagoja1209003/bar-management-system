import { ResponsiveBoxPlot } from '@nivo/boxplot';

import { AnalyticsChartCard } from '../AnalyticsChartCard';
import { analyticsChartTheme } from '../analyticsChartTheme';

export function EmployeeTicketTimeDistributionGraph({ data = [] }) {
  return (
    <AnalyticsChartCard
      title="Ticket completion-time distribution"
      description="The middle line is the median. The box shows the normal middle range, while the whiskers reveal wider variation."
    >
      <ResponsiveBoxPlot
        data={data}
        groupBy="employeeName"
        value="preparationMinutes"
        margin={{ top: 32, right: 32, bottom: 70, left: 72 }}
        theme={analyticsChartTheme}
        colors={{ scheme: 'set2' }}
        colorBy="group"
        padding={0.3}
        innerPadding={4}
        borderRadius={6}
        borderWidth={2}
        medianWidth={4}
        whiskerWidth={2}
        enableGridX={false}
        enableGridY
        valueFormat={(value) => `${Number(value).toFixed(1)} min`}
        axisBottom={{
          tickSize: 0,
          tickPadding: 12,
          legend: 'Employee',
          legendPosition: 'middle',
          legendOffset: 48,
        }}
        axisLeft={{
          legend: 'Ticket preparation time (minutes)',
          legendPosition: 'middle',
          legendOffset: -54,
        }}
        tooltip={({ label, formatted }) => (
          <div className="min-w-48 rounded-xl border border-emerald-100/15 bg-[#071f19] px-4 py-3 text-sm text-white shadow-2xl">
            <p className="font-bold">{label}</p>
            <div className="mt-2 space-y-1 text-[#b8cdc3]">
              <p>Median: {formatted.quantiles[2]}</p>
              <p>Middle 50%: {formatted.quantiles[1]}–{formatted.quantiles[3]}</p>
              <p>Sample: {formatted.n} tickets</p>
            </div>
          </div>
        )}
        role="img"
        ariaLabel="Ticket preparation time distribution by employee"
      />
    </AnalyticsChartCard>
  );
}
