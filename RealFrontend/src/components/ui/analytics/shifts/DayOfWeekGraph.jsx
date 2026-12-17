import { ResponsiveBar } from '@nivo/bar';

import { AnalyticsChartCard } from '../AnalyticsChartCard';
import { analyticsChartTheme } from '../analyticsChartTheme';

export function DayOfWeekGraph({
  data = [],
  weekday = 'Selected weekday',
}) {
  return (
    <AnalyticsChartCard
      title={`${weekday} completed-item workload`}
      description="Each bar shows the average completed item units for one business hour across occurrences of the selected weekday."
    >
      <ResponsiveBar
        data={data}
        keys={['averageCompletedUnits']}
        indexBy="hour"
        margin={{
          top: 24,
          right: 30,
          bottom: 58,
          left: 70,
        }}
        theme={analyticsChartTheme}
        colors={['#34d399']}
        padding={0.28}
        borderRadius={6}
        enableGridX={false}
        enableGridY
        label={(bar) => bar.value.toFixed(1)}
        labelSkipHeight={22}
        axisBottom={{
          tickPadding: 8,
          legend: 'Business hour',
          legendPosition: 'middle',
          legendOffset: 42,
        }}
        axisLeft={{
          legend: 'Average completed item units',
          legendPosition: 'middle',
          legendOffset: -54,
        }}
        tooltip={({ indexValue, value }) => (
          <div className="rounded-xl border border-emerald-100/15 bg-[#071f19] px-4 py-3 text-sm text-white shadow-2xl">
            <p className="font-bold">
              {weekday}, {indexValue}
            </p>
            <p className="mt-1 text-[#b8cdc3]">
              {value.toFixed(1)} average completed item units
            </p>
          </div>
        )}
        role="img"
        ariaLabel={`Average completed item units on ${weekday} by business hour`}
      />
    </AnalyticsChartCard>
  );
}
