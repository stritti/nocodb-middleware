export function configurationId(value: unknown): number {
  if (
    (typeof value !== 'number' && typeof value !== 'string') ||
    !/^[1-9]\d*$/.test(String(value)) ||
    !Number.isSafeInteger(Number(value))
  ) {
    throw new Error('Invalid resource configuration ID');
  }
  return Number(value);
}

/** A belongs-to relation is a single v3 record reference, not a link count. */
export function linkedResourceId(value: unknown): number {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    !('id' in value)
  ) {
    throw new Error('Invalid resource link');
  }
  return configurationId(value.id);
}
