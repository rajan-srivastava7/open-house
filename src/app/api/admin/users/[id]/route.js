import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { getAgentId, getUserRole } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/response.handle';

export async function PATCH(request, { params }) {
    try {
        const resolvedParams = await params;
        const userId = parseInt(resolvedParams.id, 10);
        if (isNaN(userId)) {
            return errorResponse('Invalid lead ID.', 400);
        }
        const { isActive } = await request.json();

        if (typeof isActive !== 'boolean') {
            return errorResponse('Invalid "isActive" status provided.', 400);
        }

        const [updatedUser] = await db
            .update(users)
            .set({ isActive: isActive })
            .where(and(
                eq(users.id, userId),
                eq(users.role, 'agent')
            ))
            .returning({
                id: users.id,
                status: users.isActive,
            });

        if (!updatedUser) {
            return errorResponse('Agent not found or invalid operation.', 404);
        }

        return successResponse('Agent status updated', updatedUser);

    } catch (error) {
        console.error(`Error updating agent ${params.id}:`, error);
        return errorResponse(`Internal server error: ${error.message}`, 500);
    }
}