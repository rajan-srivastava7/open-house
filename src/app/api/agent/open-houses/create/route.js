import { db } from '@/lib/db';
import { listings, openHouseQuestions } from '@/lib/db/schema';
import { and, eq } from 'drizzle-orm';
import { errorResponse, successResponse } from '@/lib/response.handle';
import { s3Client } from '@/lib/s3';
import { deleteS3File } from '@/lib/s3-utils';
import qrcode from 'qrcode';
import { v4 as uuidv4 } from 'uuid';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import {AWS_REGION, AWS_S3_BUCKET_NAME, NEXT_PUBLIC_APP_URL } from '@/lib/constants';

export async function POST(request) {
  let qrCodeS3Key

  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return new errorResponse('Unauthorized', 401);
    }
    const body = await request.json();
    const {
      listingId,
      openHouseStartTime,
      openHouseEndTime,
      preferredLenderId,
      enableEmailFollowUp,
      enableTextFollowUp,
      selectedQuestionIds,
      selectedGiveawayId,
    } = body;

    if (!listingId) {
      return errorResponse('Listing ID is required.', 400);
    }

    if (!openHouseStartTime || !openHouseEndTime) {
      return errorResponse('Start time and end time are required.', 400);
    }

    const startTime = new Date(openHouseStartTime);
    const endTime = new Date(openHouseEndTime);

    if (isNaN(startTime.getTime()) || isNaN(endTime.getTime())) {
      return errorResponse('Invalid date format.', 400);
    }

    if (endTime <= startTime) {
      return errorResponse('End time must be after start time.', 400);
    }
    if (!NEXT_PUBLIC_APP_URL) {
      console.error("Missing domain name in  environment variable for QR code generation.");
      return errorResponse("Server configuration error.", 500);
    }

    const guestUrl = `${NEXT_PUBLIC_APP_URL}/guest/open-houses/${listingId}`;
    const qrCodeBuffer = await qrcode.toBuffer(guestUrl, { type: 'png' });
    qrCodeS3Key = `qrcodes/${listingId}-${uuidv4()}.png`;

    const putCommand = new PutObjectCommand({
      Bucket: AWS_S3_BUCKET_NAME,
      Key: qrCodeS3Key,
      Body: qrCodeBuffer,
      ContentType: 'image/png',
    });
    await s3Client.send(putCommand);

    const [updatedListing] = await db.transaction(async (tx) => {
      const [listingUpdate] = await tx
        .update(listings)
        .set({
          status: 'open-house',
          openHouseStartTime: startTime,
          openHouseEndTime: endTime,
          preferredLenderId: preferredLenderId ? parseInt(preferredLenderId) : null,
          enableEmailFollowUp,
          enableTextFollowUp,
          selectedGiveawayId: selectedGiveawayId ? parseInt(selectedGiveawayId) : null,
          openHouseStatus: 'inactive',
          qrCodeUrl: qrCodeS3Key,
        })
        .where(and(eq(listings.id, listingId), eq(listings.agentId, agentId)))
        .returning();

      if (!listingUpdate) {
        throw new Error('Listing not found or permission denied.');
      }

      if (selectedQuestionIds && selectedQuestionIds.length > 0) {
        const questionsToInsert = selectedQuestionIds.map((questionId) => ({
          listingId: listingId,
          questionId: questionId,
        }));

        await tx.insert(openHouseQuestions).values(questionsToInsert);
      }

      return [listingUpdate];
    });

    if (!updatedListing) {
      await deleteS3File(qrCodeS3Key);
      return errorResponse('Listing not found or you do not have permission to edit it.', 404);
    }

    return successResponse('Open house created successfully!', { listingId: updatedListing.id });

  } catch (error) {
    console.error('Error creating open house:', error);
    await deleteS3File(qrCodeS3Key);
    const errorMessage = error.message.includes('permission')
      ? 'Listing not found or permission denied.'
      : "Internal server error. Please try again later.";
    return errorResponse(errorMessage);
  }
}