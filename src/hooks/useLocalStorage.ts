/**
 * useLocalStorage Hook
 *
 * Persists state to localStorage and syncs across tabs.
 * Perfect for saving calculator inputs so users don't lose their work.
 *
 * It does not touch a saved 'currency' field: CurrencySelector passes the shared
 * preference to the calculator, which then swaps the amounts with the sign.
 */

import { useState, useEffect, useCallback } from 'preact/hooks';

/** True for plain `{}` object literals; false for arrays, null, and class instances. */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Object.prototype.toString.call(value) === '[object Object]';
}

export function useLocalStorage<T>(
  key: string,
  initialValue: T | (() => T)
): [T, (value: T | ((prev: T) => T)) => void, () => void] {
  // Get initial value from localStorage or use provided initial value
  const getInitialValue = (): T => {
    if (typeof window === 'undefined') {
      return typeof initialValue === 'function' ? (initialValue as () => T)() : initialValue;
    }

    try {
      const stored = localStorage.getItem(key);
      if (stored) {
        const parsed = JSON.parse(stored) as T;
        const defaultsValue =
          typeof initialValue === 'function' ? (initialValue as () => T)() : initialValue;

        // Merge persisted state over the current defaults so a payload saved
        // before a newer field was added (e.g. an input schema gaining a new
        // array field) doesn't crash the consumer with a missing property.
        // This is a shallow, one-level merge only: nested objects/arrays on
        // the parsed value fully replace the matching default, they are not
        // merged recursively.
        const merged =
          isPlainObject(defaultsValue) && isPlainObject(parsed)
            ? { ...defaultsValue, ...parsed }
            : parsed;

        return merged;
      }
    } catch (error) {
      console.warn(`Error reading localStorage key "${key}":`, error);
    }

    return typeof initialValue === 'function' ? (initialValue as () => T)() : initialValue;
  };

  const [state, setState] = useState<T>(getInitialValue);

  // Persist to localStorage whenever state changes
  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch (error) {
      console.warn(`Error writing localStorage key "${key}":`, error);
    }
  }, [key, state]);

  // Listen for changes from other tabs
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === key) {
        if (e.newValue === null) {
          const initial =
            typeof initialValue === 'function' ? (initialValue as () => T)() : initialValue;
          setState(initial);
          return;
        }

        try {
          const parsed = JSON.parse(e.newValue);
          const defaultsValue =
            typeof initialValue === 'function' ? (initialValue as () => T)() : initialValue;

          // Same shallow merge as the initial-load path: a payload saved in
          // another tab before a newer field was added shouldn't crash this
          // tab with a missing property.
          const merged =
            isPlainObject(defaultsValue) && isPlainObject(parsed)
              ? { ...defaultsValue, ...parsed }
              : parsed;

          setState(merged);
        } catch {
          // Ignore parse errors
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [key, initialValue]);

  // Clear function to reset to initial value
  const clear = useCallback(() => {
    const initial = typeof initialValue === 'function' ? (initialValue as () => T)() : initialValue;
    setState(initial);
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore errors
    }
  }, [key, initialValue]);

  return [state, setState, clear];
}

export default useLocalStorage;
