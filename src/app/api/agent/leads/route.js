import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { leads, listings, listingImages } from '@/lib/db/schema'; // Import schemas
import { eq, and, or, ilike, asc, desc, inArray, SQL } from 'drizzle-orm';
import { errorResponse, successResponse } from '@/lib/response.handle';
import { getS3Url } from '@/lib/s3-utils';

export async function GET(request) {
  try {
        const agentIdHeader = request.headers.get('x-user-id');
        const agentId = parseInt(agentIdHeader, 10);
        if (!agentId) {
            return new errorResponse('Unauthorized', 401);
        }

    const { searchParams } = request.nextUrl;
    const page = parseInt(searchParams.get('page') || '1', 10);
    const search = searchParams.get('search') || '';
    const sortBy = searchParams.get('sortBy') || 'createdAt_desc';
    const hasAgentFilter = searchParams.get('hasAgent');
    const limit = 10;
    const offset = (page - 1) * limit;

    // 1. Filter Logic
    const conditions = [];

    // A. Agent Filter: Only show leads for listings owned by this agent
    // We use a subquery here because db.query starts from 'leads'
    const agentListingsSubquery = db
        .select({ id: listings.id })
        .from(listings)
        .where(eq(listings.agentId, agentId));
    
    conditions.push(inArray(leads.listingId, agentListingsSubquery));

    // B. Has Agent Filter
    if (hasAgentFilter === 'true') conditions.push(eq(leads.hasAgent, true));
    if (hasAgentFilter === 'false') conditions.push(eq(leads.hasAgent, false));

    // C. Search Filter (Name or Email)
    // Note: db.query makes searching joined tables (like listing address) harder. 
    // We focus on Lead fields here for performance and simplicity with db.query.
    if (search) {
      conditions.push(
        or(
          ilike(leads.guestName, `%${search}%`),
          ilike(leads.guestEmail, `%${search}%`),
          ilike(leads.guestPhone, `%${search}%`)
        )
      );
    }

    // 2. Sorting Logic
    let orderBy;
    switch (sortBy) {
      case 'name_asc':
        orderBy = asc(leads.guestName);
        break;
      default:
        orderBy = desc(leads.createdAt);
        break;
    }

    // 3. Execute Query using db.query
    const leadsData = await db.query.leads.findMany({
      where: and(...conditions),
      orderBy: [orderBy],
      limit: limit,
      offset: offset,
      // Join related tables
      with: {
        listing: {
          columns: {
            address: true,
          },
          with: {
            images: {
              limit: 1,
              columns: { s3Key: true },
            }
          }
        }
      }
    });

    // 4. Flatten/Format Data for Frontend
    // We keep schema names (guestName) but process the image URL
    const processedLeads = leadsData.map(lead => ({
      id: lead.id,
      guestName: lead.guestName,
      guestEmail: lead.guestEmail,
      guestPhone: lead.guestPhone,
      hasAgent: lead.hasAgent,
      createdAt: lead.createdAt,
      listingAddress: lead.listing?.address,
      // Safely access the nested image key and convert to URL
      listingImage: lead.listing?.images?.[0]?.s3Key 
        ? getS3Url(lead.listing.images[0].s3Key) 
        : null
    }));

    return successResponse("Leads retrieved successfully", processedLeads);

  } catch (error) {
    console.error('Error fetching leads:', error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return errorResponse(`Internal server error: ${errorMessage}`, 500);
  }
}