/**
 * InboxSettings — Settings → Inboxes → Edit: one inbox's settings, split into tabs.
 *
 * Same design language as `AttributionSettings`: section headings above bordered
 * tables of label + description | control rows. The WhatsApp Widget tab only shows for
 * WhatsApp inboxes. The open tab is local — it resets per inbox.
 *
 *   <InboxSettings
 *     type="whatsapp"
 *     detail="918240146769"
 *     values={values}
 *     onChange={(patch) => ...}
 *   />
 */
import { useId, useState } from 'react';
import type { InboxType } from '../InboxesTable';
import type { SelectItem } from '../Select';
import { Button } from '../Button';
import { Stepper } from '../Stepper';
import { BusinessHoursTab, type InboxBusinessHours } from './InboxBusinessHoursTab';
import { ConfigurationTab, type InboxConfiguration } from './InboxConfigurationTab';
import { CollaboratorsTab, type InboxAgent, type InboxCollaborators } from './InboxCollaboratorsTab';
import { CsatTab, type InboxCsat, type SharedSurvey } from './InboxCsatTab';
import type { CsatVariantsProps } from './CsatVariantsSection';
import { PopupMessageSection, type InboxPopupMessage } from './InboxPopupMessageSection';
import { PrefilledMessageSection, type InboxPrefilledMessage } from './InboxPrefilledMessageSection';
import { ShopifyPagesSection, type InboxShopifyPages } from './InboxShopifyPagesSection';
import { WhatsAppWidgetDeviceSection, WhatsAppWidgetTab, ZIndexSection, type InboxWhatsAppWidget } from './InboxWhatsAppWidgetTab';
import { WidgetPreview } from './InboxWidgetPreview';
import { WidgetAppearanceSection, type InboxWidgetAppearance } from './InboxWidgetAppearanceSection';
import { WidgetHomepageSection, type InboxWidgetHomepage } from './InboxWidgetHomepageSection';
import { WidgetCodeSection } from './InboxWidgetCodeSection';
import { WidgetPreChatSection, type InboxWidgetPreChat } from './InboxWidgetPreChatSection';
import { WidgetGeneralSection, type InboxWidgetGeneral } from './InboxWidgetGeneralSection';
import { PageRulesSection, type InboxPageRules } from './InboxPageRulesSection';
import { WebsiteWidgetAiSections, WebsiteWidgetSection, type InboxWebsiteWidget } from './InboxWebsiteWidgetTab';
import { WidgetEcommerceSection, type InboxWidgetEcommerce } from './InboxWidgetEcommerceSection';
import {
  DurationSection,
  OptInOutSection,
  SectionHeading,
  WaitingReminderSection,
  type DurationRow,
  type InboxDuration,
  type InboxDurationField,
  type OptInOut,
  type WaitingReminders,
} from './InboxSettingsSections';
import './InboxSettings.css';

export type { InboxDuration, InboxDurationField };
export type InboxDurationKey = 'autoClose' | 'autoResolve' | 'autoResolveBot' | 'autoAlert';
/** Internal tickets have no bot, so no auto resolve bot duration. */
export type InternalDurationKey = Exclude<InboxDurationKey, 'autoResolveBot'>;

export interface InboxSettingsValues {
  name: string;
  durations: Record<InboxDurationKey, InboxDuration>;
  internalDurations: Record<InternalDurationKey, InboxDuration>;
  /** Sent to a customer waiting in the queue; `%{position}` and `%{time}` are filled in. */
  waitTimeMessage: { enabled: boolean; text: string };
  /** Reminds the agent to follow up on a tracked conversation after `reminder`. */
  conversationTracking: { enabled: boolean; reminder: InboxDuration };
  optInOut: OptInOut;
  waitingReminders: WaitingReminders;
  csat: InboxCsat;
  businessHours: InboxBusinessHours;
  collaborators: InboxCollaborators;
  configuration: InboxConfiguration;
  whatsappWidget: InboxWhatsAppWidget;
  whatsappPopup: InboxPopupMessage;
  whatsappPages: InboxShopifyPages;
  whatsappPrefill: InboxPrefilledMessage;
  /** CSS z-index of the widget on the customer's site. */
  whatsappZIndex: number;
  /** The widget editor's Ecommerce tab. */
  widgetEcommerce: InboxWidgetEcommerce;
  /** The widget editor's General tab. */
  widgetGeneral: InboxWidgetGeneral;
  /** The widget editor's Appearance tab. */
  widgetAppearance: InboxWidgetAppearance;
  /** The widget editor's Homescreen tab. */
  widgetHomepage: InboxWidgetHomepage;
  /** The widget editor's Pre Chat form tab. */
  widgetPreChat: InboxWidgetPreChat;
  /** A website widget inbox's Widget tab. */
  websiteWidget: InboxWebsiteWidget;
  /** A website widget inbox's Page rules. */
  pageRules: InboxPageRules;
}

export interface InboxSettingsProps {
  type: InboxType;
  /** The channel identifier (phone number, email address or handle); read-only. */
  detail: string;
  values: InboxSettingsValues;
  onChange: (patch: Partial<InboxSettingsValues>) => void;
  /** Templates a waiting reminder can send. */
  templates: SelectItem[];
  /** Every agent that can be added to the inbox. */
  agents: InboxAgent[];
  /** Creates a new account agent from the Collaborators tab; returns its id. */
  onCreateAgent: (agent: { name: string; email: string; role: string }) => string;
  /** What the CSAT tab's variants list needs; the list is left out without it. */
  csatVariants?: CsatVariantsProps;
  /** The CSAT configuration assigned to this inbox, if any. */
  sharedSurvey?: SharedSurvey;
  /** The tab to open on, e.g. 'csat' when coming back from a variant's page. Defaults to 'general'. */
  initialTab?: string;
  /** 'widget' is the Widget tab's editor: the same inbox, with the widget's own tabs. Defaults to 'inbox'. */
  variant?: 'inbox' | 'widget';
  /** Creating a widget from scratch: the widget editor's sections as a stepper with Back / Next instead of tabs. */
  onboarding?: {
    onFinish: () => void;
    onCancel: () => void;
  };
}

const TABS: TabDef[] = [
  { id: 'general', label: 'General' },
  { id: 'business-hours', label: 'Business Hours' },
  { id: 'csat', label: 'CSAT' },
  { id: 'collaborators', label: 'Collaborators' },
  { id: 'configuration', label: 'Configuration' },
  { id: 'whatsapp-widget', label: 'Widget' },
];

const WEBSITE_TABS: TabDef[] = [
  { id: 'pre-chat-form', label: 'Pre chat form' },
  { id: 'widget', label: 'Widget' },
];

interface TabDef {
  id: string;
  label: string;
}

const WIDGET_TABS: TabDef[] = [
  { id: 'general', label: 'General' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'homescreen', label: 'Homescreen' },
  { id: 'ecommerce', label: 'Ecommerce' },
  { id: 'mobile', label: 'Mobile' },
  { id: 'desktop', label: 'Desktop' },
  { id: 'code', label: 'Code' },
];

/** The steps of creating a widget; each reuses the editor's sections. */
const ONBOARDING_STEPS: TabDef[] = [
  { id: 'general', label: 'General' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'position', label: 'Position' },
  { id: 'homepage', label: 'Home page' },
  { id: 'code', label: 'Copy code' },
];

const DETAIL_LABEL: Record<InboxType, string> = {
  whatsapp: 'Phone number',
  sms: 'Phone number',
  email: 'Email address',
  instagram: 'Handle',
  facebook: 'Page',
  website: 'Website URL',
};

const DURATIONS: DurationRow<InboxDurationKey>[] = [
  { key: 'autoClose', label: 'Auto close duration', description: 'Close a ticket after this long with no reply from the customer.' },
  { key: 'autoResolve', label: 'Auto resolve duration', description: 'Resolve a ticket after this long with no activity.' },
  { key: 'autoResolveBot', label: 'Auto resolve bot duration', description: 'Resolve a bot-handled ticket after this long with no activity.' },
  { key: 'autoAlert', label: 'Auto alert duration', description: 'Alert the assigned agent when a ticket has waited this long for a reply.' },
];

const TRACKING_DURATIONS: DurationRow<'reminder'>[] = [
  { key: 'reminder', label: 'Tracking reminder time', description: 'Remind the agent to follow up after this long.' },
];

const INTERNAL_DURATIONS = DURATIONS.filter((d): d is DurationRow<InternalDurationKey> => d.key !== 'autoResolveBot');

/** A widget tab whose design isn't in yet. */
function ComingSoon({ title }: { title: string }) {
  return (
    <section className="lc-inbs__group" aria-label={title}>
      <SectionHeading title={title} description="This section's settings are coming soon." />
    </section>
  );
}

/** The widget editor's panels; each reuses the WhatsApp widget sections where one fits. */
function WidgetPanel({ tab, props }: { tab: string; props: InboxSettingsProps }) {
  const { values, onChange, onboarding } = props;
  switch (tab) {
    case 'general':
      return (
        <>
          <WidgetGeneralSection value={values.widgetGeneral} compact={!!onboarding} onChange={(widgetGeneral) => onChange({ widgetGeneral })} />
          {/* Onboarding stays minimal; the AI sections are editable once the widget exists. */}
          {!onboarding && <WebsiteWidgetAiSections value={values.websiteWidget} onChange={(websiteWidget) => onChange({ websiteWidget })} />}
        </>
      );
    case 'appearance':
      return (
        <>
          <WidgetAppearanceSection value={values.widgetAppearance} onChange={(widgetAppearance) => onChange({ widgetAppearance })} />
          {!onboarding && <ZIndexSection value={values.whatsappZIndex} onChange={(whatsappZIndex) => onChange({ whatsappZIndex })} />}
        </>
      );
    case 'position':
      return (
        <>
          <WhatsAppWidgetDeviceSection device="mobile" compact={!!onboarding} value={values.whatsappWidget} onChange={(whatsappWidget) => onChange({ whatsappWidget })} />
          <WhatsAppWidgetDeviceSection device="desktop" compact={!!onboarding} value={values.whatsappWidget} onChange={(whatsappWidget) => onChange({ whatsappWidget })} />
          {!onboarding && <ZIndexSection value={values.whatsappZIndex} onChange={(whatsappZIndex) => onChange({ whatsappZIndex })} />}
        </>
      );
    case 'homepage':
      return (
        <>
          <WidgetHomepageSection compact={!!onboarding} value={values.widgetHomepage} onChange={(widgetHomepage) => onChange({ widgetHomepage })} />
          <WidgetPreChatSection value={values.widgetPreChat} onChange={(widgetPreChat) => onChange({ widgetPreChat })} />
        </>
      );
    case 'homescreen':
      return (
        <>
          <WidgetHomepageSection value={values.widgetHomepage} onChange={(widgetHomepage) => onChange({ widgetHomepage })} />
          <WidgetPreChatSection value={values.widgetPreChat} onChange={(widgetPreChat) => onChange({ widgetPreChat })} />
        </>
      );
    case 'pre-chat-form':
      return <WidgetPreChatSection value={values.widgetPreChat} onChange={(widgetPreChat) => onChange({ widgetPreChat })} />;
    case 'code':
      return <WidgetCodeSection />;
    case 'ecommerce':
      return <WidgetEcommerceSection value={values.widgetEcommerce} onChange={(widgetEcommerce) => onChange({ widgetEcommerce })} />;
    case 'mobile':
    case 'desktop':
      return (
        <>
          <WhatsAppWidgetDeviceSection
            device={tab}
            value={values.whatsappWidget}
            onChange={(whatsappWidget) => onChange({ whatsappWidget })}
          />
          <PopupMessageSection device={tab} value={values.whatsappPopup} onChange={(whatsappPopup) => onChange({ whatsappPopup })} />
        </>
      );
    default:
      return <ComingSoon title={WIDGET_TABS.find((t) => t.id === tab)?.label ?? tab} />;
  }
}

/** A website widget inbox's Widget tab: basic settings, AI sections, per-device launchers, the pop-up and ecommerce. */
function WebsiteWidgetPanel({ values, onChange }: InboxSettingsProps) {
  return (
    <>
      <WebsiteWidgetSection
        value={values.websiteWidget}
        general={values.widgetGeneral}
        appearance={values.widgetAppearance}
        onChange={(websiteWidget) => onChange({ websiteWidget })}
        onGeneralChange={(widgetGeneral) => onChange({ widgetGeneral })}
        onAppearanceChange={(widgetAppearance) => onChange({ widgetAppearance })}
      />
      <ZIndexSection value={values.whatsappZIndex} onChange={(whatsappZIndex) => onChange({ whatsappZIndex })} />
      <WebsiteWidgetAiSections value={values.websiteWidget} onChange={(websiteWidget) => onChange({ websiteWidget })} />
      <WhatsAppWidgetTab website value={values.whatsappWidget} onChange={(whatsappWidget) => onChange({ whatsappWidget })} />
      <PopupMessageSection value={values.whatsappPopup} onChange={(whatsappPopup) => onChange({ whatsappPopup })} />
      <PageRulesSection
        value={values.pageRules}
        widgetOn={values.whatsappWidget.mobile.enabled || values.whatsappWidget.desktop.enabled}
        popupOn={values.whatsappPopup.enabled}
        onChange={(pageRules) => onChange({ pageRules })}
      />
      <WidgetEcommerceSection value={values.widgetEcommerce} onChange={(widgetEcommerce) => onChange({ widgetEcommerce })} />
    </>
  );
}

function GeneralTab({ type, detail, values, onChange, templates }: InboxSettingsProps) {
  const nameId = useId();
  const detailId = useId();
  const waitMessageId = useId();
  const wait = values.waitTimeMessage;
  const tracking = values.conversationTracking;
  return (
    <>
      <section className="lc-inbs__group" aria-label="Inbox details">
        <SectionHeading title="Inbox details" description="How this inbox appears to your team and the channel it's connected to." />
        <div className="lc-inbs__table">
          <div className="lc-inbs__row">
            <label className="lc-inbs__label" htmlFor={nameId}>Inbox name</label>
            <input
              id={nameId}
              className="lc-inbs__input"
              value={values.name}
              onChange={(e) => onChange({ name: e.currentTarget.value })}
            />
          </div>
          <div className="lc-inbs__row">
            <div className="lc-inbs__row-label">
              <label className="lc-inbs__label" htmlFor={detailId}>{DETAIL_LABEL[type]}</label>
              <p className="lc-inbs__row-desc">Set when the inbox was connected; it can't be changed here.</p>
            </div>
            <input id={detailId} className="lc-inbs__input" value={detail} readOnly />
          </div>
        </div>
      </section>

      <DurationSection
        title="Ticket details"
        description="How long customer tickets in this inbox wait before they're closed, resolved or flagged."
        rows={DURATIONS}
        values={values.durations}
        onChange={(durations) => onChange({ durations })}
      />

      <DurationSection
        title="Internal ticket details"
        description="The same timers for internal tickets raised between your team."
        isNew
        rows={INTERNAL_DURATIONS}
        values={values.internalDurations}
        onChange={(internalDurations) => onChange({ internalDurations })}
      />

      <section className="lc-inbs__group" aria-label="Wait time message">
        <SectionHeading
          title="Enable wait time message"
          description="Tell customers their place in the queue while they wait for an agent."
          toggle={{ checked: wait.enabled, onChange: (enabled) => onChange({ waitTimeMessage: { ...wait, enabled } }) }}
        />
        <div className="lc-inbs__table">
          <div className="lc-inbs__row" data-disabled={!wait.enabled}>
            <div className="lc-inbs__row-label">
              <label className="lc-inbs__label" htmlFor={waitMessageId}>Message</label>
              <p className="lc-inbs__row-desc">
                Use <code>{'%{position}'}</code> for their place in the queue and <code>{'%{time}'}</code> for the
                approximate wait.
              </p>
            </div>
            <textarea
              id={waitMessageId}
              className="lc-inbs__input lc-inbs__textarea"
              rows={4}
              value={wait.text}
              disabled={!wait.enabled}
              onChange={(e) => onChange({ waitTimeMessage: { ...wait, text: e.currentTarget.value } })}
            />
          </div>
        </div>
      </section>

      <DurationSection
        title="Enable conversation tracking"
        description="Remind agents to follow up on conversations they're tracking."
        toggle={{
          checked: tracking.enabled,
          onChange: (enabled) => onChange({ conversationTracking: { ...tracking, enabled } }),
        }}
        rows={TRACKING_DURATIONS}
        values={{ reminder: tracking.reminder }}
        onChange={({ reminder }) => onChange({ conversationTracking: { ...tracking, reminder } })}
      />

      <OptInOutSection value={values.optInOut} onChange={(optInOut) => onChange({ optInOut })} />

      <WaitingReminderSection
        value={values.waitingReminders}
        templates={templates}
        onChange={(waitingReminders) => onChange({ waitingReminders })}
      />
    </>
  );
}

export function InboxSettings(props: InboxSettingsProps) {
  const [tab, setTab] = useState(props.initialTab ?? 'general');
  // The widget is WhatsApp's chat button for websites, so other channels don't get the tab.
  const isWidget = props.variant === 'widget';
  // A website widget inbox is configured through its pre chat form and widget rather than a channel connection.
  const onboarding = isWidget ? props.onboarding : undefined;
  const tabs = onboarding
    ? ONBOARDING_STEPS
    : isWidget
    ? WIDGET_TABS
    : props.type === 'whatsapp'
      ? TABS
      : props.type === 'website'
        ? [...TABS.filter((t) => t.id !== 'configuration' && t.id !== 'whatsapp-widget'), ...WEBSITE_TABS]
        : TABS.filter((t) => t.id !== 'whatsapp-widget');
  const tabLabel = tabs.find((t) => t.id === tab)?.label;
  const stepIndex = tabs.findIndex((t) => t.id === tab);
  const isLastStep = stepIndex === tabs.length - 1;
  // A widget needs a name before the rest of the setup makes sense.
  const canAdvance = tab !== 'general' || props.values.widgetGeneral.botName.trim() !== '';

  return (
    <>
    <div className="lc-inbs-shell">
      <div className="lc-inbs">
        <div className="lc-inbs__tabbar">
          {onboarding ? (
            <Stepper label="Widget setup" steps={tabs} current={stepIndex} onStepClick={(i) => setTab(tabs[i].id)} />
          ) : (
          <div className="lc-inbs__tabs" role="tablist" aria-label="Inbox settings">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={t.id === tab}
                className="lc-inbs__tab"
                data-active={t.id === tab || undefined}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
          )}
        </div>
        <div className="lc-inbs__panel" role={onboarding ? 'group' : 'tabpanel'} aria-label={tabLabel}>
          {isWidget ? (
            <WidgetPanel tab={tab} props={props} />
          ) : tab === 'general' ? (
            <GeneralTab {...props} />
          ) : tab === 'business-hours' ? (
            <BusinessHoursTab value={props.values.businessHours} onChange={(businessHours) => props.onChange({ businessHours })} />
          ) : tab === 'collaborators' ? (
            <CollaboratorsTab
              agents={props.agents}
              value={props.values.collaborators}
              onChange={(collaborators) => props.onChange({ collaborators })}
              onCreateAgent={props.onCreateAgent}
            />
          ) : tab === 'pre-chat-form' ? (
            <WidgetPanel tab="pre-chat-form" props={props} />
          ) : tab === 'widget' ? (
            <WebsiteWidgetPanel {...props} />
          ) : tab === 'configuration' ? (
            <ConfigurationTab value={props.values.configuration} />
          ) : tab === 'csat' ? (
            <CsatTab
              value={props.values.csat}
              channel={props.type}
              variants={props.csatVariants}
              sharedSurvey={props.sharedSurvey}
              onChange={(csat) => props.onChange({ csat })}
            />
          ) : (
            <>
              <WhatsAppWidgetTab
                value={props.values.whatsappWidget}
                onChange={(whatsappWidget) => props.onChange({ whatsappWidget })}
              />
              <PopupMessageSection
                value={props.values.whatsappPopup}
                onChange={(whatsappPopup) => props.onChange({ whatsappPopup })}
              />
              <ShopifyPagesSection
                value={props.values.whatsappPages}
                onChange={(whatsappPages) => props.onChange({ whatsappPages })}
              />
              <PrefilledMessageSection
                value={props.values.whatsappPrefill}
                pages={props.values.whatsappPages}
                onChange={(whatsappPrefill) => props.onChange({ whatsappPrefill })}
              />
              <ZIndexSection
                value={props.values.whatsappZIndex}
                onChange={(whatsappZIndex) => props.onChange({ whatsappZIndex })}
              />
            </>
          )}
        </div>
      </div>
      {(isWidget || tab === 'whatsapp-widget') && (
        <WidgetPreview
          phone={props.detail}
          widgets={props.values.whatsappWidget}
          popups={props.values.whatsappPopup}
          showCode={!isWidget}
        />
      )}
    </div>
    {onboarding && (
      <div className="lc-inbs__steps-footer">
        <Button variant="default" size="sm" onClick={stepIndex === 0 ? onboarding.onCancel : () => setTab(tabs[stepIndex - 1].id)}>
          {stepIndex === 0 ? 'Cancel' : 'Back'}
        </Button>
        <Button
          variant="filled"
          color="primary"
          size="sm"
          disabled={!canAdvance}
          onClick={isLastStep ? onboarding.onFinish : () => setTab(tabs[stepIndex + 1].id)}
        >
          {isLastStep ? 'Create widget' : 'Next'}
        </Button>
      </div>
    )}
    </>
  );
}

export default InboxSettings;
