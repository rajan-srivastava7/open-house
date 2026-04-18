import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { leads } from '@/lib/db/schema';
import { desc, ilike, or } from 'drizzle-orm';
import { errorResponse, successResponse } from '@/lib/response.handle';

export async function GET(request) {
  try {
    const { searchParams } = request.nextUrl;
    const page = parseInt(searchParams.get('page') || '1', 10);
    const search = searchParams.get('search') || '';
    const limit = 10;
    const offset = (page - 1) * limit;

    const conditions = [];
    if (search) {
      conditions.push(
        or(
          ilike(leads.guestName, `%${search}%`),
          ilike(leads.guestEmail, `%${search}%`)
        )
      );
    }

    const leadsData = await db.query.leads.findMany({
      where: conditions.length > 0 ? conditions[0] : undefined,
      orderBy: [desc(leads.createdAt)],
      limit: limit,
      offset: offset,
      columns: {
        id: true,
        guestName: true,
        guestEmail: true,
        guestPhone: true,
      }
    });

    const processedLeads = leadsData.map(lead => ({
      id: lead.id,
      name: lead.guestName,
      email: lead.guestEmail,
      phone: lead.guestPhone,
      img: null, // Leads usually don't have avatars
      type: 'lead'
    }));

    return successResponse("Leads retrieved", processedLeads);
  } catch (error) {
    return errorResponse(error.message, 500);
  }
}