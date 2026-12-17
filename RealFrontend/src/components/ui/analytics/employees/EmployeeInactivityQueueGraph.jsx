import { ResponsiveScatterPlot } from '@nivo/scatterplot';

import { AnalyticsChartCard } from '../AnalyticsChartCard';
import { analyticsChartTheme } from '../analyticsChartTheme';

export function EmployeeInactivityQueueGraph({ data = [] }) {
  return (
    <AnalyticsChartCard
      title="Inactive station time versus queue pressure"
      description="Each point represents an employee while covering a station. Higher means more queue-active time was spent without an active ticket."
    >
      <ResponsiveScatterPlot
        data={data}
        margin={{ top: 30, right: 40, bottom: 70, left: 82 }}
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
          legend: 'Time-weighted average queue length',
          legendPosition: 'middle',
          legendOffset: 50,
        }}
        axisLeft={{
          legend: 'Inactive queue-active time (%)',
          legendPosition: 'middle',
          legendOffset: -62,
        }}
        useMesh
        tooltip={({ node }) => (
          <div className="min-w-52 rounded-xl border border-emerald-100/15 bg-[#071f19] px-4 py-3 text-sm text-white shadow-2xl">
            <p className="font-bold">
              {node.data.employeeName} · {node.data.stationName}
            </p>
            <div className="mt-2 space-y-1 text-[#b8cdc3]">
              <p>{node.data.averageQueueLength.toFixed(1)} average waiting tickets</p>
              <p>{node.data.inactiveQueueTimePercentage.toFixed(1)}% inactive</p>
              <p>Based on {node.data.queueActiveMinutes} queue-active minutes</p>
            </div>
          </div>
        )}
        role="img"
        ariaLabel="Employee inactive station time versus average queue length"
      />
    </AnalyticsChartCard>
  );
}
