// A database that runs work inside one transaction with the company set for row-level security.
export type Query = (text: string, params?: unknown[]) => Promise<{ rows: any[] }>;
export interface TenantDb {
  withTenant<T>(companyId: string, work: (q: Query) => Promise<T>): Promise<T>;
}
