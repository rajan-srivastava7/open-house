import { db } from '@/lib/db';
import { agentQuestionPreferences, questions } from '@/lib/db/schema';
import { errorResponse, successResponse } from '@/lib/response.handle';

export async function POST(request) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return new errorResponse('Unauthorized', 401);
    }
    const { questionText } = await request.json();
    if (!questionText) {
      return new errorResponse('Question text is required', 400);

    }

    const result = await db.transaction(async (transaction) => {
      const [newQuestion] = await transaction
        .insert(questions)
        .values({
          questionText,
          agentId,
          type: 'custom',
        })
        .returning();

      const [newPreference] = await transaction
        .insert(agentQuestionPreferences)
        .values({
          agentId,
          questionId: newQuestion.id,
          isActive: true,
        })
        .returning();

      return {
        ...newQuestion,
        isActive: newPreference.isActive,
      };
    });

    return successResponse("Question Added Successfully", result);
  } catch (error) {
    console.error('Error adding custom question:', error);
    return errorResponse("Internal server error. Please try again later.");
  }
}