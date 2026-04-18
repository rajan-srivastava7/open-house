import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { listings, leads, openHouseQuestions } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { getAgentId, getUserRole } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/response.handle';
import { deleteS3File } from '@/lib/s3-utils';

export async function PATCH(request, { params }) {
  try {
    const resolvedParams = await params;
    const listingId = parseInt(resolvedParams.id, 10);
    if (isNaN(listingId)) {
      return errorResponse('Invalid lead ID.', 400);
    }
    let s3KeyToDelete = null;

    await db.transaction(async (tx) => {
      const [listingToUpdate] = await tx
        .select({
          qrCodeS3Key: listings.qrCodeS3Key
        })
        .from(listings)
        .where(eq(listings.id, listingId));

      if (!listingToUpdate) {
        throw new Error('Listing not found.');
      }
      s3KeyToDelete = listingToUpdate.qrCodeS3Key;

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
          qrCodeS3Key: null,
        })
        .where(eq(listings.id, listingId));
    });

    if (s3KeyToDelete) {
      await deleteS3File(s3KeyToDelete);
    }

    return successResponse('Open house reverted to listing.', { updatedId: listingId });

  } catch (error) {
    console.error(`Error reverting open house ${params.id}:`, error);
    if (error.message.includes('Listing not found')) {
      return errorResponse(error.message, 404);
    }
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}