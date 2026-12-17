import { AnalyticsPageFrame } from './AnalyticsPageFrame';

import { useParams } from 'react-router-dom';

const bottleneckSubtypes = [
  {
    id: 'live-status',
    label: 'Live status',
  },
  {
    id: 'stage-time',
    label: 'Stage time',
  },
  {
    id: 'station-comparison',
    label: 'Station comparison',
  },
  {
    id: 'pressure-heatmap',
    label: 'Pressure heatmap',
  },
  {
    id: 'arrival-completion',
    label: 'Arrival & completion',
  },
  {
    id: 'service-timeline',
    label: 'Service timeline',
  },
  {
    id: 'exceptions',
    label: 'Exceptions',
  },
  {
    id: 'process-stability',
    label: 'Process stability',
  },
];

export function Bottlenecks() {
  const {graphType}=useParams()
  return (
    <AnalyticsPageFrame
      basePath="/management/bottlenecks"
      title="Bottleneck analytics"
      subtypes={bottleneckSubtypes}
      >
      Selected graph: {graphType}
    </AnalyticsPageFrame>
  );
}
