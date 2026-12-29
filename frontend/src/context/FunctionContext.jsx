import { createContext, useContext, useState, useCallback } from 'react';
import { functionService } from '../services/functionService.js';

const FunctionContext = createContext(null);

export function FunctionProvider({ children }) {
  const [functions, setFunctions] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchFunctions = useCallback(async (params = {}) => {
    setLoading(true);
    try {
      const items = await functionService.list(params);
      setFunctions(items);
      return items;
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <FunctionContext.Provider value={{ functions, setFunctions, loading, fetchFunctions }}>
      {children}
    </FunctionContext.Provider>
  );
}

export function useFunctions() {
  const ctx = useContext(FunctionContext);
  if (!ctx) throw new Error('useFunctions must be used inside FunctionProvider');
  return ctx;
}
