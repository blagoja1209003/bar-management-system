import { ResponsiveLine } from '@nivo/line';

import { AnalyticsChartCard } from '../AnalyticsChartCard';
import { analyticsChartTheme } from '../analyticsChartTheme';

export function PileUpGraph({ data = [] }) {
  return (
    <AnalyticsChartCard
      title="Average waiting-item queue throughout the day"
      description="The line shows the time-weighted average number of unaccepted item units waiting during each business hour."
    >
      <ResponsiveLine
        data={data}
        margin={{
          top: 28,
          right: 36,
          bottom: 58,
          left: 72,
        }}
        theme={analyticsChartTheme}
        colors={(series) => series.color}
        curve="linear"
        lineWidth={4}
        pointSize={9}
        pointColor={{ from: 'serieColor' }}
        pointBorderWidth={2}
        pointBorderColor={{
          from: 'serieColor',
          modifiers: [['darker', 1.2]],
        }}
        areaOpacity={0.12}
        enableArea
        enableGridX={false}
        useMesh
        axisBottom={{
          tickPadding: 8,
          legend: 'Business hour',
          legendPosition: 'middle',
          legendOffset: 44,
        }}
        axisLeft={{
          legend: 'Average waiting item units',
          legendPosition: 'middle',
          legendOffset: -56,
        }}
        tooltip={({ point }) => (
          <div className="rounded-xl border border-amber-100/20 bg-[#071f19] px-4 py-3 text-sm text-white shadow-2xl">
            <p className="font-bold">{point.data.xFormatted}</p>
            <p className="mt-1 text-[#b8cdc3]">
              {Number(point.data.yFormatted).toFixed(1)} average waiting item
              units
            </p>
          </div>
        )}
        role="img"
        ariaLabel="Average waiting item queue by business hour"
      />
    </AnalyticsChartCard>
  );
}
