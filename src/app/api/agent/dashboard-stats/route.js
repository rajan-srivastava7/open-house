import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { listings, leads } from '@/lib/db/schema';
import { eq, and, count, sql } from 'drizzle-orm';
import { getAgentId } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/response.handle';

export async function GET(request) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return new errorResponse('Unauthorized', 401);
    }
    const [
      listingsResult,
      openHousesResult,
      leadsResult
    ] = await Promise.all([
      db.select({ count: count() })
        .from(listings)
        .where(and(
          eq(listings.agentId, agentId),
          eq(listings.status, 'for-sale')
        )),
      
      db.select({ count: count() })
        .from(listings)
        .where(and(
          eq(listings.agentId, agentId),
          eq(listings.status, 'open-house')
        )),
      
      db.select({ count: count() })
        .from(leads)
        .leftJoin(listings, eq(leads.listingId, listings.id))
        .where(eq(listings.agentId, agentId)),
    ]);

    const totalListings = listingsResult[0]?.count || 0;
    const totalOpenHouses = openHousesResult[0]?.count || 0;
    const totalLeads = leadsResult[0]?.count || 0;

    const leadsPerListing = totalListings > 0 ? (totalLeads / totalListings) : 0;
    const leadsPerListingCeil = Math.ceil(leadsPerListing);

    const stats = {
      Listings: totalListings,
      TotalOpens: totalOpenHouses,
      LeadsAcquired: totalLeads,
      LeadsPerListing: leadsPerListingCeil,
    };

    return successResponse('Dashboard stats retrieved', stats);

  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}