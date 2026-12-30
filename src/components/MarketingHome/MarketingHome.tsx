/**
 * Marketing → Home: what LimeChat cost, what it sold, and what to do next.
 * For marketing managers (the return) and admins (nothing blocking the next send).
 */
import { useState, type ComponentType, type ReactNode } from 'react';
import { Button } from '../Button';
import { SegmentedTabs } from '../SegmentedTabs';
import { StateSwitcher } from '../StateSwitcher';
import { Tooltip } from '../Tooltip';
import { Icon } from '../icons';
import type { IconName } from '../iconPaths';
import { useAppNavigation } from '../../hooks/useAppNavigation';
import { useDemoLoading } from '../../hooks/useDemoLoading';
import { useScrollFade } from '../../hooks/useScrollFade';
import { SectionNav } from './SectionNav';
import { ActionRow } from './ActionRow';
import { ZERO_STATE } from '../../hooks/screenStates';
import {
  PERIODS,
  customBounds,
  customPeriod,
  SUGGESTIONS,
  dateRangeOf,
  demoNow,
  HEALTH,
  healthOf,
  nextBroadcast,
  walletOf,
  ratio,
  returnPerRupee,
  rupees,
  totalsOf,
  type Period,
} from '../../data/marketingHomeDemo';
import { CountingNotes } from './CountingNotes';
import { Sources, SpendSplit } from './Money';
import { ReturnChart } from './ReturnChart';
import { Suggestions } from './Suggestions';
import { Explorer } from './options/Explorer';
import { MoneyFlow } from './options/MoneyFlow';
import { Statement } from './options/Statement';
import type { OptionProps } from './options/shared';
import './MarketingHome.css';
import './options/options.css';

/** The other designs of this page, by screen state. The Original is the one below. */
const VERSIONS: Record<string, ComponentType<OptionProps> | undefined> = { a: Statement, b: Explorer, c: MoneyFlow };

const SETUP_STEPS: { title: string; text: string; opens: string; icon: IconName }[] = [
  { title: 'Sync a WhatsApp template', text: 'Templates are pre-approved messages you can send.', opens: 'templates', icon: 'layout' },
  { title: 'Send your first broadcast', text: 'Reach your customers with one message.', opens: 'broadcast', icon: 'speakerphone' },
  { title: 'Build an automated flow', text: 'Follow up with customers automatically.', opens: 'automation-flows', icon: 'share' },
  { title: 'Create a customer segment', text: 'Group customers so messages fit them.', opens: 'segments', icon: 'users' },
];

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

const TABS: { id: Period['id']; label: string }[] = [...PERIODS, { id: 'custom', label: 'Custom' }];

/** Up or down on the period before, as a percentage. */
function Change({ value, neutral }: { value: number; neutral?: boolean }) {
  return (
    <span className="lc-mh__change" data-down={value < 0} data-neutral={neutral}>
      <Icon name="arrow-up" size={12} />
      <span className="lc-mh__sr-only">{value < 0 ? 'Down' : 'Up'}</span> {Math.abs(value)}%
    </span>
  );
}

/**
 * A headline number: what it is, the figure, and one line of context.
 * `neutral` is for a figure where up is not good news by itself, like spend.
 */
interface StatProps {
  label: string;
  value: string;
  change: number | null;
  neutral?: boolean;
  /** Takes the reader to where the figure is broken down. */
  onBreakdown: () => void;
  children: ReactNode;
}

function Stat({ label, value, change, neutral, onBreakdown, children }: StatProps) {
  return (
    <div className="lc-mh__stat">
      <h3 className="lc-mh__label">{label}</h3>
      <p className="lc-mh__figure">
        {value.startsWith('₹') && <span className="lc-mh__rupee">₹</span>}
        {value.replace('₹', '')}
        {change !== null && (
          <>
            {' '}
            <Change value={change} neutral={neutral} />
          </>
        )}
      </p>
      {children}
      <button type="button" className="lc-mh__breakdown" aria-label={`See breakdown for ${label.toLowerCase()}`} onClick={onBreakdown}>
        <span className="lc-mh__pill">
          See breakdown
          <Icon name="arrow-down" size={14} />
        </span>
      </button>
    </div>
  );
}

interface AnswerProps {
  period: Period;
  onBreakdown: () => void;
}

function Answer({ period, onBreakdown }: AnswerProps) {
  const { spend, revenue, change, spendChange, ordersChange, returnChange, mover } = totalsOf(period);
  const perRupee = returnPerRupee(revenue, spend);
  return (
    <section className="lc-mh__card lc-mh__summary" aria-labelledby="lc-mh-answer" data-section="overall" data-anchor="marketing-home-return">
      <div className="lc-mh__hero">
        <h2 id="lc-mh-answer">
          {revenue === 0 || perRupee === null ? (
            'No sales counted yet'
          ) : (
            <>
              <span className="lc-mh__label">You got back</span>{' '}
              <span className="lc-mh__headline">
                <strong>{ratio(perRupee)}</strong> {returnChange !== null && <Change value={returnChange} />}
              </span>{' '}
              <span className="lc-mh__gradient">in sales for every ₹1 spent</span>
            </>
          )}
        </h2>
        <CountingNotes />
        <span className="lc-mh__dates">{dateRangeOf(period)}</span>
        {perRupee !== null && revenue > 0 && perRupee < 1 && (
          <p>
            Sales are below spend so far. <a href="#lc-mh-grow" onClick={(e) => {
              // The hash is the app's navigation state, so scroll instead of following the link.
              e.preventDefault();
              document.getElementById('lc-mh-grow')?.scrollIntoView({ behavior: 'smooth' });
            }}>See what could raise this</a>.
          </p>
        )}
      </div>
      <div className="lc-mh__card lc-mh__stats" data-long={[revenue, spend].some((amount) => amount >= 1e7)}>
        <Stat label="You earned" value={rupees(revenue)} change={change} onBreakdown={onBreakdown}>
          {change !== null && (
            <p className="lc-mh__muted">
              Compared with {period.comparedWith}, mostly from {mover}
            </p>
          )}
        </Stat>
        <Stat label="You put in" value={rupees(spend)} change={spendChange} neutral onBreakdown={onBreakdown}>
          <p className="lc-mh__muted">Plan fee and message charges</p>
        </Stat>
        <Stat label="Orders" value={period.orders.toLocaleString('en-IN')} change={ordersChange} onBreakdown={onBreakdown}>
          <p className="lc-mh__muted">
            Another {rupees(period.influenced)} in sales influenced, not counted{' '}
            <Tooltip multiline label="Orders from people who received your messages but did not buy through a tracked link.">
              <button type="button" className="lc-mh__info" aria-label="About influenced sales">
                <Icon name="info-circle" size={14} />
              </button>
            </Tooltip>
          </p>
        </Stat>
      </div>
    </section>
  );
}

/** Demo balances behind the "Wallet" screen states; the page otherwise has `HEALTH.balance`, which is low. */
const DEMO_BALANCES: Record<string, number> = { 'wallet-healthy': 80_000, 'wallet-empty': 0, 'wallet-credit': -4_500 };

/** The balance at a glance, beside the page's main action. Pressing it tops the wallet up. */
function WalletChip({ balance }: { balance: number }) {
  const { state, status, value } = walletOf(balance);
  return (
    // Colour carries the state on screen; the name and tooltip say it in words.
    <button
      type="button"
      className="lc-mh__wallet"
      data-state={state}
      aria-label={`Wallet ${value}, ${status}`}
      title={`${status}. Add funds`}
      onClick={() => alert('Add funds')}
    >
      <span>
        <Icon name="wallet" size={16} />
      </span>
      <strong>
        {state === 'credit' && '−'}
        {value}
      </strong>
    </button>
  );
}

interface HealthProps {
  balance: number;
  failedPercent: number | undefined;
  onSchedule: () => void;
}

/** What the admin already has running, and what to do about each. */
function Health({ balance, failedPercent, onSchedule }: HealthProps) {
  const { wallet, failed, next } = healthOf(demoNow(), balance, failedPercent);
  const { state } = walletOf(balance);
  const scheduled = nextBroadcast(demoNow());
  return (
    <section className="lc-mh__card lc-mh__health" aria-labelledby="lc-mh-health-title" data-anchor="marketing-home-health">
      <div className="lc-mh__grow-head">
        <h2 id="lc-mh-health-title">These need your attention</h2>
      </div>
      <ul className="lc-mh__actions">
        <ActionRow
          data-section="wallet"
          data-warning={wallet.warning}
          icon="wallet"
          title={state === 'healthy' ? 'Your wallet is funded' : state === 'credit' ? 'Clear your wallet credit' : 'Recharge your wallet'}
          note={
            <>
              {`${wallet.value} ${state === 'credit' ? 'used on credit' : 'left'}. ${wallet.note}`}
              {wallet.warning && <Icon name="alert-triangle" size={14} />}
            </>
          }
          label="Add funds"
          onAct={() => alert('Add funds')}
        />
        <ActionRow
          data-warning={failed.warning}
          icon="message-circle"
          title={failed.warning ? 'Messages are failing' : 'Messages are getting through'}
          note={
            <>
              {`${failed.value} failed. ${failed.note}`}
              {failed.warning && <Icon name="alert-triangle" size={14} />}
            </>
          }
          label="See where messages fail"
          // Placeholder, like Add funds: there is no failure report to open yet.
          onAct={() => alert('See where messages fail')}
        />
        <ActionRow
          data-section="broadcast"
          icon="broadcast"
          title={scheduled ? `Next: ${next.value}` : 'No broadcast scheduled'}
          note={next.note}
          label="View scheduled broadcasts"
          onAct={onSchedule}
        />
      </ul>
    </section>
  );
}

export function MarketingHome() {
  const { select, screenStates, screenState, setScreenState } = useAppNavigation();
  const scroll = useScrollFade();
  const [periodId, setPeriodId] = useState<Period['id']>('month');
  const [status, setStatus] = useState('');
  const [section, setSection] = useState('overall');
  const scrollToSection = (id: string) => {
    const target = document.querySelector<HTMLElement>(`[data-section="${id}"]`);
    if (!target) return;
    // Focus shows which part was meant when two share a row, and moves a keyboard user there.
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  };
  const openSection = (id: string) => {
    setSection(id);
    scrollToSection(id);
  };
  const loading = useDemoLoading(`marketing-home:${periodId}`);
  const [bounds] = useState(customBounds);
  const [range, setRange] = useState({ from: bounds.from, to: bounds.max });
  const custom = periodId === 'custom' ? customPeriod(range.from, range.to) : null;
  const badRange = periodId === 'custom' && !custom;
  const period = custom ?? PERIODS.find((p) => p.id === periodId) ?? PERIODS[0];
  const zero = screenState === ZERO_STATE.id;
  const balance = DEMO_BALANCES[screenState] ?? HEALTH.balance;
  const Version = VERSIONS[screenState];

  const download = () => {
    const url = URL.createObjectURL(new Blob([summaryOf(period)], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `marketing-summary-${period.id}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    setStatus('Summary downloaded');
  };

  const title = zero ? 'Set up Marketing' : `Marketing, ${badRange ? 'custom dates' : period.title}`;
  const controls = (
    <>
      <div className="lc-mh__period">
        <SegmentedTabs
          size="sm"
          ariaLabel="Period"
          tabs={TABS}
          value={periodId}
          onChange={(id) => {
            setPeriodId(id);
            setStatus('');
          }}
        />
        {periodId === 'custom' && (
          <div className="lc-mh__range">
            {(['from', 'to'] as const).map((end) => (
              <label key={end}>
                {end === 'from' ? 'From' : 'To'}
                <input
                  type="date"
                  min={bounds.min}
                  max={bounds.max}
                  value={range[end]}
                  aria-invalid={badRange}
                  onChange={(e) => {
                    setRange({ ...range, [end]: e.currentTarget.value });
                    setStatus('');
                  }}
                />
              </label>
            ))}
          </div>
        )}
        {badRange && (
          <p className="lc-mh__muted" role="alert">
            Pick dates between {bounds.min} and {bounds.max}, with From on or before To.
          </p>
        )}
      </div>
      <div className="lc-mh__download">
        <span className="lc-mh__muted" role="status">
          {status}
        </span>
        {/* The other versions carry their own wallet, as approved. */}
        {!Version && <WalletChip balance={balance} />}
        <Button onClick={download} disabled={loading || badRange}>
          Download summary
        </Button>
      </div>
    </>
  );
  const switcher = screenStates.length > 1 && <StateSwitcher states={screenStates} value={screenState} onChange={setScreenState} />;

  const page = Version && !badRange ? (
    <Version period={period} title={title} controls={controls} onOpen={select} />
  ) : (
    <>
      <header className="lc-mh__header">
        <h1>{title}</h1>
        {!zero && controls}
      </header>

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
      ) : badRange ? null : loading ? (
        <p className="lc-mh__card lc-mh__muted" role="status">
          Loading your numbers…
        </p>
      ) : (
        <>
          <Answer period={period} onBreakdown={() => openSection('campaigns')} />
          <div className="lc-mh__split">
            <Suggestions
              suggestions={SUGGESTIONS}
              onOpen={select}
            />
            <Health balance={balance} failedPercent={screenState === 'messages-failing' ? 8.4 : undefined} onSchedule={() => select('broadcast')} />
          </div>
          <Sources period={period} />
          <div className="lc-mh__split lc-mh__split--wide-last">
            <SpendSplit period={period} />
            <ReturnChart period={period} />
          </div>
        </>
      )}
    </>
  );

  return (
    <>
      {/* Outside the page, so it keeps focus while the page below it is swapped. */}
      {switcher}
      {/* Keyed, so each version opens at its top. */}
      <div className="lc-mh-shell">
        {!Version && !zero && <SectionNav active={section} onOpen={openSection} />}
        <div key={screenState} className={Version ? 'lc-mho' : 'lc-mh'} data-version={screenState} aria-busy={loading} {...scroll}>
          {page}
        </div>
      </div>
    </>
  );
}

export default MarketingHome;
