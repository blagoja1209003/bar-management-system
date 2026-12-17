import { ResponsiveHeatMap } from '@nivo/heatmap';

import { AnalyticsChartCard } from '../AnalyticsChartCard';
import { analyticsChartTheme } from '../analyticsChartTheme';

export function ProductTimeHeatmapGraph({ data = [] }) {
  return (
    <AnalyticsChartCard
      title="Average demand by weekday"
      description="Each cell shows the average completed units for that product on one occurrence of the weekday."
    >
      <ResponsiveHeatMap
        data={data}
        margin={{
          top: 58,
          right: 28,
          bottom: 28,
          left: 118,
        }}
        theme={analyticsChartTheme}
        colors={{
          type: 'sequential',
          scheme: 'greens',
        }}
        emptyColor="rgba(255,255,255,0.035)"
        borderWidth={3}
        borderColor="rgba(3,26,21,0.9)"
        borderRadius={7}
        xInnerPadding={0.08}
        yInnerPadding={0.08}
        axisTop={{
          tickSize: 0,
          tickPadding: 12,
          tickRotation: -22,
        }}
        axisBottom={null}
        axisLeft={{
          tickSize: 0,
          tickPadding: 12,
        }}
        valueFormat={(value) => value.toFixed(1)}
        labelTextColor={{
          from: 'color',
          modifiers: [['darker', 3]],
        }}
        tooltip={({ cell }) => (
          <div className="rounded-xl border border-emerald-100/15 bg-[#071f19] px-4 py-3 text-sm text-white shadow-2xl">
            <p className="font-bold">
              {cell.serieId} - {cell.data.x}
            </p>
            <p className="mt-1 text-[#b8cdc3]">
              {cell.value === null
                ? 'No weekday occurrence in this period'
                : `${cell.value.toFixed(1)} average completed units`}
            </p>
          </div>
        )}
        role="img"
        ariaLabel="Product demand heatmap by weekday"
      />
    </AnalyticsChartCard>
  );
}

