import { db } from "@/lib/db";
import { lenders } from "@/lib/db/schema";
import { errorResponse, successResponse } from "@/lib/response.handle";
import { and, eq } from "drizzle-orm";
import { deleteS3File, getS3Url } from '@/lib/s3-utils';

export async function DELETE(request, { params }) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return new errorResponse('Unauthorized', 401);
    }
    
    const resolvedParams = await params;
    const lenderId = parseInt(resolvedParams.id, 10);
    if (!lenderId) {
      return new errorResponse('Lender ID is required', 400);
    }

    const [lenderData] = await db
      .select({
        id: lenders.id,
        agentId: lenders.agentId,
        imageS3Key: lenders.imageS3Key,
      })
      .from(lenders)
      .where(and(
        eq(lenders.id, lenderId),
        eq(lenders.agentId, agentId)
      ))
      .limit(1);

    if (!lenderData) {
      return errorResponse('Lender not found or you do not have permission to delete it.', 404);
    }

    await db
      .delete(lenders)
      .where(and(eq(lenders.id, lenderId), eq(lenders.agentId, agentId)))
      .returning({ id: lenders.id });

    await deleteS3File(lenderData.imageS3Key);

    return successResponse('Lender deleted successfully');
  } catch (error) {
    console.error('Error deleting lender:', error);
    return errorResponse("Internal server error. Please try again later.");
  }
}

export async function GET(request, { params }) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return new errorResponse('Unauthorized', 401);
    }
    const resolvedParams = await params;
    const lenderId = parseInt(resolvedParams.id, 10);
    if (!lenderId) {
      return new errorResponse('Lender ID is required', 400);
    }

    const [lender] = await db
      .select()
      .from(lenders)
      .where(and(
        eq(lenders.id, lenderId),
        eq(lenders.agentId, agentId)
      ))
      .limit(1);

    if (!lender) {
      return errorResponse('Lender not found or permission denied', 404);
    }
        const formattedLender = {
          ...lender,
          imageS3Key: lender.imageS3Key ? getS3Url(lender.imageS3Key) : null,
        };
    return successResponse('Lender retrieved', formattedLender);
  } catch (error) {
    console.error(`Error fetching lender ${params.id}:`, error);
    return errorResponse(`Internal server error, please try again`, 500);
  }
}

export async function PATCH(request, { params }) {
  let oldImageS3Key = null;

  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return new errorResponse('Unauthorized', 401);
    }
    const resolvedParams = await params;
    const lenderId = parseInt(resolvedParams.id, 10);
    if (!lenderId) {
      return new errorResponse('Lender ID is required', 400);
    }

    const body = await request.json();
    const { name, email, phone, preApprovalLink, imageS3Key } = body;

    const updateData = {
      name, email, phone, preApprovalLink,
    };

    const [updatedLender] = await db.transaction(async (tx) => {
      const [currentLender] = await tx
        .select({ imageS3Key: lenders.imageS3Key })
        .from(lenders)
        .where(and(
          eq(lenders.id, lenderId),
          eq(lenders.agentId, agentId)
        ))
        .limit(1);

      if (!currentLender) throw new Error('Lender not found or permission denied');

      if (imageS3Key) {
        oldImageS3Key = currentLender.imageS3Key;
        updateData.imageS3Key = imageS3Key;
      }

      const [updated] = await tx
        .update(lenders)
        .set(updateData)
        .where(eq(lenders.id, lenderId))
        .returning();

      return [updated];
    });

    if (oldImageS3Key) {
      await deleteS3File(oldImageS3Key);
    }

    return successResponse('Lender updated successfully', updatedLender);

  } catch (error) {
    console.error(`Error updating lender:`, error);
    return errorResponse(`Internal server error, Please try again`, 500);
  }
}