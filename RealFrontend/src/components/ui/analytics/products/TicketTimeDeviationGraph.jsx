import { ResponsiveBar } from '@nivo/bar';

import { AnalyticsChartCard } from '../AnalyticsChartCard';
import { analyticsChartTheme } from '../analyticsChartTheme';

export function TicketTimeDeviationGraph({
  data = [],
  overallAverageMinutes = 0,
  thresholdMinutes = 0,
  productName = '',
}) {
  return (
    <AnalyticsChartCard
      title={`${productName} preparation time by employee`}
      description={`The line is the overall average. A bar turns red when it is at least ${thresholdMinutes} minute${Number(thresholdMinutes) === 1 ? '' : 's'} above that average.`}
    >
      <ResponsiveBar
        data={data}
        keys={['averageMinutes']}
        indexBy="employee"
        margin={{
          top: 34,
          right: 44,
          bottom: 68,
          left: 70,
        }}
        theme={analyticsChartTheme}
        colors={(bar) =>
          bar.data.isAboveThreshold ? '#fb7185' : '#34d399'
        }
        padding={0.38}
        borderRadius={6}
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
          legend: 'Average minutes',
          legendPosition: 'middle',
          legendOffset: -54,
        }}
        markers={[
          {
            axis: 'y',
            value: overallAverageMinutes,
            lineStyle: {
              stroke: '#facc15',
              strokeWidth: 3,
              strokeDasharray: '7 6',
            },
            legend: `Overall average: ${overallAverageMinutes.toFixed(1)} min`,
            legendPosition: 'top-left',
            textStyle: {
              fill: '#fde68a',
              fontSize: 12,
              fontWeight: 700,
            },
          },
        ]}
        tooltip={({ data, value }) => (
          <div className="rounded-xl border border-emerald-100/15 bg-[#071f19] px-4 py-3 text-sm text-white shadow-2xl">
            <p className="font-bold">{data.employee}</p>
            <p className="mt-1 text-[#b8cdc3]">
              {Number(value).toFixed(1)} average minutes
            </p>
            <p className="text-[#b8cdc3]">
              Based on {data.relevantTicketCount} tickets
            </p>
          </div>
        )}
        role="img"
        ariaLabel="Average preparation time by employee"
      />
    </AnalyticsChartCard>
  );
}

