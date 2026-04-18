import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { users, userSubscriptions, plans } from '@/lib/db/schema';
import { eq, and, count } from 'drizzle-orm';
import { getAgentId } from '@/lib/auth'; // Ensure this helper exists
import { errorResponse, successResponse } from '@/lib/response.handle';
import bcrypt from 'bcryptjs'; // Ensure bcryptjs is installed: npm install bcryptjs

export async function POST(request) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const parentAgentId = parseInt(agentIdHeader, 10);
    if (!parentAgentId) {
        return new errorResponse('Unauthorized', 401);
    }

    const body = await request.json();
    const { firstName, lastName, email, phone, password } = body;

    // Validation
    if (!firstName || !lastName || !email || !password) {
      return errorResponse('Missing required fields.', 400);
    }

    // 1. Fetch Parent User & Subscription
    // We need to check if they are a Team Owner and check their limits.
    const parentData = await db.query.users.findFirst({
      where: eq(users.id, parentAgentId),
      with: {
        subscription: true 
      }
    });

    if (!parentData || !parentData.isTeamOwner) {
      return errorResponse('Only Team Owners can add new agents.', 403);
    }

    const subscription = parentData.subscription;
    if (!subscription || subscription.status !== 'active') {
      return errorResponse('Active team subscription required.', 403);
    }

    const [currentAgents] = await db
      .select({ count: count() })
      .from(users)
      .where(eq(users.parentUserId, parentAgentId));

    if (currentAgents.count >= subscription.maxAgentsAllowed) {
      return errorResponse('Agent limit reached. Please purchase an "Additional Agent" add-on.', 403);
    }

    const existingUser = await db.query.users.findFirst({
      where: eq(users.email, email),
    });
    if (existingUser) {
      return errorResponse('An account with this email already exists.', 409);
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [newAgent] = await db.insert(users).values({
      email,
      firstName,
      lastName,
      password: hashedPassword,
      phone,
      role: 'agent',
      isActive: true,
      parentUserId: parentAgentId, 
      isTeamOwner: false, 
      emailVerified: true,
      subscriptionId: subscription.id,
    }).returning();

    return successResponse("Agent created successfully", { agentId: newAgent.id });

  } catch (error) {
    console.error('Error creating agent:', error);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}