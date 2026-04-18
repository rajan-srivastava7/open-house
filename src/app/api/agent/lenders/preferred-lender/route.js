// app/api/agent/preferred-lender/route.ts
import { db } from '@/lib/db';
import { lenders } from '@/lib/db/schema';
import { successResponse, errorResponse, unauthorizeResponse } from '@/lib/response.handle';
import { getS3Url } from '@/lib/s3-utils';
import { and, eq } from 'drizzle-orm';
import { headers } from 'next/headers';

export async function GET(request) {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
        return new errorResponse('Unauthorized', 401);
    }
    try {
        const [lender] = await db
            .select()
            .from(lenders)
            .where(
                and(
                    eq(lenders.agentId, agentId),
                    eq(lenders.preferred, true)
                )
            )
            .limit(1);

        if (!lender) return successResponse("No preferred lender found", null);

        const formattedLender = {
            ...lender,
            imageS3Key: lender.imageS3Key ? getS3Url(lender.imageS3Key) : null,
        };

        return successResponse("Preferred lender fetched successfully", formattedLender);
    } catch (err) {
        console.error(err);
        return errorResponse("Failed to fetch preferred lender");
    }
}
