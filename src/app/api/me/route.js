import { db } from '@/lib/db';
import { plans, users, userSubscriptions } from '@/lib/db/schema';
import { errorResponse, successResponse, unauthorizeResponse } from '@/lib/response.handle';
import { getS3Url } from '@/lib/s3-utils';
import { eq } from 'drizzle-orm';
import { headers } from 'next/headers';
import { NextResponse } from 'next/server';

export async function GET(request) {
  const agentIdHeader = request.headers.get('x-user-id');
  const userId = parseInt(agentIdHeader, 10);
  if (!userId) {
    return new errorResponse('Unauthorized', 401);
  }

  const userExists = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, Number(userId)))
    .limit(1);

  if (!userExists.length) {
    return errorResponse("User not found", 404);
  }

  const user = await db.query.users.findFirst({
    columns: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      role: true,
      parentUserId: true,
      isTeamOwner: true,
      stripeCustomerId: true,
      brokerage: true,
      headshotS3Key: true,
      logoS3Key: true,
      createdAt: true,
    },
    where: eq(users.id, userId),
    with: {
      agentSettings: true,
      subscription: {
        with: {
          plan: true,
        },
      },
    },
  });

  const formattedUser = {
    ...user,
    headshotS3Key: user.headshotS3Key ? getS3Url(user.headshotS3Key) : null,
    logoS3Key: user.logoS3Key ? getS3Url(user.logoS3Key) : null,
  };

  return successResponse("Data fetched Successfully", formattedUser)
}