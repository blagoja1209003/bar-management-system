import { ResponsiveHeatMap } from '@nivo/heatmap';

import { AnalyticsChartCard } from '../AnalyticsChartCard';
import { analyticsChartTheme } from '../analyticsChartTheme';

export function WorkloadHeatmapGraph({ data = [] }) {
  return (
    <AnalyticsChartCard
      title="Average incoming workload by weekday and hour"
      description="Each cell shows the average number of ordered item units entering the system during that business-day hour."
    >
      <ResponsiveHeatMap
        data={data}
        margin={{
          top: 50,
          right: 28,
          bottom: 28,
          left: 78,
        }}
        theme={analyticsChartTheme}
        colors={{
          type: 'sequential',
          scheme: 'greens',
        }}
        emptyColor="rgba(255,255,255,0.035)"
        borderWidth={3}
        borderColor="rgba(3,26,21,0.9)"
        borderRadius={6}
        xInnerPadding={0.06}
        yInnerPadding={0.08}
        axisTop={{
          tickSize: 0,
          tickPadding: 12,
          tickRotation: -18,
        }}
        axisBottom={null}
        axisLeft={{
          tickSize: 0,
          tickPadding: 10,
        }}
        valueFormat={(value) => value.toFixed(1)}
        labelTextColor={{
          from: 'color',
          modifiers: [['darker', 3]],
        }}
        tooltip={({ cell }) => (
          <div className="rounded-xl border border-emerald-100/15 bg-[#071f19] px-4 py-3 text-sm text-white shadow-2xl">
            <p className="font-bold">
              {cell.data.x}, {cell.serieId}
            </p>
            <p className="mt-1 text-[#b8cdc3]">
              {cell.value === null
                ? 'No business-day occurrence in this period'
                : `${cell.value.toFixed(1)} average incoming item units`}
            </p>
          </div>
        )}
        role="img"
        ariaLabel="Incoming item workload heatmap by weekday and business hour"
      />
    </AnalyticsChartCard>
  );
}
