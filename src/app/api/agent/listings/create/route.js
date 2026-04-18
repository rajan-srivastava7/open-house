import { db } from '@/lib/db';
import { listings, listingImages } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { errorResponse, successResponse } from '@/lib/response.handle';
import { deleteS3Files } from '@/lib/s3-utils';
import { getAgentId } from '@/lib/auth'; 
import { NextRequest } from 'next/server';

export async function POST(request) {
  const body = await request.json();
  
  const { 
    imageS3Keys,   
    videoS3Key,  
    videoUrl,     
    ...data 
  } = body;

  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return errorResponse('Unauthorized', 401);
    }

    const {
      address, price, squareFt, bedrooms, baths, mls,
      yearBuilt, description, latitude, longitude,
    } = data;

    if (
      !address || !price || !mls || !squareFt || !bedrooms ||
      !baths || !description || !yearBuilt || !latitude || !longitude
    ) {
      await deleteS3Files(imageS3Keys, videoS3Key);
      return errorResponse('Missing required fields.', 400);
    }
    if (!imageS3Keys || imageS3Keys.length === 0) {
      return errorResponse('At least one image is required.', 400);
    }

    const [newListing] = await db.transaction(async (tx) => {
      const existingListing = await tx
        .select({ id: listings.id })
        .from(listings)
        .where(eq(listings.mls, mls))
        .limit(1);

      if (existingListing.length > 0) {
        throw new Error('MLS number already exists');
      }

      const [createdListing] = await tx
        .insert(listings)
        .values({
          ...data, 
          videoUrl: videoUrl, 
          agentId,
        })
        .returning({ id: listings.id });

      const newListingId = createdListing.id;

      const imagesToInsert = imageS3Keys.map((key) => ({
        listingId: newListingId,
        s3Key: key,
      }));

      await tx.insert(listingImages).values(imagesToInsert);

      return [createdListing]; 
    });

    return successResponse('Listing created successfully', { listingId: newListing.id });

  } catch (error) {
    console.error('Error creating listing:', error);
    await deleteS3Files(imageS3Keys, videoS3Key);

    if (error.message.includes('MLS number already exists')) {
      return errorResponse('MLS number already exists', 409);
    }
    
    return errorResponse(error.message || 'Internal server error', 500);
  }
}