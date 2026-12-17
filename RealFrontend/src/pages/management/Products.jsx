import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';

import { loadMenuItems } from '../../api/catalog';

import { AnalyticsPageFrame } from './AnalyticsPageFrame';
import { DismissibleNotice } from '../../components/ui/DismissibleNotice';
import {
  ProductRankingSection,
  ProductParetoSection,
  ProductTimeHeatmapSection,
  SalesTrendsSection,
  TicketTimeDeviationSection,
  VolumeSpeedMatrixSection,
} from './ProductAnalyticsSections';

const productSubtypes = [
  {
    id: 'product-ranking',
    label: 'Product ranking',
  },
  {
    id: 'sales-trends',
    label: 'Sales trends',
  },
  {
    id: 'product-time-heatmap',
    label: 'Product / time heatmap',
  },
  {
    id: 'ticket-time-deviation',
    label: 'Ticket-time deviation',
  },
  {
    id: 'volume-speed-matrix',
    label: 'Volume vs speed',
  },
  {
    id: 'pareto',
    label: 'Pareto',
  },
];

const productGraphComponents = {
  'product-ranking': ProductRankingSection,
  'sales-trends': SalesTrendsSection,
  'product-time-heatmap': ProductTimeHeatmapSection,
  'ticket-time-deviation': TicketTimeDeviationSection,
  'volume-speed-matrix': VolumeSpeedMatrixSection,
  pareto: ProductParetoSection,
};

function createDateFilters(datePreset) {
  return {
    datePreset,
    fromDate: '',
    toDate: '',
  };
}

function createInitialFilters(
  availableProducts,
) {
  const productIds =
    availableProducts.map(
      (product) => product.id,
    );

  return {
    'product-ranking': {
      ...createDateFilters('last-7-days'),
      categoryId: '',
      topN: '5',
    },

    'sales-trends': {
      ...createDateFilters('last-7-days'),
      productIds: productIds.slice(0, 2),
    },

    'product-time-heatmap': {
      ...createDateFilters('last-30-days'),
      productIds: productIds.slice(0, 3),
    },

    'ticket-time-deviation': {
      ...createDateFilters('last-30-days'),
      productId: productIds[0],
      thresholdMinutes: '1',
    },

    'volume-speed-matrix': {
      ...createDateFilters('last-30-days'),
    },

    pareto: {
      ...createDateFilters('last-30-days'),
      groupBy: 'item',
    },
  };
}
export function Products() {
  const { graphType } = useParams();

  const [filtersByGraph, setFiltersByGraph] =
    useState(null);

  const [catalogError, setCatalogError] =
    useState('');

  const [isLoadingCatalog, setIsLoadingCatalog] =
    useState(true);

  useEffect(() => {
    let isCancelled = false;

    async function loadProductCatalog() {
      setIsLoadingCatalog(true);
      setCatalogError('');

      try {
        const availableProducts =
          await loadMenuItems({
            activeOnly: true,
          });

        if (isCancelled) {
          return;
        }

        if (availableProducts.length === 0) {
          setCatalogError(
            'Create at least one active menu item before opening product analytics.',
          );
          return;
        }

        setFiltersByGraph(
          createInitialFilters(
            availableProducts,
          ),
        );
      } catch (error) {
        if (!isCancelled) {
          setCatalogError(error.message);
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingCatalog(false);
        }
      }
    }

    loadProductCatalog();

    return () => {
      isCancelled = true;
    };
  }, []);

  if (isLoadingCatalog) {
    return (
      <AnalyticsPageFrame
        basePath="/management/products"
        title="Product analytics"
        subtypes={productSubtypes}
      >
        <p>Loading product options...</p>
      </AnalyticsPageFrame>
    );
  }

  if (catalogError) {
    return (
      <AnalyticsPageFrame
        basePath="/management/products"
        title="Product analytics"
        subtypes={productSubtypes}
      >
        <div>
          <p className="mb-3">Product options are unavailable. Reload the page to try again.</p>
          <DismissibleNotice appearance="dark">{catalogError}</DismissibleNotice>
        </div>
      </AnalyticsPageFrame>
    );
  }

  const SelectedGraph =
    productGraphComponents[graphType];

  const selectedFilters =
    filtersByGraph?.[graphType];

  function handleApplyFilters(nextFilters) {
    setFiltersByGraph((currentFilters) => ({
      ...currentFilters,
      [graphType]: nextFilters,
    }));
  }

  return (
    <AnalyticsPageFrame
      basePath="/management/products"
      title="Product analytics"
      subtypes={productSubtypes}
    >
      {SelectedGraph && selectedFilters ? (
        <SelectedGraph
          filters={selectedFilters}
          onApplyFilters={handleApplyFilters}
        />
      ) : (
        <p role="alert">Graph not found.</p>
      )}
    </AnalyticsPageFrame>
  );
}
