import { after, type NextRequest } from 'next/server';
import { transitIndex } from '@/lib/gtfs/serverIndex';
import { handleBuses } from '@/lib/handler';

export const runtime = 'nodejs';
export const maxDuration = 10;
export const GET = (req: NextRequest) => handleBuses(req.nextUrl, transitIndex, p => after(() => p));
