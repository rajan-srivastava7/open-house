import { db } from '@/lib/db';
import { listings } from '@/lib/db/schema';
import { eq, sql } from 'drizzle-orm';
import { errorResponse, successResponse } from '@/lib/response.handle';
import { getS3Url } from '@/lib/s3-utils';

export async function GET(request, { params }) {
  try {
    const resolvedParams = await params;
    const listingId = parseInt(resolvedParams.id, 10);
    if (isNaN(listingId)) {
      return errorResponse('Invalid listing ID.', 400);
    }

    const [listingData] = await db.query.listings.findMany({
      where: eq(listings.id, listingId),
      with: {
        images: {
          columns: {
            s3Key: true
          }
        },
        agent: true,              
        preferredLender: true,     
        openHouseQuestions: {             
          with: { question: true },
        },
        giveaway: true,            
      },
    });

    if (!listingData) return errorResponse('Listing not found.', 404);

    switch (listingData.status) {
      case 'sold':
        return successResponse('This property has been sold.', { status: 'sold' });
      case 'for-sale':
        return successResponse('This property is not an open house.', { status: 'for-sale' });
      case 'open-house':
        switch (listingData.openHouseStatus) {
          case 'inactive':
            return successResponse('Open house has not started yet.', {
              status: 'inactive',
              startTime: listingData.openHouseStartTime?.toISOString(),
            });
          case 'closed':
            return successResponse('This open house has ended.', { status: 'closed' });
          case 'active':
            const questions = listingData.openHouseQuestions.map(q => ({
              id: q.question.id,
              questionText: q.question.questionText,
            }));
            
            return successResponse('Open house details retrieved.', {
              status: 'active',
              listing: {
                id: listingData.id,
                address: listingData.address,
                price: listingData.price,
                bedrooms: listingData.bedrooms,
                baths: listingData.baths,
                squareFt: listingData.squareFt,
                description: listingData.description,
                imageUrls: listingData.imageUrls,
                videoUrl: listingData.videoUrl,
                startTime: listingData.openHouseStartTime,
                endTime: listingData.openHouseEndTime,
                latitude: listingData.latitude,
                longitude: listingData.longitude,
                images: listingData.images?.map(img => getS3Url(img.s3Key)) || [],
              },
              agent: listingData.agent
                ? {
                  id: listingData.agent.id,
                  firstName: listingData.agent.firstName,
                  lastName: listingData.agent.lastName,
                  headshotS3Key: listingData.agent.headshotS3Key ? getS3Url(listingData.agent.headshotS3Key) : null,
                  email: listingData.agent.email,
                  phone: listingData.agent.phone,
                }
                : null,
              lender: listingData.preferredLender
                ? {
                  name: listingData.preferredLender.name,
                  imageS3Key: listingData.preferredLender.imageS3Key ? getS3Url(listingData.preferredLender.imageS3Key) : null,
                  preApprovalLink: listingData.preferredLender.preApprovalLink,
                }
                : null,
              questions,
              giveawayText: listingData.giveaway?.giveawayText || null,
            });
        }
        break;
      default:
        return errorResponse('Invalid listing state.', 500);
    }
  } catch (error) {
    console.error('Error fetching guest open house', error);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}

export async function PATCH(request, { params }) {
  try {
    const resolvedParams = await params;
    const listingId = parseInt(resolvedParams.id, 10);
    if (isNaN(listingId)) {
      return errorResponse('Invalid listing ID.', 400);
    }

    await db
      .update(listings)
      .set({
        views: sql`${listings.views} + 1`
      })
      .where(eq(listings.id, listingId));

    return successResponse('View counted', { success: true });
  } catch (error) {
    console.error(`Error incrementing view for listing ${params.id}:`, error);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}
