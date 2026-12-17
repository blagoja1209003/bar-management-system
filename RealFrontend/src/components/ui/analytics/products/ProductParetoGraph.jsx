import { ResponsiveBar } from '@nivo/bar';

import { AnalyticsChartCard } from '../AnalyticsChartCard';
import { analyticsChartTheme } from '../analyticsChartTheme';

function ParetoLineLayer({ bars, innerHeight, innerWidth }) {
  const points = bars.map((bar) => {
    const cumulativePercentage = bar.data.data.cumulativePercentage;

    return {
      id: bar.data.indexValue,
      x: bar.x + bar.width / 2,
      y: innerHeight - (cumulativePercentage / 100) * innerHeight,
      cumulativePercentage,
    };
  });
  const path = points
    .map((point, index) =>
      `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`,
    )
    .join(' ');
  const eightyPercentY = innerHeight * 0.2;

  return (
    <g aria-hidden="true">
      <line
        x1={0}
        x2={innerWidth}
        y1={eightyPercentY}
        y2={eightyPercentY}
        stroke="#facc15"
        strokeWidth={1.5}
        strokeDasharray="6 6"
        opacity={0.8}
      />

      <path
        d={path}
        fill="none"
        stroke="#c084fc"
        strokeWidth={3}
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {points.map((point) => (
        <circle
          key={point.id}
          cx={point.x}
          cy={point.y}
          r={5}
          fill="#c084fc"
          stroke="#071f19"
          strokeWidth={2}
        />
      ))}

      {[0, 20, 40, 60, 80, 100].map((percentage) => (
        <text
          key={percentage}
          x={innerWidth + 12}
          y={innerHeight - (percentage / 100) * innerHeight}
          dominantBaseline="middle"
          fill="#c7d8d0"
          fontSize={11}
        >
          {percentage}%
        </text>
      ))}
    </g>
  );
}

export function ProductParetoGraph({
  data = [],
  groupBy = 'item',
}) {
  const groupDescription =
    groupBy === 'category'
      ? 'menu categories'
      : 'the five leading products plus Other';

  return (
    <AnalyticsChartCard
      title="Completed-item Pareto analysis"
      description={`Bars rank ${groupDescription} by completed units. The purple line shows cumulative contribution and the dashed line marks 80%.`}
    >
      <ResponsiveBar
        data={data}
        keys={['completedUnits']}
        indexBy="label"
        margin={{
          top: 28,
          right: 82,
          bottom: 72,
          left: 72,
        }}
        theme={analyticsChartTheme}
        colors={({ data: item }) =>
          item.isOther ? '#64748b' : '#34d399'
        }
        padding={0.3}
        borderRadius={6}
        enableGridX={false}
        enableGridY
        label={(bar) => bar.value.toLocaleString()}
        labelSkipHeight={24}
        axisBottom={{
          tickPadding: 8,
          tickRotation: data.length > 4 ? -18 : 0,
          legend: groupBy === 'category' ? 'Menu category' : 'Product',
          legendPosition: 'middle',
          legendOffset: 56,
        }}
        axisLeft={{
          legend: 'Completed item units',
          legendPosition: 'middle',
          legendOffset: -58,
        }}
        layers={[
          'grid',
          'axes',
          'bars',
          ParetoLineLayer,
          'markers',
          'legends',
        ]}
        tooltip={({ data: item, value }) => (
          <div className="rounded-xl border border-emerald-100/15 bg-[#071f19] px-4 py-3 text-sm text-white shadow-2xl">
            <p className="font-bold">{item.label}</p>
            <p className="mt-1 text-[#b8cdc3]">
              {value.toLocaleString()} completed item units
            </p>
            <p className="mt-1 text-purple-200">
              {item.cumulativePercentage.toFixed(1)}% cumulative
            </p>
          </div>
        )}
        role="img"
        ariaLabel="Pareto chart of completed item units and cumulative percentage"
      />
    </AnalyticsChartCard>
  );
}
