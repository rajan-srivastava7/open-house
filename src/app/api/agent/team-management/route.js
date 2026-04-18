import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq, and, ne, desc } from 'drizzle-orm';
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
        
        const agentData = await db.query.users.findFirst({
            where: eq(users.id, agentId),
            columns: {
                isTeamOwner: true,
            }
        });
        if (!agentData || !agentData.isTeamOwner) {
            return new errorResponse('Forbidden: Only team owners can access team management', 403);
        }

        const teamMembers = await db.query.users.findMany({
            where: and(
                eq(users.parentUserId, agentId),
                ne(users.id, agentId),
            ),
            orderBy: [desc(users.createdAt)],
            columns: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                phone: true,
                isActive: true,
                headshotS3Key: true,
                role: true,
                createdAt: true,
            }
        });

        // 2. Process Image URLs
        const processedMembers = teamMembers.map(member => ({
            ...member,
            headshotUrl: member.headshotS3Key ? getS3Url(member.headshotS3Key) : null,
        }));

        return successResponse("Team members retrieved successfully", processedMembers);

    } catch (error) {
        console.error('Error fetching team members:', error);
        return errorResponse(`Internal server error: ${error.message}`, 500);
    }
}