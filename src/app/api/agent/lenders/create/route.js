import { db } from '@/lib/db';
import { lenders } from '@/lib/db/schema';
import { and, eq } from 'drizzle-orm';
import { errorResponse, successResponse } from '@/lib/response.handle';
import { deleteS3File } from '@/lib/s3-utils';

export async function POST(request) {
  let imageS3Key;

  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return errorResponse('Unauthorized', 401);
    }

    const body = await request.json();
    const { name, email, phone, imageS3Key: bodyImageKey, preApprovalLink } = body;
    imageS3Key = bodyImageKey;

    const existingLender = await db
      .select()
      .from(lenders)
      .where(and(eq(lenders.email, email), eq(lenders.agentId, agentId)))
      .limit(1);

    if (existingLender.length > 0) {
      await deleteS3File(imageS3Key);
      return errorResponse('A lender with this email already exists for your account.', 409);
    }

    const existingLenders = await db
      .select()
      .from(lenders)
      .where(eq(lenders.agentId, agentId));

    const isFirstLender = existingLenders.length === 0;

    const [newLender] = await db
      .insert(lenders)
      .values({
        name,
        email,
        phone,
        imageS3Key,
        agentId,
        preApprovalLink,
        preferred: isFirstLender, 
      })
      .returning();

    return successResponse('Lender created successfully', { lenderId: newLender.id, preferred: newLender.preferred });

  } catch (error) {
    if (imageS3Key) await deleteS3File(imageS3Key);
    console.error('Error creating lender:', error);
    return errorResponse('Internal server error. Please try again later.');
  }
}
