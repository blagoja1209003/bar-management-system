import { ResponsiveScatterPlot } from '@nivo/scatterplot';

import { AnalyticsChartCard } from '../AnalyticsChartCard';
import { analyticsChartTheme } from '../analyticsChartTheme';

export function VolumeSpeedMatrixGraph({ data = [] }) {
  return (
    <AnalyticsChartCard
      title="Product volume versus preparation speed"
      description="Further right means more completed units. Higher means faster preparation. Larger circles indicate a higher gross-margin percentage."
    >
      <ResponsiveScatterPlot
        data={data}
        margin={{
          top: 28,
          right: 132,
          bottom: 68,
          left: 78,
        }}
        theme={analyticsChartTheme}
        colors={['#34d399', '#a78bfa']}
        nodeSize={{
          key: 'data.grossMarginPercentage',
          values: [50, 85],
          sizes: [14, 40],
        }}
        xScale={{
          type: 'linear',
          min: 0,
          max: 'auto',
        }}
        yScale={{
          type: 'linear',
          min: 0,
          max: 'auto',
        }}
        axisBottom={{
          legend: 'Completed units',
          legendPosition: 'middle',
          legendOffset: 48,
        }}
        axisLeft={{
          legend: 'Units per minute',
          legendPosition: 'middle',
          legendOffset: -58,
        }}
        blendMode="normal"
        useMesh
        legends={[
          {
            anchor: 'right',
            direction: 'column',
            translateX: 118,
            itemWidth: 100,
            itemHeight: 24,
            symbolSize: 11,
            symbolShape: 'circle',
          },
        ]}
        tooltip={({ node }) => (
          <div className="min-w-52 rounded-xl border border-emerald-100/15 bg-[#071f19] px-4 py-3 text-sm text-white shadow-2xl">
            <p className="font-bold">{node.data.productName}</p>
            <div className="mt-2 space-y-1 text-[#b8cdc3]">
              <p>{node.data.completedUnits} completed units</p>
              <p>{node.data.unitsPerMinute} units per minute</p>
              <p>{node.data.grossMarginPercentage}% gross margin</p>
            </div>
          </div>
        )}
        role="img"
        ariaLabel="Product volume, speed, category, and gross margin matrix"
      />
    </AnalyticsChartCard>
  );
}
