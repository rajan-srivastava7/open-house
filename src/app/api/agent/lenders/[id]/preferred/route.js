import { db } from '@/lib/db';
import { lenders } from '@/lib/db/schema';
import { and, eq } from 'drizzle-orm';
import { errorResponse, successResponse } from '@/lib/response.handle';

export async function PATCH(request, { params }) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return errorResponse('Unauthorized', 401);
    }

    const resolvedParams = await params;
    const lenderId = parseInt(resolvedParams.id, 10);
    if (!lenderId) {
      return errorResponse('Lender ID is required', 400);
    }

    const [targetLender] = await db
      .select()
      .from(lenders)
      .where(and(eq(lenders.id, lenderId), eq(lenders.agentId, agentId)))
      .limit(1);

    if (!targetLender) {
      return errorResponse('Lender not found or unauthorized', 404);
    }

    await db.transaction(async (tx) => {
      await tx
        .update(lenders)
        .set({ preferred: false })
        .where(eq(lenders.agentId, agentId));

      await tx
        .update(lenders)
        .set({ preferred: true })
        .where(and(eq(lenders.id, lenderId), eq(lenders.agentId, agentId)));
    });

    return successResponse('Preferred lender updated successfully');
  } catch (error) {
    console.error('Error updating preferred lender:', error);
    return errorResponse('Internal server error. Please try again later.');
  }
}
