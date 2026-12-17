import { ResponsiveBar } from '@nivo/bar';

import { AnalyticsChartCard } from '../AnalyticsChartCard';
import { analyticsChartTheme } from '../analyticsChartTheme';

const COMPACT_PRODUCT_LIMIT = 10;
const PRODUCT_ROW_HEIGHT = 52;
const CHART_VERTICAL_SPACE = 90;

export function ProductRankingGraph({
  data = [],
}) {
  const nivoData = [...data].reverse();

  const shouldAllowScrolling =
    nivoData.length > COMPACT_PRODUCT_LIMIT;

  const expandedChartHeight =
    nivoData.length * PRODUCT_ROW_HEIGHT +
    CHART_VERTICAL_SPACE;

  return (
    <AnalyticsChartCard
      title="Completed units by product"
      description="Products are ordered from the highest to the lowest completed quantity for the selected period."
    >
      <div
        className={[
          'h-full min-h-0',
          shouldAllowScrolling
            ? 'overflow-y-auto pr-2'
            : 'overflow-hidden',
        ].join(' ')}
      >
        <div
          className="min-h-[20rem]"
          style={{
            height: shouldAllowScrolling
              ? `${expandedChartHeight}px`
              : '100%',
          }}
        >
          <ResponsiveBar
            data={nivoData}
            keys={['completedUnits']}
            indexBy="product"
            layout="horizontal"
            margin={{
              top: 16,
              right: 36,
              bottom: 58,
              left: 118,
            }}
            theme={analyticsChartTheme}
            colors={['#34d399']}
            padding={0.32}
            borderRadius={6}
            enableGridX
            enableGridY={false}
            labelSkipWidth={42}
            axisBottom={{
              legend: 'Completed units',
              legendPosition: 'middle',
              legendOffset: 42,
            }}
            axisLeft={{
              tickSize: 0,
              tickPadding: 12,
            }}
            tooltip={({ data: product, value }) => (
              <div className="rounded-xl border border-emerald-100/15 bg-[#071f19] px-4 py-3 text-sm text-white shadow-2xl">
                <p className="font-bold">
                  {product.product}
                </p>

                <p className="mt-1 text-[#b8cdc3]">
                  {value} completed units
                </p>
              </div>
            )}
            role="img"
            ariaLabel="Product ranking by completed units"
          />
        </div>
      </div>
    </AnalyticsChartCard>
  );
}