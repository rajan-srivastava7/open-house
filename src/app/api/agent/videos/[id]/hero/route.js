import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { agentVideos } from '@/lib/db/schema';
import { eq, and, ne } from 'drizzle-orm';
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
    const videoId = parseInt(resolvedParams.id, 10);

    if (!videoId) {
      return new errorResponse('Lender ID is required', 400);
    } 

    await db.transaction(async (tx) => {
      await tx
        .update(agentVideos)
        .set({ status: 'active' })
        .where(and(
          eq(agentVideos.agentId, agentId),
          ne(agentVideos.id, videoId)
        ));

      await tx
        .update(agentVideos)
        .set({ status: 'hero' })
        .where(and(
          eq(agentVideos.id, videoId),
          eq(agentVideos.agentId, agentId)
        ));
    });

    return successResponse('Hero video updated', { heroId: videoId });

  } catch (error) {
    console.error(`Error setting hero video`, error);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}