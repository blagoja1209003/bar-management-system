import { ResponsiveLine } from '@nivo/line';

import { AnalyticsChartCard } from '../AnalyticsChartCard';
import { analyticsChartTheme } from '../analyticsChartTheme';

export function SalesTrendsGraph({ data = [] }) {
  const xTickValues =
    data[0]?.data.length > 14
      ? data[0].data
          .filter((point, index) => index % 5 === 0)
          .map((point) => point.x)
      : undefined;

  return (
    <AnalyticsChartCard
      title="Completed-unit trends"
      description="Compare how the selected products perform over time. Each line represents one product."
    >
      <ResponsiveLine
        data={data}
        margin={{
          top: 24,
          right: 140,
          bottom: 62,
          left: 66,
        }}
        theme={analyticsChartTheme}
        colors={(series) => series.color}
        curve="linear"
        lineWidth={3}
        pointSize={7}
        pointColor={{ from: 'serieColor' }}
        pointBorderWidth={2}
        pointBorderColor={{ from: 'serieColor', modifiers: [['darker', 1.2]] }}
        enableGridX={false}
        useMesh
        enableSlices="x"
        axisBottom={{
          tickValues: xTickValues,
          tickRotation: data[0]?.data.length > 14 ? -35 : 0,
          tickPadding: 8,
          legend: 'Time',
          legendPosition: 'middle',
          legendOffset: 48,
        }}
        axisLeft={{
          legend: 'Completed units',
          legendPosition: 'middle',
          legendOffset: -50,
        }}
        legends={[
          {
            anchor: 'right',
            direction: 'column',
            translateX: 128,
            itemWidth: 112,
            itemHeight: 24,
            symbolSize: 10,
            symbolShape: 'circle',
          },
        ]}
        sliceTooltip={({ slice }) => (
          <div className="min-w-44 rounded-xl border border-emerald-100/15 bg-[#071f19] px-4 py-3 text-sm text-white shadow-2xl">
            <p className="font-bold">
              {slice.points[0]?.data.xFormatted}
            </p>
            <div className="mt-2 space-y-1.5">
              {slice.points.map((point) => (
                <div
                  key={point.id}
                  className="flex items-center justify-between gap-5"
                >
                  <span>{point.seriesId}</span>
                  <strong>{point.data.yFormatted}</strong>
                </div>
              ))}
            </div>
          </div>
        )}
        role="img"
        ariaLabel="Completed unit trends for selected products"
      />
    </AnalyticsChartCard>
  );
}
