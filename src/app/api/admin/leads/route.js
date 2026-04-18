import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { leads } from '@/lib/db/schema';
import { desc } from 'drizzle-orm';
import { getAgentId, getUserRole } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/response.handle';

export async function GET(request) {
  try {
    const recentLeads = await db
      .select({
        name: leads.guestName,
        email: leads.guestEmail,
        createdAt: leads.createdAt,
      })
      .from(leads)
      .orderBy(desc(leads.createdAt))
      .limit(4);

    return successResponse("Recent leads retrieved", recentLeads);

  } catch (error)
 {
    console.error('Error fetching dashboard leads:', error);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}