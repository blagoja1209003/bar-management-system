import { ResponsiveLine } from '@nivo/line';

import { AnalyticsChartCard } from '../AnalyticsChartCard';
import { analyticsChartTheme } from '../analyticsChartTheme';

export function EmployeeCompletionTimeTrendGraph({ data = [], productName = '' }) {
  const xTickValues =
    data[0]?.data.length > 14
      ? data[0].data
          .filter((point, index) => index % 5 === 0)
          .map((point) => point.x)
      : undefined;

  return (
    <AnalyticsChartCard
      title={`${productName} completion-time trend`}
      description="Each line shows one employee's daily median preparation time. A gap means there was no qualifying ticket for that employee and product."
    >
      <ResponsiveLine
        data={data}
        margin={{ top: 26, right: 138, bottom: 66, left: 72 }}
        theme={analyticsChartTheme}
        colors={(series) => series.color}
        curve="linear"
        lineWidth={3}
        pointSize={7}
        pointColor={{ from: 'serieColor' }}
        pointBorderWidth={2}
        pointBorderColor={{ from: 'serieColor', modifiers: [['darker', 1.2]] }}
        enableGridX={false}
        connectNulls={false}
        useMesh
        enableSlices="x"
        axisBottom={{
          tickValues: xTickValues,
          tickRotation: data[0]?.data.length > 14 ? -35 : 0,
          tickPadding: 8,
          legend: 'Date',
          legendPosition: 'middle',
          legendOffset: 50,
        }}
        axisLeft={{
          legend: 'Median preparation time (minutes)',
          legendPosition: 'middle',
          legendOffset: -56,
        }}
        legends={[{
          anchor: 'right',
          direction: 'column',
          translateX: 126,
          itemWidth: 110,
          itemHeight: 24,
          symbolSize: 10,
          symbolShape: 'circle',
        }]}
        sliceTooltip={({ slice }) => (
          <div className="min-w-48 rounded-xl border border-emerald-100/15 bg-[#071f19] px-4 py-3 text-sm text-white shadow-2xl">
            <p className="font-bold">{slice.points[0]?.data.xFormatted}</p>
            <div className="mt-2 space-y-1.5">
              {slice.points.map((point) => (
                <div key={point.id} className="flex items-center justify-between gap-5">
                  <span>{point.seriesId}</span>
                  <strong>{Number(point.data.yFormatted).toFixed(1)} min</strong>
                </div>
              ))}
            </div>
          </div>
        )}
        role="img"
        ariaLabel="Employee median completion-time trend for the selected product"
      />
    </AnalyticsChartCard>
  );
}
