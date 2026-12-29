/**
 * Marketing → Home: what LimeChat cost, what it sold, and what to do next.
 * For marketing managers (the return) and admins (nothing blocking the next send).
 */
import { useState, type ReactNode } from 'react';
import { Button } from '../Button';
import { SegmentedTabs } from '../SegmentedTabs';
import { StateSwitcher } from '../StateSwitcher';
import { Tooltip } from '../Tooltip';
import { Icon } from '../icons';
import type { IconName } from '../iconPaths';
import { useAppNavigation } from '../../hooks/useAppNavigation';
import { useDemoLoading } from '../../hooks/useDemoLoading';
import { useScrollFade } from '../../hooks/useScrollFade';
import { ZERO_STATE } from '../../hooks/screenStates';
import {
  HEALTH,
  PERIODS,
  SUGGESTIONS,
  daysOfBalance,
  projectMonth,
  ratio,
  returnPerRupee,
  rupees,
  shortRupees,
  totalsOf,
  type Period,
} from '../../data/marketingHomeDemo';
import { Sources, SpendSplit } from './Money';
import { SpendChart } from './SpendChart';
import { Suggestions } from './Suggestions';
import './MarketingHome.css';

const SETUP_STEPS: { title: string; text: string; opens: string; icon: IconName }[] = [
  { title: 'Sync a WhatsApp template', text: 'Templates are pre-approved messages you can send.', opens: 'templates', icon: 'layout' },
  { title: 'Send your first broadcast', text: 'Reach your customers with one message.', opens: 'broadcast', icon: 'speakerphone' },
  { title: 'Build an automated flow', text: 'Follow up with customers automatically.', opens: 'automation-flows', icon: 'share' },
  { title: 'Create a customer segment', text: 'Group customers so messages fit them.', opens: 'segments', icon: 'users' },
];

/** Under this many days of balance, or over this share of failures, the health row warns. */
const LOW_BALANCE_DAYS = 7;
const HIGH_FAILED_PERCENT = 5;

/** The one line a manager forwards. */
export function summaryOf(period: Period) {
  const { spend, revenue } = totalsOf(period);
  const perRupee = returnPerRupee(revenue, spend);
  return (
    `LimeChat, ${period.label.toLowerCase()}: spent ${rupees(spend)}, ` +
    `${rupees(revenue)} in sales from link clicks` +
    (perRupee === null ? '.' : ` (${ratio(perRupee)} for every ₹1).`)
  );
}

/** A headline number: what it is, the figure, and one line of context. */
function Stat({ icon, label, value, children }: { icon: IconName; label: string; value: string; children: ReactNode }) {
  return (
    <div className="lc-mh__card lc-mh__stat">
      <span className="lc-mh__chip" aria-hidden="true">
        <Icon name={icon} size={20} />
      </span>
      <h3>{label}</h3>
      <p className="lc-mh__figure">{value}</p>
      {children}
    </div>
  );
}

function Answer({ period }: { period: Period }) {
  const { spend, revenue, change, mover } = totalsOf(period);
  const perRupee = returnPerRupee(revenue, spend);
  return (
    <section className="lc-mh__summary" aria-labelledby="lc-mh-answer" data-anchor="marketing-home-return">
      <div className="lc-mh__card lc-mh__hero">
        <h2 id="lc-mh-answer">
          {revenue === 0 || perRupee === null ? (
            'No sales counted yet'
          ) : (
            <>
              <strong>{ratio(perRupee)}</strong> in sales for every ₹1 spent
            </>
          )}
        </h2>
        {perRupee !== null && revenue > 0 && perRupee < 1 && (
          <p>
            Sales are below spend so far. <a href="#lc-mh-grow" onClick={(e) => {
              // The hash is the app's navigation state, so scroll instead of following the link.
              e.preventDefault();
              document.getElementById('lc-mh-grow')?.scrollIntoView({ behavior: 'smooth' });
            }}>See what could raise this</a>.
          </p>
        )}
        <p>Counted when a customer buys within 24 hours of clicking your link.</p>
      </div>
      <Stat icon="trending-up" label="You earned" value={rupees(revenue)}>
        {change !== null && (
          <p className="lc-mh__muted">
            <span className="lc-mh__change" data-down={change < 0}>
              <Icon name="arrow-up" size={12} />
              <span className="lc-mh__sr-only">{change < 0 ? 'Down' : 'Up'}</span> {Math.abs(change)}%
            </span>{' '}
            on {period.comparedWith}, mostly from {mover}
          </p>
        )}
      </Stat>
      <Stat icon="gauge" label="You put in" value={rupees(spend)}>
        <p className="lc-mh__muted">Plan fee and message charges</p>
      </Stat>
      <Stat icon="check" label="Orders" value={period.orders.toLocaleString('en-IN')}>
        <p className="lc-mh__muted">
          Another {shortRupees(period.influenced)} in sales influenced, not counted{' '}
          <Tooltip multiline label="Orders from people who received your messages but did not buy through a tracked link.">
            <button type="button" className="lc-mh__info" aria-label="About influenced sales">
              <Icon name="info-circle" size={14} />
            </button>
          </Tooltip>
        </p>
      </Stat>
    </section>
  );
}

interface HealthItemProps {
  icon: IconName;
  label: string;
  value: string;
  note: string;
  warning?: boolean;
  action?: ReactNode;
}

function HealthItem({ icon, label, value, note, warning = false, action }: HealthItemProps) {
  return (
    <li data-warning={warning}>
      <span className="lc-mh__chip" aria-hidden="true">
        <Icon name={warning ? 'alert-triangle' : icon} size={20} />
      </span>
      <div>
        <h3>{label}</h3>
        <p className="lc-mh__health-value">{value}</p>
        <p className="lc-mh__muted">{note}</p>
      </div>
      {action}
    </li>
  );
}

function Health({ period, onSchedule }: { period: Period; onSchedule: () => void }) {
  const { messageCharges } = totalsOf(period);
  const days = daysOfBalance(HEALTH.balance, messageCharges / period.days);
  const low = days !== null && days < LOW_BALANCE_DAYS;
  const failing = HEALTH.failedPercent > HIGH_FAILED_PERCENT;
  return (
    <section className="lc-mh__card lc-mh__health" aria-label="Sending health" data-anchor="marketing-home-health">
      <ul>
        <HealthItem
          icon="card"
          label="Wallet balance"
          value={rupees(HEALTH.balance)}
          note={days === null ? 'No message charges yet' : `Lasts about ${days} days`}
          warning={low}
          action={
            <Button size="xs" variant={low ? 'filled' : 'outline'} onClick={() => alert('Add funds')}>
              Add funds
            </Button>
          }
        />
        <HealthItem
          icon="circle-check"
          label="Failed messages"
          value={`${HEALTH.failedPercent}%`}
          note={failing ? 'Higher than usual' : 'Within the normal range'}
          warning={failing}
        />
        <HealthItem
          icon="calendar"
          label="Next broadcast"
          value={HEALTH.nextBroadcast.name}
          note={HEALTH.nextBroadcast.sentOn}
          action={
            <Button size="xs" variant="outline" aria-label="View next broadcast" onClick={onSchedule}>
              View
            </Button>
          }
        />
      </ul>
    </section>
  );
}

/** "Good morning, Aditi" by the reader's own clock. */
export function greeting(userName: string, hour: number) {
  const part = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
  return `Good ${part}, ${userName.split(' ')[0]}`;
}

export function MarketingHome({ userName }: { userName: string }) {
  const { select, screenStates, screenState, setScreenState } = useAppNavigation();
  const scroll = useScrollFade();
  const [periodId, setPeriodId] = useState<Period['id']>('month');
  const [copied, setCopied] = useState('');
  const loading = useDemoLoading(`marketing-home:${periodId}`);
  const period = PERIODS.find((p) => p.id === periodId) ?? PERIODS[0];
  const zero = screenState === ZERO_STATE.id;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summaryOf(period));
      setCopied('Summary copied');
    } catch {
      setCopied('Could not copy. Check your browser’s clipboard permission.');
    }
  };

  return (
    <div className="lc-mh" {...scroll}>
      <header className="lc-mh__header">
        <h1>{greeting(userName, new Date().getHours())}</h1>
        {!zero && (
          <>
            <SegmentedTabs
              ariaLabel="Period"
              tabs={PERIODS}
              value={periodId}
              onChange={(id) => {
                setPeriodId(id);
                setCopied('');
              }}
            />
            <Button variant="outline" onClick={() => void copy()} disabled={loading}>
              Copy summary
            </Button>
          </>
        )}
        <span className="lc-mh__muted" role="status">
          {copied}
        </span>
      </header>
      {screenStates.length > 1 && <StateSwitcher states={screenStates} value={screenState} onChange={setScreenState} />}

      {zero ? (
        <section className="lc-mh__card" aria-label="Setup steps" data-anchor="marketing-home-setup">
          <p className="lc-mh__muted">Start earning with LimeChat. Your spend and sales show here once your messages start going out.</p>
          <ol className="lc-mh__setup">
            {SETUP_STEPS.map((step) => (
              <li key={step.opens}>
                <span className="lc-mh__chip" aria-hidden="true">
                  <Icon name={step.icon} size={20} />
                </span>
                <div>
                  <h2>{step.title}</h2>
                  <p className="lc-mh__muted">{step.text}</p>
                </div>
                <Button variant="outline" aria-label={step.title} onClick={() => select(step.opens)}>
                  Start
                </Button>
              </li>
            ))}
          </ol>
        </section>
      ) : loading ? (
        <p className="lc-mh__card lc-mh__muted" role="status">
          Loading your numbers…
        </p>
      ) : (
        <>
          <Answer period={period} />
          <Health period={period} onSchedule={() => select('broadcast')} />
          <div className="lc-mh__split">
            <SpendChart period={period} />
            <SpendSplit period={period} />
          </div>
          <Suggestions
            suggestions={SUGGESTIONS}
            projected={period.id === 'month' ? projectMonth(totalsOf(period).revenue, period.days) : null}
            onOpen={select}
          />
          <Sources period={period} />
        </>
      )}
    </div>
  );
}

export default MarketingHome;
