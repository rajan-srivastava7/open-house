import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { questions } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { getAgentId } from '@/lib/auth'; 
import { errorResponse, successResponse } from '@/lib/response.handle';

export async function PATCH(request, { params }) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);

    if (!agentId) {
      return new errorResponse('Unauthorized', 401);
    }

    const resolvedParams = await params;
    const questionId = parseInt(resolvedParams.id, 10);

    if (!questionId) {
      return new errorResponse('Lender ID is required', 400);
    }    
    
    const { questionText } = await request.json();
    if (!questionText) {
      return errorResponse('Question text is required.', 400);
    }

    const [updatedQuestion] = await db
      .update(questions)
      .set({ questionText })
      .where(and(
        eq(questions.id, questionId),
        eq(questions.agentId, agentId), 
        eq(questions.type, 'custom')
      ))
      .returning();

    if (!updatedQuestion) {
      return errorResponse('Question not found or you do not have permission to edit it.', 404);
    }

    return successResponse('Question updated', updatedQuestion);

  } catch (error) {
    console.error(`Error updating question ${params.id}:`, error);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}

export async function DELETE(request, { params }) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return new errorResponse('Unauthorized', 401);
    }

    const resolvedParams = await params;
    const questionId = parseInt(resolvedParams.id, 10);

    if (!questionId) {
      return new errorResponse('Lender ID is required', 400);
    }   

    const [deletedQuestion] = await db
      .delete(questions)
      .where(and(
        eq(questions.id, questionId),
        eq(questions.agentId, agentId), 
        eq(questions.type, 'custom')
      ))
      .returning({ id: questions.id });

    if (!deletedQuestion) {
      return errorResponse('Question not found or you do not have permission to delete it.', 404);
    }

    return successResponse('Question deleted', { deletedId: deletedQuestion.id });

  } catch (error) {
    console.error(`Error deleting question ${params.id}:`, error);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}