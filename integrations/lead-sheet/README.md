# Ostendic enquiry pilot

The existing website form continues to save enquiries through its current admin inbox. This integration reads new records through a private endpoint and copies them into a private Google Sheet. Apps Script prepares an acknowledgment and two follow-up drafts. Harsh sends each email after review and records when it was sent. The second message becomes due two days after the first was recorded and the third three days after the second.

## Connect the pilot

1. In Vercel, confirm the existing enquiry store is configured. Set **OSTENDIC_LEAD_SHEET_TOKEN** to a unique random secret of at least 32 characters. Set **OSTENDIC_LEAD_SHEET_START_AT** to the start of the pilot in UTC ISO 8601 format. Keep the Sheet and its script restricted to authorised staff.
2. Deploy the website branch. The feed URL is the site origin followed by **/api/leadfeed**. The feed only accepts the secret in an Authorization header. Keep it in Vercel and Google Script Properties.
3. Open a blank private Google Sheet. Under Extensions → Apps Script, paste **Code.gs**. Under Project Settings → Script Properties, set **LEAD_FEED_URL** to the feed URL and **LEAD_FEED_TOKEN** to the matching secret. Save and run **setupOstendicSheet**. Run **syncOstendicEnquiries** and approve the Google permissions as the Sheet owner. Run **enableOstendicSync** after the manual sync succeeds.
4. Use a designated test enquiry first from /contact?utm_source=ostendic-test. Test enquiries remain visible for checks and are excluded from the Results tab. Check that it appears once, the initial draft is prepared, and the source and campaign are recorded. Record a reply using the Ostendic menu and check that the scheduled drafts disappear. Use the Results tab to track the pilot.
5. Promote the live B2B automation page in your own conversations. Send prospects a tagged link directly to the contact form, such as **/contact?utm_source=linkedin&utm_campaign=b2b-automation-pilot**. Use separate source values for referral and agency conversations. The form keeps those two campaign values in the enquiry record.

## Daily operation

- Select a row in Ostendic Enquiries and use the Ostendic menu to record an actual send, reply, booking, deal outcome or opt-out. Replies and outcomes recorded here pause the sequence immediately. An admin inbox status of Replied or In progress pauses the sequence as a sales takeover and is not counted as a prospect reply.
- The sheet creates email drafts for review. When a prospect replies to the mailbox, record the reply in the Sheet before sending another draft.
- The Results tab tracks captured enquiries, first emails recorded as sent, replies, bookings, wins and median first response time. The tracked start date is the date set in Vercel. Use real results from tagged enquiries in the offer. Keep test enquiries out of reported results.
- The feed reads the latest 1,000 records in the current admin store. If the Results tab flags this window during the pilot, review the feed range before relying on the totals. Delete a record from the private Sheet as well as the admin inbox if handling a removal request.

## Verification

Run **node integrations/lead-sheet/check.mjs**. The checks use sample enquiries and a stubbed Redis response. After the Google connection is authorised, verify a test submission through the actual site and Sheet before sending prospects there.

## Offer draft for after the internal pilot

**B2B Enquiry Follow-Up Setup · ₹15,000 one time**

We connect one existing enquiry source to your Google Sheet or CRM, write an
acknowledgment and two follow-ups, and set up a queue your sales team can review.
You get testing, a walkthrough, and a way to track response times and outcomes.
Any paid software or AI usage is scoped and billed separately.

When Ostendic has completed the pilot, add the observation period and the actual
number of enquiries, median time to first reply, and booked calls. Record what
was measured and credit the traffic source separately from the follow-up.
