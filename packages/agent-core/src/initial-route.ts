export function initialRoute(metadata: string | null | undefined, query: string | null, pathname: string) {
  return metadata?.trim() || query?.trim() || pathname || '/';
}
