// Each use case belongs to an existing service so enquiries keep their form selection.
export const cases = [
  {
    slug: 'ai-lead-qualification', parent: 'ai-automation',
    name: 'AI Lead Qualification', title: 'AI Lead Qualification & Follow-Up Services',
    intro: 'Ostendic builds AI automations that read sales enquiries, flag missing details and route each lead to the right person with a draft reply.',
    details: [
      { heading: 'Which enquiries need a call today?', paragraphs: [
        'A sales inbox mixes quote requests, support questions and early research. We work with your sales team to define what makes a lead ready for a call. That might depend on location, order size, service type or a deadline.',
        'The AI extracts what the buyer actually said. Your rules decide who gets the lead. If a detail is missing, the workflow can ask for it instead of assigning a low score.'
      ] },
      { heading: 'A quote request with a missing detail', paragraphs: [
        'Imagine a buyer writes, “We need installation for three offices by June. Can you quote?” The message gives the scope and deadline. It leaves out the locations.'
      ], points: [
        'Record three offices and the requested date against the enquiry.',
        'Draft one question asking which cities the offices are in.',
        'Once the buyer replies, route the request to the right sales territory and stop the reminder.'
      ] },
      { heading: 'How we test the qualification rules', paragraphs: [
        'Choose a sample of past enquiries, including ones your team nearly missed. Have a salesperson classify them first. Compare the results with the workflow and review every promising lead it would have overlooked.',
        'For a quote, share your lead sources, the fields your team needs and a few anonymised examples of good and poor fits.'
      ] }
    ]
  },
  {
    slug: 'whatsapp-ai-automation', parent: 'ai-automation',
    name: 'WhatsApp AI Automation', title: 'WhatsApp AI Automation for Customer Enquiries',
    intro: 'Connect WhatsApp Business to your inbox or CRM. We build workflows that draft answers from approved information and hand complex enquiries to your team.',
    details: [
      { heading: 'One conversation, one owner', paragraphs: [
        'A customer asks about delivery, sends a product code in a second message and then adds a postcode. Three messages can easily turn into three separate tasks. We design the workflow around the conversation so the next person sees the full request.',
        'We first check which connections your WhatsApp Business setup supports. If your team needs to approve each response, we can start with drafts in a shared queue.'
      ] },
      { heading: 'Can you deliver this by Friday?', paragraphs: [
        'A delivery policy can tell a customer the usual lead time. Promising a date requires current stock and delivery information. We separate the two questions before writing a reply.'
      ], points: [
        'Match the product code to the catalogue and check the service area.',
        'Use a confirmed delivery estimate only when the connected system provides one.',
        'Send exceptions to a named teammate with the product, postcode and requested date. Pause automated replies during handover.'
      ] },
      { heading: 'What to bring to a scoping call', paragraphs: [
        'Bring your most common questions, the sources staff use to answer them and examples of conversations that needed a manager. We will map which answers can go out automatically and which should stay with staff.',
        'A useful pilot tracks repeat questions, incorrect answers and conversations still waiting for a person at the end of each shift.'
      ] }
    ]
  },
  {
    slug: 'ai-receptionist', parent: 'ai-agent-development',
    name: 'AI Receptionist', title: 'AI Receptionist & Voice Agent Development',
    intro: 'We build AI voice agents that answer incoming calls, handle routine questions and pass callback requests to your team with the details callers already gave.',
    details: [
      { heading: 'What happens after the last person leaves?', paragraphs: [
        'An after-hours caller may need opening times, a new booking or a person who knows an existing job. We map the first question your receptionist would ask and what each answer should trigger.',
        'Start with overflow calls or one branch. We check your phone setup, opening hours, staff availability and transfer options before agreeing what the agent can handle.'
      ] },
      { heading: 'A caller changes their request', paragraphs: [
        'For example, a caller asks for a price and then says they already have a quote and want to change the job. The voice agent should stop the new enquiry process and offer a handover.'
      ], points: [
        'Confirm the callback number and preferred time, reading the digits back.',
        'Transfer the call when a colleague is available. If the transfer fails, create a callback task.',
        'Include the requested change and anything still unclear so the caller can pick up where they left off.'
      ] },
      { heading: 'Listen to the difficult calls first', paragraphs: [
        'During testing, interrupt the agent, correct a name, call from a noisy room and ask for a person. Check the resulting notes and try a transfer when nobody answers.',
        'For an estimate, bring your typical call volume, peak times, current phone provider and a list of requests that must always reach staff.'
      ] }
    ]
  },
  {
    slug: 'appointment-booking-automation', parent: 'ai-agent-development',
    name: 'Appointment Booking Automation', title: 'Appointment Booking Automation for Chat & Voice',
    intro: 'Ostendic connects AI booking agents to your calendar so customers can find a time, reschedule appointments and receive confirmation by chat or voice.',
    details: [
      { heading: 'When a scheduling link falls short', paragraphs: [
        'A booking link works well for one service with a fixed duration. A conversation helps when the customer needs to choose a service, check a location or match an appointment to a particular member of staff.',
        'We map appointment lengths, travel buffers, staff calendars and cancellation rules. Your calendar remains the source of availability.'
      ] },
      { heading: 'Two customers want the same slot', paragraphs: [
        'Suppose a customer asks for a Tuesday morning visit. While they consider the options, a colleague books the first slot by phone. The booking workflow needs to catch that change.'
      ], points: [
        'Check the selected time again before saving the appointment.',
        'Offer the remaining times if the first choice has gone.',
        'Send confirmation only after the calendar records the booking. Route uncertain results to staff for review.'
      ] },
      { heading: 'Rescheduling and reminders', paragraphs: [
        'When an appointment moves, old reminders need to stop. We test the calendar, customer message and staff schedule together, including late cancellations and requests outside your normal booking window.',
        'Bring your booking tool, appointment types and one awkward rescheduling example. We can then assess whether a calendar integration alone will do the job or a conversational agent would help.'
      ] }
    ]
  },
  {
    slug: 'crm-automation', parent: 'workflow-automation',
    name: 'CRM Automation', title: 'CRM Automation & Workflow Integration Services',
    intro: 'We connect forms, inboxes and spreadsheets to your CRM. Automate lead assignment, record updates and follow-up tasks while keeping duplicate entries in check.',
    details: [
      { heading: 'Who owns each field?', paragraphs: [
        'A website form may contain a new phone number while the CRM holds a verified account contact. Replacing one with the other can erase useful information. We map which system can update each field and what happens when sources disagree.',
        'For structured forms, simple rules often cover the job. We add AI where someone would otherwise need to read an email or interpret a free-text request.'
      ] },
      { heading: 'A returning customer submits a second form', paragraphs: [
        'A second submission could be a retry, a correction or a new opportunity. Treating every matching email as a duplicate would lose genuine work.'
      ], points: [
        'Recognise a repeated submission by its original reference.',
        'Attach a fresh enquiry to the existing customer when the match is clear. Keep the earlier opportunity intact.',
        'Flag conflicting matches for review and notify the record owner when a follow-up is due.'
      ] },
      { heading: 'How we check the sync', paragraphs: [
        'We compare a sample of source submissions with the resulting CRM records. Each submission should have a destination or a visible reason why it needs attention. We also test recovery after a connection fails.',
        'For a scoped proposal, bring your CRM name, lead sources, a list of required fields and the rules your team uses to assign accounts.'
      ] }
    ]
  }
].map(item => ({ ...item, path: '/services/' + item.slug }));
