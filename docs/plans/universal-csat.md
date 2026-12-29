# Universal CSAT: feature plan

Helpdesk Settings. Status: built in the prototype. Revision 3.

## Problem

| Survey | Set up in | Limitation |
| --- | --- | --- |
| Agent conversations | Inbox > CSAT tab | One setup per inbox, the same for every agent |
| Bot conversations | Settings > Bot CSAT | One setup for every bot |

## Goal

Admins create named CSAT configurations and assign each one to inboxes, agents or bots.
No existing CSAT section is removed. Anything with no configuration behaves exactly as today.

Here "agent" means a human teammate (Settings > Agents) and "bot" means a chatbot. Automation also
calls its AI bots "Agents"; screen copy must keep the two apart.

## Model

A **CSAT configuration** has a name, a type (Inbox, Agent or Bot), its settings, and the list of
targets it is assigned to.

- The type is chosen on creation and can't change. A configuration is assigned only to its own type.
- A target has at most one configuration. Assigning a second one moves it.
- One configuration can serve many targets.
- A configuration has no on/off switch. Assigned means used.

| Type | Holds | Stays where it is today |
| --- | --- | --- |
| Inbox, Agent | **What the customer reads:** rating scale, survey message, reminder message, feedback prompt, thank-you, rating labels | **How it is sent**, on the inbox CSAT tab: on/off, format, sending type, auto resolved, out of office, reminder on/off and delay, variants |
| Bot | Flows, rating scale, CSAT delay, reminder delay (the Bot CSAT page's fields) | The Bot CSAT master switch |

An Inbox or Agent configuration holds what a variant already holds, so it uses the same fields,
limits and checks. **Every text is required**, as on a variant. A new one starts empty, with the
variant page's "Copy default text to empty fields" button. A new Bot configuration starts as a copy
of the current Bot CSAT settings.

## Which survey is used

The first match wins.

**Text and scale, for an agent's conversation**

1. A matching inbox variant (unchanged)
2. The agent's configuration
3. The inbox's configuration
4. The inbox's Default CSAT (today)

Delivery always comes from the inbox CSAT tab. The agent is whoever is assigned when the survey is
sent, which with agent-controlled sending can be before resolution. With no one assigned, step 2 is
skipped.

**For a bot's conversation**

1. The bot's configuration
2. Bot CSAT settings (today)

The Bot CSAT master switch off means no bot surveys at all. With it on, a bot's configuration
decides which of that bot's flows send one.

A configuration replaces the level below it. Nothing is merged field by field.

**The survey is fixed when it is sent.** Its reminder, feedback prompt, thank-you and rating all use
what was chosen then, even if the ticket is reassigned or the configuration is edited or deleted.

### Worked examples

| Situation | Customer gets |
| --- | --- |
| Hindi customer, inbox has a Hindi variant, agent has a configuration | Hindi variant |
| English customer, same inbox and agent | Agent's text, on the inbox's format and timing |
| Auto resolved with no one assigned, inbox has a configuration | Inbox configuration's text |
| Inbox CSAT off, agent has a configuration | Nothing |
| Bot CSAT off, bot has a configuration | Nothing |

### Not covered

These ask for a rating on their own and ignore configurations: the CSAT task and the CSAT nodes in
the flow editor. Automation > Bot settings > CSAT also has a rating scale (3, 5 or 10) next to the
Bot CSAT page's (3 or 5). Which one applies is already unclear today and needs a backend answer.

## Screens

**Settings > CSAT configurations** (new tab, next to Bot CSAT, which stays)

- List: name, type, assigned to, edit / clone / delete. "+ Configuration" in the header.
- Clone copies the settings, not the assignments.
- Filter by type.
- Empty state: says that inboxes and bots keep using their current CSAT settings.
- Loading, error and view-only states.

**Configuration page**

- Name, type, "Assigned to" picker, then the settings for that type. Saved with one button.
- If saving moves targets off other configurations, a dialog lists them first.
- Agents with the same name are told apart by email in the picker.
- Leaving with unsaved changes asks first.

**Existing screens**

| Screen | Change |
| --- | --- |
| Inbox > CSAT tab | Notice: "This inbox takes its survey text and rating scale from *Name*." with a link. The Default CSAT and scale stay editable for when it is removed. |
| Inbox > CSAT tab and variant page | Reword the copy that promises the Default CSAT: the Default CSAT description, the variants description, the variant's condition text and the delete dialog. An agent's or inbox's configuration can now be what gets sent. |
| Agent edit page | Read-only "CSAT survey" row: the configuration's name, or "Uses each inbox's survey", with a link |
| Bot CSAT | Notice naming the bots that use their own configuration |

Assignment happens in one place, the configuration page. The other screens only show it.

## Edge cases

- **Channel limits.** A configuration can reach any channel, so at five points it always asks for
  the WhatsApp list fields, and rating titles are capped at 20 characters. Assigning it can then
  never fail.
- **Email and link format.** No rating buttons, so only the survey message, reminder message and
  scale apply.
- **Changing the scale.** Labels are kept per scale while editing, so switching back loses nothing.
- **Deleting.** The dialog says how many targets fall back to their current settings.
- **Removed agent, bot or inbox.** It drops out of "Assigned to".
- **Duplicate configuration names.** Rejected.

## Risks and backend needs

- **Send-time record.** Each sent survey has to store its text and scale, or a later rating can't
  be read correctly.
- **Rating rules misfire.** Automation rules match raw ratings. The demo rule "Notify on negative
  CSAT" matches 1 and 2, and on a two-point scale 2 means Good. Already possible across inboxes;
  per-agent scales make it happen inside one. Ratings need normalizing before this ships.
- **Reporting.** Average score can't compare agents on different scales. The CSAT report needs
  percentage positive.
- **Language and brand.** An agent works across inboxes, so an agent's text in English replaces a
  Hindi inbox's Default CSAT. Only a matching variant protects against that. The Agent
  configuration page should say so.

## Not in this version

Assigning by team (large accounts will want it), previews, and a change history.

## Build steps

Each step leaves the prototype working.

0. **Clear the way.** Commit or set aside the handoff work now uncommitted on this branch. It
   touches `anchorManifest.ts` and `GLOSSARY.md`, which this feature also edits.
1. **List.** New `csat` entry in `settingsTabs.ts`, demo configurations and bot names in `data/`,
   list on the existing settings table, a `csatConfig` URL field in `navigationHash.ts` (ADR 0001).
2. **Inbox and Agent configuration page.** Move the message and label rows of `CsatVariantPage`
   into one component that both pages use. Add an "any channel" case to `titleMax` and `usesList`.
3. **Bot configuration page.** Reuse `BotCsatSettings` with its master switch hidden.
4. **Assignment.** `TagsInput` for the picker, the move dialog, and the changes to existing screens.
5. **Finish.** Screen states, anchors and manifest, tests (one configuration per target, fallback on
   delete, the 20-character cap), `GLOSSARY.md` entry, and an ADR for the order above so it reaches
   the handoff bundle.

No new dependencies.

## Decisions to confirm

| Question | Proposed | Alternative |
| --- | --- | --- |
| What does an Inbox or Agent configuration hold? | Text and scale only | Delivery settings too, so an agent could differ in format or timing |
| Agent or inbox configuration wins? | Agent, the narrower choice | Inbox, which keeps language and brand right |
| Does a language variant beat a configuration? | Yes | Configuration replaces variants |
| Inbox and Agent as separate types? | Yes, as asked, though their fields are identical | One "Survey" type assignable to both |
| Does an inbox configuration cover bot conversations? | No, as today | Yes, below the bot's own |
| Editable message text for bot surveys? | No, Bot CSAT has none today | Add it to Bot configurations |

## Changes from the stress test and critique

- A name is at most 60 characters, and a clone's name is cut to fit.
- A Bot configuration needs at least one flow.
- The inbox CSAT tab folds its Default CSAT away while a configuration applies; the rating scale
  stays in view because the inbox's variants use it. A line on the list stating which survey wins
  was tried and removed; the order is written down in ADR 0006.
- The move dialog sums up more than three moves.
- Inbox configurations also hold format, sending type, auto resolved and out of office. Only Agent
  CSAT on/off stays with the inbox. The scale locks while a variant is on, and assigning an email
  inbox says what it won't get.
- Inbox configurations hold their own variants, saved with the configuration. An inbox's own
  variants still win over everything.
- Inbox configurations also hold the CSAT reminder (on/off and delay), replacing the inbox's
  timing. This changes the model above, where reminder timing stayed with the inbox.
- "+ Configuration" asks for the type (Inbox, Agent or Bot) before the page opens. The page states
  the type and never offers to change it.
- A configuration has an optional description of up to 120 characters, for the admin only. The
  list shows it under the name, or the scale and question when it is empty.
