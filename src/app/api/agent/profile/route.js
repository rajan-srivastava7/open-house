import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { getAgentId } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/response.handle';
import { deleteS3File, getS3Url } from '@/lib/s3-utils';

export async function PATCH(request) {
  let oldHeadshotKey = null;
  let oldLogoKey = null;

  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return new errorResponse('Unauthorized', 401);
    }
    const body = await request.json();
    const {
      firstName,
      lastName,
      phone,
      brokerage,
      headshotS3Key,
      logoS3Key,
    } = body;

    const updateData = {
      firstName,
      lastName,
      phone,
      brokerage
    };

    const [updatedUser] = await db.transaction(async (tx) => {
      const [currentUser] = await tx
        .select({
          headshotS3Key: users.headshotS3Key,
          logoS3Key: users.logoS3Key,
        })
        .from(users)
        .where(eq(users.id, agentId))
        .limit(1);

      if (!currentUser)
        throw new Error('User not found');

      if (headshotS3Key && currentUser.headshotS3Key !== headshotS3Key) {
        oldHeadshotKey = currentUser.headshotS3Key;
        updateData.headshotS3Key = headshotS3Key;
      }
      if (logoS3Key && currentUser.logoS3Key !== logoS3Key) {
        oldLogoKey = currentUser.logoS3Key;
        updateData.logoS3Key = logoS3Key;
      }

      const [updated] = await tx
        .update(users)
        .set(updateData)
        .where(eq(users.id, agentId))
        .returning();

      return [updated];
    });

    if (oldHeadshotKey)
      await deleteS3File(oldHeadshotKey);
    if (oldLogoKey)
      await deleteS3File(oldLogoKey);


    const { password, ...safeUser } = updatedUser;

    const formattedUser = {
      ...safeUser,
      headshotS3Key: safeUser.headshotS3Key ? getS3Url(safeUser.headshotS3Key) : null,
      logoS3Key: safeUser.logoS3Key ? getS3Url(safeUser.logoS3Key) : null,
    };
    return successResponse('Profile updated successfully', formattedUser);

  } catch (error) {
    console.error('Error updating profile:', error);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}