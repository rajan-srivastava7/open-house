import { db } from '@/lib/db';
import { questions, agentSettings, agentQuestionPreferences, giveaways } from '@/lib/db/schema';
import { eq, and, or, isNull } from 'drizzle-orm';
import { errorResponse, successResponse } from '@/lib/response.handle';

export async function PUT(request) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return new errorResponse('Unauthorized', 401);
    }
    const body = await request.json();

    const [updatedSettings] = await db
      .update(agentSettings)
      .set(body)
      .where(eq(agentSettings.agentId, agentId))
      .returning();

    return successResponse("Settings Updated", updatedSettings);
  } catch (error) {
    console.error('Error updating settings:', error);
    return errorResponse("Internal server error. Please try again later.");
  }
}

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

    return successResponse("Email settings retrieved", {
      settings,
    });

  } catch (error) {
    console.error('Error fetching email settings:', error);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}