import { db } from '@/lib/db';
import { lenders } from '@/lib/db/schema';
import { eq, and, or, ilike, asc, desc, SQL } from 'drizzle-orm';
import { errorResponse, successResponse } from '@/lib/response.handle';
import { getS3Url } from '@/lib/s3-utils';

export async function GET(request) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return new errorResponse('Unauthorized', 401);
    }
    const { searchParams } = request.nextUrl;
    const search = searchParams.get('search') || '';
    const sortBy = searchParams.get('sortBy') || 'name';

    const conditions = [eq(lenders.agentId, agentId)];

    if (search) {
      conditions.push(
        or(
          ilike(lenders.name, `%${search}%`),
          ilike(lenders.email, `%${search}%`),
          ilike(lenders.phone, `%${search}%`)
        )
      );
    }

    let orderBy;
    switch (sortBy) {
      case 'email':
        orderBy = asc(lenders.email);
        break;
      case 'createdAt':
        orderBy = desc(lenders.createdAt);
        break;
      default:
        orderBy = asc(lenders.name);
        break;
    }

    const agentLenders = await db
      .select()
      .from(lenders)
      .where(and(...conditions))
      .orderBy(orderBy);

    const processedLenders = agentLenders.map(lenders => ({
      ...lenders,
      imageS3Key: lenders.imageS3Key ? getS3Url(lenders.imageS3Key) : null,
    }));
    return successResponse("Agents Lenders Retreived", processedLenders);

  } catch (error) {
    console.error('Error fetching lenders:', error);
    return errorResponse("Internal server error. Please try again later.");
  }
}