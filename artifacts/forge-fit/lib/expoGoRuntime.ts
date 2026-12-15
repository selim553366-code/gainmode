type ExpoRuntimeDetails = {
  appOwnership: string | null;
  executionEnvironment: string;
  expoVersion: string | null;
};

export function isExpoGoRuntime(runtime: ExpoRuntimeDetails) {
  return runtime.appOwnership === 'expo'
    || (runtime.executionEnvironment === 'storeClient' && Boolean(runtime.expoVersion));
}
