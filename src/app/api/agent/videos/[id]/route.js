import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { agentVideos } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { getAgentId } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/response.handle';
import { deleteS3File } from '@/lib/s3-utils';

export async function DELETE(request, { params }) {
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

    const [video] = await db
      .delete(agentVideos)
      .where(and(
        eq(agentVideos.id, videoId),
        eq(agentVideos.agentId, agentId) 
      ))
      .returning({ s3Key: agentVideos.s3Key });

    if (!video) {
      return errorResponse('Video not found or permission denied', 404);
    }

    await deleteS3File(video.s3Key);
    return successResponse('Video deleted', { deletedId: videoId });

  } catch (error) {
    console.error(`Error deleting video`, error);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}