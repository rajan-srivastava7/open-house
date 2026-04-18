import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { errorResponse, successResponse } from '@/lib/response.handle';

export async function DELETE(request, { params }) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
        return new errorResponse('Unauthorized', 401);
    }

    const resolvedParams = await params;
    const memberId = parseInt(resolvedParams.id, 10);
    if (isNaN(memberId)) {
      return errorResponse('Invalid member ID', 400);
    }

    const [memberToDelete] = await db
      .select({ id: users.id })
      .from(users)
      .where(and(
        eq(users.id, memberId),
        eq(users.parentUserId, agentId)
      ));

    if (!memberToDelete) {
      return errorResponse('Team member not found or you do not have permission.', 404);
    }

    await db.delete(users).where(eq(users.id, memberId));

    return successResponse("Team member removed successfully", { deletedId: memberId });

  } catch (error) {
    console.error(`Error deleting team member ${params.id}:`, error);
    return errorResponse("Internal server error.", 500);
  }
}

export async function PATCH(request, { params }) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
        return new errorResponse('Unauthorized', 401);
    }

    const resolvedParams = await params;
    const memberId = parseInt(resolvedParams.id, 10);
    if (isNaN(memberId)) {
      return errorResponse('Invalid member ID', 400);
    }

    const body = await request.json();
    const { isActive } = body;

    if (typeof isActive !== 'boolean') {
      return errorResponse('Invalid status value provided.', 400);
    }

    const [updatedMember] = await db
      .update(users)
      .set({ 
        isActive: isActive, 
        updatedAt: new Date() 
    })
      .where(and(
        eq(users.id, memberId),
        eq(users.parentUserId, agentId) 
      ))
      .returning({ id: users.id, isActive: users.isActive });

    if (!updatedMember) {
      return errorResponse('Team member not found or permission denied.', 404);
    }

    return successResponse("Member status updated", updatedMember);

  } catch (error) {
    console.error(`Error updating status for member ${params.id}:`, error);
    return errorResponse("Internal server error.", 500);
  }
}