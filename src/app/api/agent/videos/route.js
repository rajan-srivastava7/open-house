import { db } from '@/lib/db';
import { agentVideos } from '@/lib/db/schema';
import { eq, desc, and, ne } from 'drizzle-orm';
import { getAgentId } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/response.handle';
import { getS3Url } from '@/lib/s3-utils';

export async function GET(request) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return new errorResponse('Unauthorized', 401);
    }
    const videos = await db
      .select()
      .from(agentVideos)
      .where(eq(agentVideos.agentId, agentId))
      .orderBy(desc(agentVideos.createdAt));
      
    const formattedVideos = videos.map(video => ({
      ...video,
      videoUrl: video.s3Key ? getS3Url(video.s3Key) : null,
    }));

    return successResponse('Videos retrieved', formattedVideos);
  } catch (error) {
    console.error('Error fetching videos:', error);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}

export async function POST(request) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return new errorResponse('Unauthorized', 401);
    }

    const { s3Key, title, duration, status } = await request.json();

    if (!s3Key || !title || !duration) {
      return errorResponse('Missing required fields.', 400);
    }
    if (duration < 10) return errorResponse('Video is too short.', 400);
    if (duration > 60) return errorResponse('Video is too long.', 400);

    const [newVideo] = await db
      .insert(agentVideos)
      .values({
        agentId,
        s3Key,
        title,
        status: status || 'active',
      })
      .returning();

    if (status) {
      await db.transaction(async (tx) => {
        await tx
          .update(agentVideos)
          .set({ status: 'active' })
          .where(
            and(
              eq(agentVideos.agentId, agentId),
              ne(agentVideos.id, newVideo.id)
            )
          );

        await tx
          .update(agentVideos)
          .set({ status: 'hero' })
          .where(
            and(
              eq(agentVideos.id, newVideo.id),
              eq(agentVideos.agentId, agentId)
            )
          );
      });
    }

    return successResponse('Video saved', newVideo);
  } catch (error) {
    console.error('Error saving video:', error);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}
