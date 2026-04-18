import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { agentNotes, leads, listings } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { getAgentId } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/response.handle';

export async function POST(request, { params }) {
    try {
        const agentIdHeader = request.headers.get('x-user-id');
        const agentId = parseInt(agentIdHeader, 10);
        if (!agentId) {
            return new errorResponse('Unauthorized', 401);
        }

        const resolvedParams = await params;
        const leadId = parseInt(resolvedParams.id, 10);
        if (isNaN(leadId)) {
            return errorResponse('Invalid lead ID.', 400);
        }

        const { noteText } = await request.json();
        if (!noteText) return errorResponse('Note text is required.', 400);

        const [leadData] = await db
            .select({ listingAgentId: listings.agentId })
            .from(leads)
            .leftJoin(listings, eq(leads.listingId, listings.id))
            .where(eq(leads.id, leadId));

        if (!leadData) return errorResponse('Lead not found.', 404);
        if (leadData.listingAgentId !== agentId) return errorResponse('Forbidden.', 403);

        const [newNote] = await db
            .insert(agentNotes)
            .values({
                leadId,
                agentId,
                noteText,
            })
            .returning();

        return successResponse('Note added successfully', newNote);

    } catch (error) {
        console.error(`Error adding note to lead ${params.id}:`, error);
        return errorResponse(`Internal server error: ${error.message}`, 500);
    }
}