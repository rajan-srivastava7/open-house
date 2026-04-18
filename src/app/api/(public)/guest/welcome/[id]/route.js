import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { users, agentVideos, lenders } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { successResponse, errorResponse } from '@/lib/response.handle';
import { getS3Url } from '@/lib/s3-utils';

export async function GET(request, { params }) {
    try {
        const resolvedParams = await params;
        const agentId = parseInt(resolvedParams.id, 10);
        if (isNaN(agentId))
            return errorResponse('Invalid Agent ID', 400);

        const agentData = await db.query.users.findFirst({
            where: eq(users.id, agentId),
            columns: {
                firstName: true,
                lastName: true,
                email: true,
                phone: true,
                headshotS3Key: true,
            },
            with: {
                videos: {
                    where: eq(agentVideos.status, 'hero'),
                    limit: 1,
                    columns: {
                        s3Key: true
                    }
                },
                lenders: {
                    where: eq(lenders.preferred, true),
                    limit: 1,
                    columns: {
                        name: true,
                        email: true,
                        phone: true,
                        imageS3Key: true,
                        preApprovalLink: true,
                    }
                }
            }
        });

        if (!agentData) {
            return errorResponse('Agent not found', 404);
        }

        const heroVideo = agentData.videos[0];
        const preferredLender = agentData.lenders[0];

        const responseData = {
            agent: {
                name: `${agentData.firstName} ${agentData.lastName}`,
                title: "Real Estate Agent",
                brokerage: agentData.brokerage,
                phone: agentData.phone || "",
                email: agentData.email,
                image: agentData.headshotS3Key ? getS3Url(agentData.headshotS3Key) : null,
            },

            videoUrl: heroVideo ? getS3Url(heroVideo.s3Key) : null,

            lender: preferredLender ? {
                name: preferredLender.name,
                title: "Preferred Lender",
                phone: preferredLender.phone,
                email: preferredLender.email,
                image: preferredLender.imageS3Key ? getS3Url(preferredLender.imageS3Key) : null,
                preApprovalLink: preferredLender.preApprovalLink
            } : null,
        };

        return successResponse("Welcome data retrieved", responseData);

    } catch (error) {
        console.error(`Error fetching welcome data for agent ${params.id}:`, error);
        return errorResponse(`Internal server error: ${error.message}`, 500);
    }
}