export interface NguoncResponse {
  status?: string;
  movie?: unknown;
  items?: unknown[];
  paginate?: { items_per_page?: number | string; total_items?: number | string; total_page?: number | string };
}
export function nguoncTarget(path: string, base?: string): URL;
export function nguoncErrorCode(error: unknown): string;
export function nguoncErrorDetails(error: unknown): Record<string, string | number | null> | null;
export function requestNguonc(path: string, base?: string, options?: { fresh?: boolean; fetchImpl?: typeof fetch; searchMethod?: 'auto' | 'get' | 'post' }): Promise<NguoncResponse | null>;
