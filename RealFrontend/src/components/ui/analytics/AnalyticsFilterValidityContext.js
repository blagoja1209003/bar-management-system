import { createContext, useContext, useEffect } from 'react';

export const AnalyticsFilterValidityContext = createContext(null);

export function useAnalyticsFilterValidity(filterId, isValid) {
  const reportFilterValidity = useContext(
    AnalyticsFilterValidityContext,
  );

  useEffect(() => {
    reportFilterValidity?.(filterId, isValid);

    return () => {
      reportFilterValidity?.(filterId, true);
    };
  }, [filterId, isValid, reportFilterValidity]);
}
