import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { leads, listings } from '@/lib/db/schema';
import { eq, and, or, ilike, asc, desc, SQL, inArray } from 'drizzle-orm';
import { getAgentId } from '@/lib/auth';

function convertToCSV(data) {
    if (data.length === 0) return "";
    const headers = Object.keys(data[0]).join(',');
    const rows = data.map(row =>
        Object.values(row).map(value => {
            let strValue = String(value).replace(/"/g, '""');
            if (strValue.includes(',') || strValue.includes('\n')) {
                strValue = `"${strValue}"`;
            }
            return strValue;
        }).join(',')
    );
    return [headers, ...rows].join('\n');
}

export async function GET(request) {
    try {
        const agentIdHeader = request.headers.get('x-user-id');
        const agentId = parseInt(agentIdHeader, 10);
        if (!agentId) {
            return new errorResponse('Unauthorized', 401);
        }

        const { searchParams } = request.nextUrl;
        const search = searchParams.get('search') || '';
        const sortBy = searchParams.get('sortBy') || 'createdAt_desc';
        const hasAgentFilter = searchParams.get('hasAgent');

        const conditions = [eq(listings.agentId, agentId)];
        if (hasAgentFilter === 'true') conditions.push(eq(leads.hasAgent, true));
        if (hasAgentFilter === 'false') conditions.push(eq(leads.hasAgent, false));
        if (search) {
            conditions.push(or(
                ilike(leads.guestName, `%${search}%`),
                ilike(leads.guestEmail, `%${search}%`),
                ilike(listings.address, `%${search}%`)
            ));
        }

        let orderBy;
        switch (sortBy) {
            case 'name_asc': orderBy = asc(leads.guestName); break;
            default: orderBy = desc(leads.createdAt); break;
        }

        const allLeads = await db
            .select({
                Name: leads.guestName,
                Phone: leads.guestPhone,
                Email: leads.guestEmail,
                HasAgent: leads.hasAgent,
                Date: leads.createdAt,
                Property: listings.address,
            })
            .from(leads)
            .leftJoin(listings, eq(leads.listingId, listings.id))
            .where(and(...conditions))
            .orderBy(orderBy);

        const csvData = convertToCSV(allLeads);

        return new NextResponse(csvData, {
            status: 200,
            headers: {
                'Content-Type': 'text/csv',
                'Content-Disposition': `attachment; filename="leads_export_${new Date().toISOString().split('T')[0]}.csv"`,
            },
        });

    } catch (error) {
        console.error('Error exporting leads:', error);
        return new NextResponse(`Internal server error: ${error.message}`, { status: 500 });
    }
}

export async function POST(request) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const body = await request.json();
    const { leadIds } = body;

    if (!leadIds || leadIds.length === 0) {
      return new NextResponse('No leads selected.', { status: 400 });
    }

    const selectedLeads = await db
      .select({
        Name: leads.guestName,
        Phone: leads.guestPhone,
        Email: leads.guestEmail,
        HasAgent: leads.hasAgent,
        Date: leads.createdAt,
        Property: listings.address,
      })
      .from(leads)
      .leftJoin(listings, eq(leads.listingId, listings.id))
      .where(and(inArray(leads.id, leadIds), eq(listings.agentId, agentId)));

    const csvData = convertToCSV(selectedLeads);

    return new NextResponse(csvData, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="selected_leads_${new Date()
          .toISOString()
          .split('T')[0]}.csv"`,
      },
    });
  } catch (error) {
    console.error('Error exporting selected leads:', error);
    return new NextResponse(`Internal server error: ${error.message}`, {
      status: 500,
    });
  }
}