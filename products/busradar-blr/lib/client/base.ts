/** Both are empty for the standalone app. The embedded build (npm run embed) sets them so the app can live under /products/busradar-blr. */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
export const API = process.env.NEXT_PUBLIC_API ?? '/api/buses';
