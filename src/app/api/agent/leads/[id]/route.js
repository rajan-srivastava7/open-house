import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { leads, listings, leadAnswers, openHouseQuestions, questions, agentNotes } from '@/lib/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { getAgentId } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/response.handle';

export async function GET(request, { params }) {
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

        const lead = await db.query.leads.findFirst({
            where: eq(leads.id, leadId),
            with: {
                listing: true,
                answers: {
                    with: {
                        openHouseQuestion: {
                            with: { 
                                question: true 
                            },
                        },
                    },
                },
                notes: true,
            },
        });

        if (!lead) return errorResponse('Lead not found.', 404);

        if (lead.listing?.agentId !== agentId) {
            return errorResponse('Forbidden: You do not have access to this lead.', 403);
        }

        const answers = lead.answers.map(a => ({
            questionText: a.openHouseQuestion?.question?.questionText || null,
            answer: a.answer,
        }));

        const notes = lead.notes
            .sort((a, b) => b.createdAt - a.createdAt)
            .map(n => ({
                id: n.id,
                noteText: n.noteText,
                createdAt: n.createdAt,
            }));

        return successResponse('Lead details retrieved', {
            lead: {
                id: lead.id,
                guestName: lead.guestName,
                guestEmail: lead.guestEmail,
                guestPhone: lead.guestPhone,
                hasAgent: lead.hasAgent,
                createdAt: lead.createdAt,
            },
            answers,
            notes,
        });
    } catch (error) {
        console.error(`Error fetching lead ${params.id}:`, error);
        return errorResponse(`Internal server error: ${error.message}`, 500);
    }
}

export async function DELETE(request, { params }) {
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

        const [leadData] = await db
            .select({ listingAgentId: listings.agentId })
            .from(leads)
            .leftJoin(listings, eq(leads.listingId, listings.id))
            .where(eq(leads.id, leadId));

        if (!leadData) 
            return errorResponse('Lead not found.', 404);
        if (leadData.listingAgentId !== agentId) 
            return errorResponse('Forbidden.', 403);

        await db.delete(leads).where(eq(leads.id, leadId));

        return successResponse('Lead deleted successfully', { deletedId: leadId });

    } catch (error) {
        console.error(`Error deleting lead ${params.id}:`, error);
        return errorResponse(`Internal server error: ${error.message}`, 500);
    }
}