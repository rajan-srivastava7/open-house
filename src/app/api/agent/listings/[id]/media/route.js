import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { listingImages, listings } from '@/lib/db/schema';
import { eq, and, inArray } from 'drizzle-orm';
import { errorResponse, successResponse } from '@/lib/response.handle';
import { deleteS3Files, getS3Url } from '@/lib/s3-utils';

export async function GET(request, { params }) {

  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);

    if (!agentId) {
      return errorResponse('Unauthorized: Agent ID missing.', 401);
    }

    const resolvedParams = await params;
    const listingId = parseInt(resolvedParams.id, 10);
    if (isNaN(listingId)) {
      return errorResponse('Invalid listing ID provided.', 400);
    }

    const agentListingWithImages = await db.query.listings.findFirst({
      columns: {
        videoUrl: true,
      },
      where: and(eq(listings.id, listingId), eq(listings.agentId, agentId)),
      with: {
        images: {
          columns: {
            id:true,
            s3Key: true
          }
        }
      }
    });

    if (!agentListingWithImages) {
      return errorResponse('Listing not found or you do not have permission to view it.', 404);
    }
    const formattedListingImages = {
      ...agentListingWithImages,
      images: agentListingWithImages.images?.map((img) => ({
        id: img.id,
        s3Key: img.s3Key,
        url: getS3Url(img.s3Key),
      })) || [],
    };
    return successResponse("Listing retrieved successfully", formattedListingImages);

  } catch (error) {
    console.error(`Error fetching listing ${params.id}:`, error);
    return errorResponse("Internal server error. Please try again later.");
  }
}

export async function PATCH(request, { params }) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);

    if (!agentId) {
      return errorResponse('Unauthorized: Agent ID missing.', 401);
    }

    const resolvedParams = await params;
    const listingId = parseInt(resolvedParams.id, 10);
    if (isNaN(listingId)) {
      return errorResponse('Invalid listing ID provided.', 400);
    }

    const body = await request.json();
    const {
      videoUrl,            
      newImageS3Keys,      
      imagesToDelete,    
      videoS3KeyToDelete,    
    } = body;

    console.log("Video URL:", videoUrl);
    console.log("New Image S3 Keys:", newImageS3Keys);
    console.log("Images to Delete:", imagesToDelete);
    console.log("Video S3 Key to Delete:", videoS3KeyToDelete);

    await db.transaction(async (tx) => {
      await tx
        .update(listings)
        .set({ videoUrl: videoUrl }) 
        .where(and(
          eq(listings.id, listingId),
          eq(listings.agentId, agentId) 
        ));

      if (imagesToDelete && imagesToDelete.length > 0) {
        const idsToDelete = imagesToDelete.map((img) => img.id);
        await tx
          .delete(listingImages)
          .where(and(
            eq(listingImages.listingId, listingId),
            inArray(listingImages.id, idsToDelete)
          ));
      }

      if (newImageS3Keys && newImageS3Keys.length > 0) {
        const imagesToInsert = newImageS3Keys.map((key) => ({
          listingId: listingId,
          s3Key: key,
        }));
        await tx.insert(listingImages).values(imagesToInsert);
      }
    });

    const s3KeysToDelete = imagesToDelete?.map((img) => img.s3Key) || [];
    await deleteS3Files(s3KeysToDelete, videoS3KeyToDelete || null);

    return successResponse('Media updated successfully', { success: true });

  } catch (error) {
    console.error(`Error updating media for listing ${params.id}:`, error);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}