/**
 * Logical (unprefixed) names of the middleware's system tables in NocoDB.
 * Internal lookups and system permissions use these names; external table
 * references use their exact NocoDB titles.
 */
export const SYSTEM_TABLE_NAMES = {
  USERS: 'users',
  ROLES: 'roles',
  USER_ROLES: 'user_roles',
  TABLE_PERMISSIONS: 'table_permissions',
  API_RESOURCES: 'api_resources',
  API_RESOURCE_FIELDS: 'api_resource_fields',
  API_RESOURCE_FILTERS: 'api_resource_filters',
} as const;

/** Internal tables of the middleware; never reachable via the data API. */
export const SYSTEM_TABLES: ReadonlySet<string> = new Set(
  Object.values(SYSTEM_TABLE_NAMES),
);
