/** Version C. One picture, drawn to scale: what went in on the left, what it brought back on the right. */
import { useState, type CSSProperties } from 'react';
import { Avatar } from '../../Avatar';
import { Button } from '../../Button';
import { MessageBubble } from '../../MessageBubble';
import { formatWhatsApp } from '../../MessageBubble/formatWhatsApp';
import {
  SUGGESTIONS,
  campaignsOf,
  coverOf,
  demoNow,
  healthOf,
  ratio,
  returnPerRupee,
  rupees,
  spendBySource,
  totalsOf,
  type Period,
} from '../../../data/marketingHomeDemo';
import { CountingNotes } from '../CountingNotes';
import { AddFunds, WarningIcon, range, type OptionProps } from './shared';

/** Height of the larger side, in px. */
const TALL = 320;

function Picture({ period }: { period: Period }) {
  const { revenue, spend } = totalsOf(period);
  const scale = TALL / Math.max(revenue, spend);
  const perRupee = returnPerRupee(revenue, spend);
  const parts = spendBySource(period);

  // Each source runs from what its messages cost to what they sold. The plan fee pays for
  // both, so it sits in the bar but starts no band of its own.
  let from = (TALL - spend * scale) / 2;
  let to = (TALL - revenue * scale) / 2;
  const bands = period.sources.map((s) => {
    const [a, b, c, d] = [from, to, to + s.revenue * scale, from + s.cost * scale];
    from = d;
    to = c;
    return { name: s.name, path: `M0,${a} C50,${a} 50,${b} 100,${b} L100,${c} C50,${c} 50,${d} 0,${d} Z` };
  });

  return (
    <div className="lc-mho-c__picture" style={{ '--tall': `${TALL}px` } as CSSProperties}>
      <div className="lc-mho-c__in">
        <p>
          <span>You spent</span>
          <strong>{rupees(spend)}</strong>
        </p>
        <ul>
          {parts.map((p) => (
            <li key={p.label} data-source={p.source ?? 'fee'}>
              <span>
                {p.label}
                {p.source === null && <span className="lc-mho-c__shared">Shared by both</span>}
              </span>
              <span>{rupees(p.amount)}</span>
            </li>
          ))}
        </ul>
      </div>
      {/* The two ends are drawn to one scale. These say what it is; the heading says it in words. */}
      <span className="lc-mho-c__scale" aria-hidden="true">
        ₹1 <i style={{ height: spend * scale }} />
      </span>
      <span className="lc-mho-c__stake" aria-hidden="true">
        {parts.map((p) => (
          <i key={p.label} data-source={p.source ?? 'fee'} style={{ height: p.amount * scale }} />
        ))}
      </span>
      <svg viewBox={`0 0 100 ${TALL}`} preserveAspectRatio="none" aria-hidden="true">
        {bands.map((b) => (
          <path key={b.name} d={b.path} data-source={b.name} />
        ))}
      </svg>
      <ul className="lc-mho-c__out" style={{ height: revenue * scale }}>
        {period.sources.map((s) => (
          <li key={s.name} data-source={s.name} style={{ flexGrow: s.revenue }}>
            <div className="lc-mho-c__block">
              <span>{s.name}</span>
              <strong>{rupees(s.revenue)}</strong>
              <span>{ratio(returnPerRupee(s.revenue, s.cost) ?? 0)} per ₹1 of messages</span>
            </div>
            <ul aria-label={`Top ${s.name.toLowerCase()}`}>
              {campaignsOf(s).map((c) => (
                <li key={c.name}>
                  <span>{c.name}</span>
                  <span>{rupees(c.revenue)}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
        <li className="lc-mho-c__scale" data-end="out" aria-hidden="true">
          <i /> {perRupee !== null && ratio(perRupee)}
        </li>
      </ul>
    </div>
  );
}

/** What could stop the next send: the wallet first, then the share of messages that failed. */
function Status({ onOpen }: { onOpen: OptionProps['onOpen'] }) {
  const now = demoNow();
  const { wallet, failed, next } = healthOf(now);
  const cover = coverOf(now);
  return (
    <section aria-label="Before your next send" data-anchor="marketing-home-health">
      <div className="lc-mho-c__status" data-warning={wallet.warning}>
        {wallet.warning && <WarningIcon />}
        <p>
          <strong>{wallet.value} left in your wallet</strong>
          <span>
            {wallet.note}. {cover ? `${cover}, ` : `${next.label}: `}
            <button type="button" onClick={() => onOpen('broadcast')}>
              {next.value}
            </button>
            {cover && ` on ${next.note}`}.
          </span>
        </p>
        <AddFunds low={wallet.warning} />
      </div>
      <p className="lc-mho-c__failed" data-warning={failed.warning}>
        {failed.warning && <WarningIcon />}
        {failed.value} of messages failed, {failed.note.toLowerCase()}
      </p>
    </section>
  );
}

function SendNext({ onOpen }: { onOpen: OptionProps['onOpen'] }) {
  const [chosenId, setChosenId] = useState(SUGGESTIONS[0].id);
  const chosen = SUGGESTIONS.find((s) => s.id === chosenId) ?? SUGGESTIONS[0];
  // One solid button at a time: while the wallet is low, adding funds comes first.
  const low = healthOf(demoNow()).wallet.warning;
  return (
    <section className="lc-mho-c__send" aria-labelledby="lc-mho-c-send" data-anchor="marketing-home-grow">
      <div>
        <h2 id="lc-mho-c-send">What to send next</h2>
        <fieldset>
          <legend className="lc-mho__sr-only">Pick an idea to see its message</legend>
          {SUGGESTIONS.map((s) => (
            <label key={s.id}>
              <input type="radio" name="lc-mho-c-idea" checked={s.id === chosen.id} onChange={() => setChosenId(s.id)} />
              <span>
                <strong>{s.title}</strong>
                <span className="lc-mho-c__estimate">
                  {range(s)} in sales, for about {rupees(s.cost)}
                </span>
                <span>{s.how}</span>
              </span>
            </label>
          ))}
        </fieldset>
      </div>
      <div className="lc-mho-c__preview">
        <div className="lc-mho-c__store">
          <Avatar size={32} radius="xl" variant="filled">
            YS
          </Avatar>
          Your store
        </div>
        <div className="lc-mho-c__chat">
          {/* From the customer's side: a white bubble with no delivery ticks, as nothing has been sent. */}
          <MessageBubble key={chosen.id} side="customer" variant={chosen.image ? 'media' : 'text'} media={chosen.image && [chosen.image]}>
            {formatWhatsApp(chosen.message)}
          </MessageBubble>
        </div>
        <footer>
          <p>A first draft. You can change it before it goes out.</p>
          <Button variant={low ? 'outline' : 'filled'} onClick={() => onOpen(chosen.opens)}>
            {chosen.button}
          </Button>
        </footer>
      </div>
    </section>
  );
}

export function MoneyFlow({ period, title, controls, onOpen }: OptionProps) {
  const { revenue, spend, change } = totalsOf(period);
  const perRupee = returnPerRupee(revenue, spend);
  return (
    <div className="lc-mho-c">
      <header className="lc-mho__header">
        <h1>{title}</h1>
        {controls}
      </header>

      <section aria-labelledby="lc-mho-c-answer" data-anchor="marketing-home-return">
        <div className="lc-mho-c__answer">
          <h2 id="lc-mho-c-answer">
            {perRupee === null ? 'Nothing spent yet' : <>Every ₹1 brought back <strong>{ratio(perRupee)}</strong> in sales</>}
          </h2>
          <p>
            {rupees(revenue)} from {period.orders.toLocaleString('en-IN')} orders
            {change !== null && (
              <>
                {', '}
                <strong data-down={change < 0}>{change === 0 ? 'level' : `${Math.abs(change)}% ${change > 0 ? 'up' : 'down'}`}</strong>
                {change === 0 ? ' with ' : ' on '}
                {period.comparedWith}
              </>
            )}{' '}
            <CountingNotes />
          </p>
        </div>
        <Picture period={period} />
      </section>

      <Status onOpen={onOpen} />

      <SendNext onOpen={onOpen} />
    </div>
  );
}
