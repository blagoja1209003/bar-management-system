import {
  useCallback,
  useEffect,
  useState,
} from 'react';

export function useAnalyticsQuery(loader, filters) {
  const [response, setResponse] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryNumber, setRetryNumber] = useState(0);

  const retry = useCallback(() => {
    setRetryNumber((currentNumber) => currentNumber + 1);
  }, []);

  useEffect(() => {
    let isCancelled = false;

    const loadTimer = window.setTimeout(async () => {
      setIsLoading(true);
      setError('');

      try {
        const result = await loader(filters);

        if (!isCancelled) {
          setResponse(result);
        }
      } catch (requestError) {
        if (!isCancelled) {
          setResponse(null);
          setError(requestError.message);
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }, 0);

    return () => {
      isCancelled = true;
      window.clearTimeout(loadTimer);
    };
  }, [filters, loader, retryNumber]);

  return {
    response,
    isLoading,
    error,
    retry,
  };
}
