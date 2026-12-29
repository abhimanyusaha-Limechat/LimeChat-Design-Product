# Which CSAT survey is sent

Surveys can be set on an inbox (Default CSAT and variants), for every bot (Bot CSAT), and as CSAT configurations assigned to inboxes, agents or bots. The first match wins, and nothing is merged field by field.

Text and rating scale for an agent's conversation:

1. A matching inbox variant
2. The agent's configuration
3. A matching variant of the inbox's configuration
4. The inbox's configuration
5. The inbox's Default CSAT

For a bot's conversation: the bot's configuration, then the Bot CSAT settings.

Whether a survey is sent (Agent CSAT on/off) always comes from the inbox. How and when (format, sending type, auto resolved, out of office, reminder timing) comes from the inbox's configuration when it has one, with reminders held to WhatsApp's 1 day limit, and otherwise from the inbox. Email inboxes never get rating buttons or variants. The existing switches decide whether anything is sent: a configuration never turns a survey on. With Bot CSAT on, a bot's configuration decides which of its flows send one.

A variant beats both configurations so that a customer keeps their language. An agent's configuration beats the inbox's as the narrower choice, at a known cost: an agent's English text replaces a Hindi inbox's Default CSAT.

## Consequences for the backend

- The agent is whoever is assigned when the survey is sent, which can be before resolution.
- A sent survey stores its text and scale, and its reminder, feedback prompt, thank-you and rating use them.
- Ratings on different scales need normalizing before automation rules or reports compare them: on a two-point scale, 2 is the good rating.
- The CSAT task, the flow editor's CSAT nodes and the rating scale in Automation's Bot settings are not covered.
