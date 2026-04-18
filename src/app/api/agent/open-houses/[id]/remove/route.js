import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { listings, leads, openHouseQuestions } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { getAgentId } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/response.handle';
import { deleteS3File } from '@/lib/s3-utils'; 

export async function PATCH(request, { params }) {
  let s3KeyToDelete = null;
  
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

    await db.transaction(async (tx) => {
      const [listingToUpdate] = await tx
        .select({
          qrCodeUrl: listings.qrCodeUrl,
          ownerId: listings.agentId
        })
        .from(listings)
        .where(eq(listings.id, listingId));

      if (!listingToUpdate) {
        throw new Error('Listing not found.');
      }
      if (listingToUpdate.ownerId !== agentId) {
        throw new Error('Forbidden: You do not own this listing.');
      }
      s3KeyToDelete = listingToUpdate.qrCodeUrl;

      await tx.delete(leads).where(eq(leads.listingId, listingId));
      await tx.delete(openHouseQuestions).where(eq(openHouseQuestions.listingId, listingId));
      await tx
        .update(listings)
        .set({
          status: 'for-sale', 
          openHouseStartTime: null,
          openHouseEndTime: null,
          openHouseStatus: null, 
          preferredLenderId: null,
          enableEmailFollowUp: false,
          enableTextFollowUp: false,
          selectedGiveawayId: null,
          qrCodeUrl: null,
        })
        .where(eq(listings.id, listingId)); 
    });

    if (s3KeyToDelete) {
      await deleteS3File(s3KeyToDelete);
    }

    return successResponse('Open house removed successfully (listing set back to For Sale).', { listingId: listingId });

  } catch (error) {
    console.error(`Error removing open house`, error);
    if (error.message.includes('Listing not found')) {
      return errorResponse(error.message, 404);
    }
    if (error.message.includes('Forbidden')) {
      return errorResponse(error.message, 403);
    }
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}