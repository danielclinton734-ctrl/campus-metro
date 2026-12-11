const RN_STUB = `
export const Platform = {
  OS: 'web',
  select: (obj) => obj.default ?? obj.web ?? obj.ios ?? obj.android,
};
export const StyleSheet = {
  create: (s) => s,
  hairlineWidth: 1,
  absoluteFill: {},
};
export function createContext(defaultValue) {
  return { _currentValue: defaultValue, Provider: () => null, Consumer: () => null };
}
`;

const ASYNC_STORAGE_STUB = `
const store = new Map();
export default {
  async getItem(k) { return store.has(k) ? mapGet(k) : null; },
  async setItem(k, v) { store.set(k, String(v)); },
  async removeItem(k) { store.delete(k); },
  async clear() { store.clear(); },
};
function mapGet(k) { return store.get(k); }
`;

export async function resolve(specifier, context, nextResolve) {
  if (specifier === 'react-native') {
    return { shortCircuit: true, url: 'mock://react-native' };
  }
  if (specifier === '@react-native-async-storage/async-storage') {
    return { shortCircuit: true, url: 'mock://async-storage' };
  }
  if ((specifier.startsWith('./') || specifier.startsWith('../')) && !specifier.endsWith('.js') && !specifier.endsWith('.mjs') && context.parentURL) {
    return nextResolve(new URL(`${specifier}.js`, context.parentURL).href, context);
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url === 'mock://react-native') {
    return { shortCircuit: true, format: 'module', source: RN_STUB };
  }
  if (url === 'mock://async-storage') {
    return { shortCircuit: true, format: 'module', source: ASYNC_STORAGE_STUB };
  }
  return nextLoad(url, context);
}
