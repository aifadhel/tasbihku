export interface FeatureLoadResult {
  ok: boolean;
  id: string;
  error?: unknown;
}

export interface FeatureModule {
  initFeature?: () => void | Promise<void>;
}

export interface SlotContribution {
  readonly slot: string;
  readonly order?: number;
}

export interface FeatureManifest {
  readonly id: string;
  readonly domain: string;
  readonly slots: readonly string[];
  readonly cmds: readonly string[];
  readonly enabled: boolean;
  readonly boot?: boolean;
  readonly order?: number;
  readonly contributions?: readonly SlotContribution[];
  readonly keys?: readonly string[];
  readonly preload?: () => Promise<unknown>;
  readonly settings?: () => Promise<unknown>;
  readonly load: () => Promise<FeatureModule>;
}

/**
 * Identity helper providing strict compile-time checking for feature manifests.
 */
export function defineFeature<const T extends FeatureManifest>(manifest: T): T {
  return manifest;
}
