import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { desc, ilike, or, asc, eq } from 'drizzle-orm';
import { errorResponse, successResponse } from '@/lib/response.handle';
import { getS3Url } from '@/lib/s3-utils';

export async function GET(request) {
  try {
    const { searchParams } = request.nextUrl;
    const page = parseInt(searchParams.get('page') || '1', 10);
    const search = searchParams.get('search') || '';
    const limit = 10;
    const offset = (page - 1) * limit;

    const conditions = [eq(users.role, 'agent')];
    if (search) {
      conditions.push(
        or(
          ilike(users.firstName, `%${search}%`),
          ilike(users.lastName, `%${search}%`),
          ilike(users.email, `%${search}%`)
        )
      );
    }

    const agents = await db.query.users.findMany({
      where: conditions.length > 0 ? conditions[0] : undefined,
      orderBy: [desc(users.createdAt)],
      limit: limit,
      offset: offset,
      columns: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        headshotS3Key: true,
      }
    });

    const processedAgents = agents.map(agent => ({
      id: agent.id,
      name: `${agent.firstName} ${agent.lastName}`,
      email: agent.email,
      phone: agent.phone || 'N/A',
      img: agent.headshotS3Key ? getS3Url(agent.headshotS3Key) : null,
      type: 'agent' // Helper flag for frontend
    }));

    return successResponse("Agents retrieved", processedAgents);
  } catch (error) {
    return errorResponse(error.message, 500);
  }
}