/** Demo tickets for new email intake and auto-merge: one per thing an agent can see on a ticket. */
import type { ReactNode } from 'react';
import type { EmailThreadItem, TicketRowData } from './ticketsDemo';

const CUSTOMER = { senderName: 'Meera Shah', senderEmail: 'meera.shah@example.com' };
const REGULATOR = 'complaints@finance-ombudsman.example';

const paragraphs = (...lines: string[]): ReactNode => lines.map((line) => <p key={line}>{line}</p>);

export const EMAIL_FEATURE_TICKETS: TicketRowData[] = [
  { id: 't-15', ticketId: '100245', channel: 'email', user: 'Meera Shah', subject: 'Claim 55120 still pending', inbox: 'Northstar Insurance', timestamp: '1 day ago', message: 'Is there any news on claim 55120?', assignee: 'Jane', tags: [] },
  { id: 't-16', ticketId: '100246', channel: 'email', user: 'Meera Shah', subject: 'Status of claim 55120?', inbox: 'Summit Cycles', timestamp: '1 day ago', message: 'Any update on the documents I sent?', status: 'Closed', mergedInto: 't-15', tags: [] },
  { id: 't-17', ticketId: '100247', channel: 'email', user: 'Arjun Das', subject: 'Complaint reference 7781', inbox: 'Northstar Insurance', timestamp: '1 day ago', message: 'I am copying the ombudsman on this complaint.', assignee: 'Marcus', unreadCount: 1, tags: ['regulator'], agentOnly: true },
  { id: 't-18', ticketId: '100248', channel: 'email', user: 'Meera Shah', subject: 'Documents for my claim', inbox: 'Wildflower Skincare', timestamp: '1 day ago', message: 'Do you need the hospital bill again?', assignee: 'Jane', tags: ['possible-duplicate'] },
  { id: 't-19', ticketId: '100249', channel: 'email', user: 'Dev Malhotra', subject: 'Re: Policy copy', inbox: 'Northstar Insurance', timestamp: '2 days ago', message: 'The policy copy still has my old address.', assignee: 'Marcus', tags: [], receivedVia: ['Northstar Insurance', 'Aurora Botanicals CS', 'Summit Cycles'] },
  { id: 't-20', ticketId: '100212', channel: 'email', user: 'Dev Malhotra', subject: 'Policy copy', inbox: 'Northstar Insurance', timestamp: '3 weeks ago', message: 'Here is your policy copy.', assignee: 'Marcus', status: 'Closed', tags: [] },
];

export const EMAIL_FEATURE_THREADS: Record<string, EmailThreadItem[]> = {
  't-15': [
    {
      id: 'e-1',
      ...CUSTOMER,
      date: 'Sep 14, 2026, 10:12 AM',
      preview: 'I filed claim 55120 two weeks ago and it still says pending.',
      body: paragraphs('Hi,', 'I filed claim 55120 two weeks ago and it still says pending. Can you tell me what is missing?', 'Meera'),
      defaultExpanded: false,
    },
    {
      id: 'e-2',
      senderName: 'Jane',
      senderEmail: 'support@northstarinsurance.com',
      date: 'Sep 14, 2026, 11:40 AM',
      preview: 'We are waiting for the discharge summary.',
      body: paragraphs('Hi Meera,', 'We are waiting for the discharge summary. Once we have it, the review takes two working days.', 'Jane'),
      defaultExpanded: false,
    },
    { id: 'a-1', kind: 'activity', text: 'Auto-merge merged ticket #100246 into this one. Rule: Same issue, score 92.', time: 'Sep 15, 2026, 9:02 AM', ticketNumber: '100246' },
    {
      id: 'e-3',
      ...CUSTOMER,
      date: 'Sep 15, 2026, 9:02 AM',
      preview: 'What is the status of claim 55120?',
      body: paragraphs('What is the status of claim 55120? I have attached the discharge summary.', 'Meera'),
      attachments: [{ name: 'discharge-summary.pdf' }],
      mergedFrom: '100246',
    },
    { id: 'n-1', kind: 'note', text: 'Customer replied on merged ticket #100246: “Any update on the documents I sent?”', time: '16:20', ticketNumber: '100246' },
  ],
  't-16': [
    {
      id: 'e-1',
      ...CUSTOMER,
      date: 'Sep 15, 2026, 9:02 AM',
      preview: 'What is the status of claim 55120?',
      body: paragraphs('What is the status of claim 55120? I have attached the discharge summary.', 'Meera'),
      attachments: [{ name: 'discharge-summary.pdf' }],
    },
    { id: 'a-1', kind: 'activity', text: 'Auto-merge merged this ticket into #100245 and closed it. Rule: Same issue, score 92.', time: 'Sep 15, 2026, 9:02 AM', ticketNumber: '100245' },
    {
      id: 'e-2',
      senderName: 'Auto-merge',
      senderEmail: 'support@summitcycles.com',
      date: 'Sep 15, 2026, 9:02 AM',
      badgeLabel: 'Pointer email',
      preview: "We're handling this under ticket #100245.",
      body: paragraphs('Hi Meera,', "Thanks for writing in. We're handling this under ticket #100245, so you don't need to send it again."),
    },
    {
      id: 'e-3',
      ...CUSTOMER,
      date: 'Sep 15, 2026, 4:20 PM',
      preview: 'Any update on the documents I sent?',
      body: paragraphs('Any update on the documents I sent?', 'Meera'),
    },
  ],
  't-17': [
    {
      id: 'e-1',
      senderName: 'Arjun Das',
      senderEmail: 'arjun.das@example.com',
      recipientSummary: `to Northstar Insurance, cc: ${REGULATOR}`,
      date: 'Sep 15, 2026, 8:30 AM',
      preview: 'I am copying the ombudsman on this complaint.',
      body: paragraphs('Hello,', 'My complaint 7781 has been open for 45 days. I am copying the ombudsman on this complaint.', 'Arjun Das'),
      details: {
        from: 'Arjun Das <arjun.das@example.com>',
        to: `support@northstarinsurance.com, cc: ${REGULATOR}`,
        date: 'Sep 15, 2026, 8:30 AM',
        subject: 'Complaint reference 7781',
      },
    },
    { id: 'n-1', kind: 'note', text: `Regulator on this email: ${REGULATOR}`, time: '08:30' },
  ],
  't-18': [
    {
      id: 'e-1',
      ...CUSTOMER,
      date: 'Sep 15, 2026, 2:05 PM',
      preview: 'Do you need the hospital bill again?',
      body: paragraphs('Hi,', 'Do you need the hospital bill again? I sent it with my first claim form.', 'Meera'),
    },
    { id: 'n-1', kind: 'note', text: 'This may be about the same issue as ticket #100245. Rule: Possible duplicate, score 58.', time: '14:05', ticketNumber: '100245' },
  ],
  't-19': [
    { id: 'a-1', kind: 'activity', text: 'New ticket for a reply on closed ticket #100212.', time: 'Sep 14, 2026, 6:15 PM', ticketNumber: '100212' },
    {
      id: 'e-1',
      senderName: 'Dev Malhotra',
      senderEmail: 'dev.malhotra@example.com',
      recipientSummary: 'to Northstar Insurance, Aurora Botanicals CS, Summit Cycles',
      date: 'Sep 14, 2026, 6:15 PM',
      preview: 'The policy copy still has my old address.',
      body: paragraphs('Hi,', 'The policy copy still has my old address. Please send a corrected one.', 'Dev'),
    },
    {
      id: 'e-2',
      senderName: 'Marcus Lee',
      senderEmail: 'support@northstarinsurance.com',
      recipientSummary: 'to Dev Malhotra, cc: dev@old-office.example',
      date: 'Sep 15, 2026, 9:50 AM',
      preview: 'Your corrected policy copy is on its way.',
      body: paragraphs('Hi Dev,', 'Your corrected policy copy is on its way. You should have it by tomorrow.', 'Marcus'),
    },
    { id: 'n-1', kind: 'note', text: 'Email to dev@old-office.example bounced: mailbox does not exist.', time: '09:51' },
  ],
  't-20': [
    {
      id: 'e-1',
      senderName: 'Marcus Lee',
      senderEmail: 'support@northstarinsurance.com',
      date: 'Aug 25, 2026, 3:10 PM',
      preview: 'Here is your policy copy.',
      body: paragraphs('Hi Dev,', 'Here is your policy copy.', 'Marcus'),
      attachments: [{ name: 'policy-copy.pdf' }],
    },
    { id: 'a-1', kind: 'activity', text: 'Dev replied after this ticket was closed. The reply opened ticket #100249.', time: 'Sep 14, 2026, 6:15 PM', ticketNumber: '100249' },
  ],
};
