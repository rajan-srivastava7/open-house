import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { agentSettings, giveaways, lenders, questions, users } from '@/lib/db/schema';
import { and, eq, or } from 'drizzle-orm';
import { getAgentId } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/response.handle';

export async function GET(request) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return new errorResponse('Unauthorized', 401);
    }
    let [settings] = await db.select().from(agentSettings).where(eq(agentSettings.agentId, agentId));
    if (!settings) {
      [settings] = await db.insert(agentSettings).values({ agentId }).returning();
    }

    let [giveaway] = await db.select().from(giveaways).where(eq(giveaways.agentId, agentId));
    if (!giveaway) {
      [giveaway] = await db
        .insert(giveaways)
        .values({ agentId, giveawayText: '' })
        .returning();
    }

    const allQuestions = await db.query.questions.findMany({
      where: or(eq(questions.type, 'default'), eq(questions.agentId, agentId)),
      with: {
        agentPreferences: {
          columns: {
            isActive: true,
            agentId: true
          },
        },
      },
    });

    const combinedQuestions = allQuestions.map(q => ({
      ...q,
      isActive: q.agentPreferences?.some(p => p.agentId === agentId && p.isActive) ?? false,
    }));

    return successResponse(
      "Agent Settings Retrieved Successfully", {
      settings,
      giveaway,
      questions: combinedQuestions,
    });

  } catch (error) {
    console.error('Error fetching settings:', error);
    return errorResponse("Internal server error. Please try again later.");
  }
}
