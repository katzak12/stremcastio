import Constants from 'expo-constants'

/** "0.9.6 (39)": version and build number, for Info, diagnostics and problem reports. */
export function appVersion(): string {
  const c = Constants.expoConfig
  return `${c?.version ?? '?'} (${c?.ios?.buildNumber ?? c?.android?.versionCode ?? '?'})`
}

/** Just the version, e.g. "0.9.6". */
export function appVersionNumber(): string {
  return Constants.expoConfig?.version ?? '0'
}
