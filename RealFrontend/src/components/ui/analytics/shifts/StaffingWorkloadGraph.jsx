import { ResponsiveLine } from '@nivo/line';

import { AnalyticsChartCard } from '../AnalyticsChartCard';
import { analyticsChartTheme } from '../analyticsChartTheme';

function HourlyLineChart({
  data,
  title,
  yLegend,
  ariaLabel,
  decimalValues = false,
}) {
  return (
    <section className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)] rounded-2xl border border-white/[0.06] bg-black/10 p-3">
      <h3 className="text-sm font-bold text-white">{title}</h3>
      <div className="min-h-0">
        <ResponsiveLine
          data={data}
          margin={{
            top: 18,
            right: 28,
            bottom: 48,
            left: 62,
          }}
          theme={analyticsChartTheme}
          colors={(series) => series.color}
          curve="linear"
          lineWidth={3}
          pointSize={7}
          pointColor={{ from: 'serieColor' }}
          pointBorderWidth={2}
          pointBorderColor={{
            from: 'serieColor',
            modifiers: [['darker', 1.2]],
          }}
          enableGridX={false}
          useMesh
          axisBottom={{
            tickPadding: 7,
            legend: 'Business hour',
            legendPosition: 'middle',
            legendOffset: 38,
          }}
          axisLeft={{
            format: decimalValues ? '.1f' : undefined,
            legend: yLegend,
            legendPosition: 'middle',
            legendOffset: -48,
          }}
          tooltip={({ point }) => (
            <div className="rounded-xl border border-emerald-100/15 bg-[#071f19] px-4 py-3 text-sm text-white shadow-2xl">
              <p className="font-bold">{point.data.xFormatted}</p>
              <p className="mt-1 text-[#b8cdc3]">
                {Number(point.data.yFormatted).toFixed(decimalValues ? 1 : 0)}{' '}
                {yLegend.toLowerCase()}
              </p>
            </div>
          )}
          role="img"
          ariaLabel={ariaLabel}
        />
      </div>
    </section>
  );
}

export function StaffingWorkloadGraph({
  staffingData = [],
  workloadData = [],
}) {
  return (
    <AnalyticsChartCard
      title="On-shift employees and incoming workload"
      description="The aligned charts compare average active WorkSessions with average incoming item units for each business hour."
    >
      <div className="grid h-full min-h-0 grid-rows-[minmax(0,1fr)_minmax(0,1fr)] gap-2">
        <HourlyLineChart
          data={staffingData}
          title="Average on-shift employees"
          yLegend="Employees"
          ariaLabel="Average on-shift employees by business hour"
          decimalValues
        />
        <HourlyLineChart
          data={workloadData}
          title="Average incoming item workload"
          yLegend="Item units"
          ariaLabel="Average incoming item units by business hour"
        />
      </div>
    </AnalyticsChartCard>
  );
}
