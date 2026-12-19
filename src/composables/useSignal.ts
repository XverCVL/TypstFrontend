import { onScopeDispose } from 'vue';

export function useSignal<T = void>() {
  const listeners = new Set<(payload: T) => void>();

  /** S'abonne ; se désabonne automatiquement quand le composant est détruit. */
  const on = (fn: (payload: T) => void) => {
    listeners.add(fn);
    onScopeDispose(() => listeners.delete(fn));
  };
  const emit = (payload: T) => listeners.forEach((fn) => fn(payload));


  return { on, emit };
}