import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { listings } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { getAgentId } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/response.handle';

export async function PATCH(request, { params }) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return new errorResponse('Unauthorized', 401);
    }

    const resolvedParams = await params;
    const listingId = parseInt(resolvedParams.id, 10);
    if (isNaN(listingId)) {
      return errorResponse('Invalid listing ID provided.', 400);
    }

    const [updatedListing] = await db
      .update(listings)
      .set({
        openHouseStatus: 'closed',
      })
      .where(and(
        eq(listings.id, listingId),
        eq(listings.agentId, agentId),
        eq(listings.status, 'open-house') 
      ))
      .returning({ id: listings.id, openHouseStatus: listings.openHouseStatus });

    if (!updatedListing) {
      return errorResponse('Open house listing not found or you do not have permission.', 404);
    }

    return successResponse('Open house closed successfully.', { listingId: updatedListing.id });

  } catch (error) {
    console.error(`Error closing open house ${params.id}:`, error);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}