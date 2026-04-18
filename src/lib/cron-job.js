import cron from 'node-cron';
import { db } from '@/lib/db';
import { agentSettings, leads, listings, users } from '@/lib/db/schema';
import { eq, and, sql, lte, gt } from 'drizzle-orm';
import { EMAIL_SEQUENCE } from './email-sequence';
import { sendSequenceEmail } from './email-templates/follow-up';

const activateOpenHouses = async () => {
  console.log('Running cron job: activateOpenHouses');
  try {
    const now = new Date();
    
    const listingsToActivate = await db
      .select({ id: listings.id })
      .from(listings)
      .where(and(
        eq(listings.status, 'open-house'),
        eq(listings.openHouseStatus, 'inactive'),
        lte(listings.openHouseStartTime, now), 
        gt(listings.openHouseEndTime, now)   
      ));

    if (listingsToActivate.length > 0) {
      for (const listing of listingsToActivate) {
        await db
          .update(listings)
          .set({ openHouseStatus: 'active' })
          .where(eq(listings.id, listing.id));
      }
      console.log(`Activated ${listingsToActivate.length} open houses`);
    } else {
      console.log('No inactive open houses to activate.');
    }
  } catch (error) {
    console.error('Error in activateOpenHouses cron job:', error);
  }
};

const closeOpenHouses = async () => {
  console.log('Running cron job: closeOpenHouses');
  try {
    const now = new Date();
    
    const listingsToClose = await db
      .select({ id: listings.id })
      .from(listings)
      .where(and(
        eq(listings.status, 'open-house'),
        eq(listings.openHouseStatus, 'active'),
        lte(listings.openHouseEndTime, now)
      ));

    if (listingsToClose.length > 0) {
      for (const listing of listingsToClose) {
        await db
          .update(listings)
          .set({ openHouseStatus: 'closed' })
          .where(eq(listings.id, listing.id));
      }
      console.log(`Closed ${listingsToClose.length} open houses`);
    } else {
      console.log('No active open houses to close.');
    }
  } catch (error) {
    console.error('Error in closeOpenHouses cron job:', error);
  }
};

const sendWeeklyEmails = async () => {
  console.log('Running weekly batch email job...');
  try {
    const eligibleLeads = await db
      .select({
        leadId: leads.id,
        guestName: leads.guestName,
        guestEmail: leads.guestEmail,
        sequenceIndex: leads.emailSequenceIndex,
        agentEmail: users.email,
        agentFirstName: users.firstName,
        agentLastName: users.lastName,
        agentSignature: agentSettings.signatureS3Key,
        lenderSignature: agentSettings.lenderSignatureS3Key,
      })
      .from(leads)
      .innerJoin(listings, eq(leads.listingId, listings.id))
      .innerJoin(users, eq(listings.agentId, users.id))
      .innerJoin(agentSettings, eq(users.id, agentSettings.agentId))
      .where(and(
        eq(agentSettings.enableEmailFollowUp, true),
        eq(listings.enableEmailFollowUp, true)
      ));

    if (eligibleLeads.length === 0) {
      console.log('No leads found for weekly emails.');
      return;
    }

    console.log(`Sending weekly emails to ${eligibleLeads.length} leads...`);

    for (const lead of eligibleLeads) {
      let index = lead.sequenceIndex || 0;
      
      if (index >= EMAIL_SEQUENCE.length) {
        index = 0; 
      }

      const emailContent = EMAIL_SEQUENCE[index];
      const agentName = `${lead.agentFirstName} ${lead.agentLastName}`;

      const success = await sendSequenceEmail({
        toEmail: lead.guestEmail,
        guestName: lead.guestName,
        agentName: agentName,
        agentEmail: lead.agentEmail,
        agentSignature: lead.agentSignature,
        lenderSignature: lead.lenderSignature,
        subject: emailContent.subject,
        bodyText: emailContent.body,
        ctaText: emailContent.cta
      });

      if (success) {
        await db.update(leads)
          .set({
            emailSequenceIndex: index + 1,
          })
          .where(eq(leads.id, lead.leadId));
      }
    }
    console.log(`Weekly batch complete.`);

  } catch (error) {
    console.error('Error in sendWeeklyEmails cron job:', error);
  }
};


if (!global._cronInitialized) {
  global._cronInitialized = true;
    cron.schedule('* * * * *', activateOpenHouses);
  cron.schedule('* * * * *', closeOpenHouses);
  cron.schedule('0 9 * * 1', sendWeeklyEmails);
  console.log("Cron jobs initialized: OpenHouse (1m), WeeklyEmails (Mondays 9AM)");
}