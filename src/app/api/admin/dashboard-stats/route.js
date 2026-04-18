import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { users, leads, listings } from '@/lib/db/schema';
import { eq, count } from 'drizzle-orm';
import { getAgentId, getUserRole } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/response.handle';

export async function GET(request) {
  try {

    const [agentCountResult, leadCountResult, listingCountResult] = await Promise.all([
      db.select({ count: count() }).from(users).where(eq(users.role, 'agent')),
      db.select({ count: count() }).from(leads),
      db.select({ count: count() }).from(listings),
    ]);

    const stats = {
      totalagents: agentCountResult[0]?.count || 0,
      totalleads: leadCountResult[0]?.count || 0,
      totallistings: listingCountResult[0]?.count || 0,
    };

    return successResponse('Dashboard stats retrieved', stats);

  } catch (error) {
    console.error('Error fetching admin stats:', error);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}