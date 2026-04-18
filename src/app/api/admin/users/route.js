import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { users, listings } from '@/lib/db/schema';
import { eq, and, or, ilike, asc, desc, SQL, count, sql, ne } from 'drizzle-orm';
import { getAgentId, getUserRole } from '@/lib/auth'; 
import { errorResponse, successResponse } from '@/lib/response.handle';

export async function GET(request) {
  try {
    const { searchParams } = request.nextUrl;
    const page = parseInt(searchParams.get('page') || '1', 10);
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status'); 
    const limit = 10;
    const offset = (page - 1) * limit;

    const openHouseCountSubquery = db
      .select({
        agentId: listings.agentId,
        openHouseCount: count(listings.id).as('open_house_count'),
      })
      .from(listings)
      .where(eq(listings.status, 'open-house'))
      .groupBy(listings.agentId)
      .as('ohc');

    const conditions = [
      eq(users.role, 'agent'),
    ];

    if (status === 'true') {
      conditions.push(eq(users.isActive, true));
    } else if (status === 'false') {
      conditions.push(eq(users.isActive, false));
    }

    if (search) {
      conditions.push(
        or(
          ilike(users.firstName, `%${search}%`),
          ilike(users.lastName, `%${search}%`),
          ilike(users.email, `%${search}%`)
        )
      );
    }

    const agentList = await db
      .select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        status: users.isActive,
        openHouses: openHouseCountSubquery.openHouseCount ?? 0
      })
      .from(users)
      .leftJoin(openHouseCountSubquery, eq(users.id, openHouseCountSubquery.agentId))
      .where(and(...conditions))
      .orderBy(asc(users.firstName)) 
      .limit(limit)
      .offset(offset);

    return successResponse("Agents retrieved successfully", agentList);

  } catch (error) {
    console.error('Error fetching agents:', error);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}