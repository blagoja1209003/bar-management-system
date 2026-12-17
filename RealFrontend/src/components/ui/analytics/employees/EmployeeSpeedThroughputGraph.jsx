import { ResponsiveScatterPlot } from '@nivo/scatterplot';

import { AnalyticsChartCard } from '../AnalyticsChartCard';
import { analyticsChartTheme } from '../analyticsChartTheme';

export function EmployeeSpeedThroughputGraph({ data = [] }) {
  return (
    <AnalyticsChartCard
      title="Employee speed versus throughput"
      description="Further right means more finished tickets per worked hour. Lower means a faster median ticket time."
    >
      <ResponsiveScatterPlot
        data={data}
        margin={{ top: 30, right: 40, bottom: 70, left: 78 }}
        theme={analyticsChartTheme}
        colors={[
          '#34d399',
          '#60a5fa',
          '#a78bfa',
          '#f472b6',
          '#facc15',
          '#fb923c',
        ]}
        nodeSize={28}
        xScale={{ type: 'linear', min: 0, max: 'auto' }}
        yScale={{ type: 'linear', min: 0, max: 'auto' }}
        axisBottom={{
          legend: 'Finished tickets per worked hour',
          legendPosition: 'middle',
          legendOffset: 50,
        }}
        axisLeft={{
          legend: 'Median ticket time (minutes)',
          legendPosition: 'middle',
          legendOffset: -58,
        }}
        useMesh
        tooltip={({ node }) => (
          <div className="min-w-52 rounded-xl border border-emerald-100/15 bg-[#071f19] px-4 py-3 text-sm text-white shadow-2xl">
            <p className="font-bold">{node.data.employeeName}</p>
            <div className="mt-2 space-y-1 text-[#b8cdc3]">
              <p>{node.data.finishedTicketsPerHour.toFixed(2)} tickets per hour</p>
              <p>{node.data.medianTicketMinutes.toFixed(1)} min median</p>
              <p>{node.data.finishedTickets} finished tickets in the period</p>
            </div>
          </div>
        )}
        role="img"
        ariaLabel="Employee speed versus finished ticket throughput"
      />
    </AnalyticsChartCard>
  );
}
