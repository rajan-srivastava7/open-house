import { db } from '@/lib/db';
import { agentQuestionPreferences } from '@/lib/db/schema';
import { and, eq } from 'drizzle-orm';
import { sql } from 'drizzle-orm';
import { errorResponse, successResponse } from '@/lib/response.handle';

export async function PUT(request) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return new errorResponse('Unauthorized', 401);
    }
    const { questionId, isActive } = await request.json();

    const [updatedPreference] = await db
      .insert(agentQuestionPreferences)
      .values({ agentId, questionId, isActive })
      .onConflictDoUpdate({
        target: [agentQuestionPreferences.agentId, agentQuestionPreferences.questionId],
        set: { isActive: isActive },
      })
      .returning();

    return successResponse("Preference Updated", updatedPreference);
  } catch (error) {
    console.error('Error updating question preference:', error);
    return errorResponse("Internal server error. Please try again later.");
  }
}