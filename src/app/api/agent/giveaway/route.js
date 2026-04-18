import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { giveaways } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { errorResponse, successResponse } from '@/lib/response.handle';

export async function PUT(request) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return new errorResponse('Unauthorized', 401);
    }
    const { giveawayText } = await request.json();

    const [updatedGiveaway] = await db
      .update(giveaways)
      .set({ giveawayText })
      .where(eq(giveaways.agentId, agentId))
      .returning();

    return successResponse("Giveaway Text upadated successfully", updatedGiveaway);
  } catch (error) {
    console.error('Error updating giveaway text:', error);
    return new errorResponse('Internal server error. Please Try again later.');
  }
}