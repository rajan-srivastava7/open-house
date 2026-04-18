import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { listings, leads } from '@/lib/db/schema';
import { eq, and, or, ilike, asc, desc, SQL, count, sql } from 'drizzle-orm';
import { errorResponse, successResponse } from '@/lib/response.handle';
import { getS3Url } from '@/lib/s3-utils';

export async function GET(request) {
  try {
    const { searchParams } = request.nextUrl;
    const page = parseInt(searchParams.get('page') || '1', 10);
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status');
    const limit = 10;
    const offset = (page - 1) * limit;

    const conditions = [
      eq(listings.status, 'open-house'),
    ];

    if (status && status !== 'all') {
      conditions.push(eq(listings.openHouseStatus, status));
    }

    if (search) {
      conditions.push(ilike(listings.address, `%${search}%`));
    }

    const openHouses = await db
      .select({
        id: listings.id,
        address: listings.address,
        startTime: listings.openHouseStartTime,
        endTime: listings.openHouseEndTime,
        openHouseStatus: listings.openHouseStatus,
        qrCodeUrl: listings.qrCodeUrl,
        views: listings.views,
        leads: sql`COUNT(${leads.id})`.as('lead_count'),
      })
      .from(listings)
      .leftJoin(leads, eq(leads.listingId, listings.id))
      .where(and(...conditions))
      .groupBy(listings.id)
      .orderBy(asc(listings.address))
      .limit(limit)
      .offset(offset);

    const flattenedListings = openHouses.map((listing) => ({
      ...listing,
      qrCodeUrl: listing.qrCodeUrl ? getS3Url(listing.qrCodeUrl) : null,
    }));

    return successResponse("Open houses retrieved", flattenedListings);

  } catch (error) {
    console.error('Error fetching open houses:', error);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}