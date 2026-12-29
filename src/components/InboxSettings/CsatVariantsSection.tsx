/**
 * The CSAT variants list at the foot of the CSAT tab. Switching a variant on or off and deleting
 * one take effect at once; adding and editing open the variant's own page.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../Button';
import { Modal } from '../Modal';
import { variantStatus, type CsatField, type CsatVariant } from './csatVariants';
import type { InboxCsat } from './InboxCsatTab';
import { SectionHeading } from './InboxSettingsSections';

export interface CsatVariantsProps {
  /** This inbox's single-select conversation custom fields. */
  fields: CsatField[];
  /** The screen state: 'data', 'loading', 'error' or 'view-only'. */
  state: string;
  /** Opens a variant's page by id, or 'new'. */
  onOpen: (id: string) => void;
  onRetry: () => void;
  onGoToCustomFields: () => void;
  /** The variant whose page was just left: its row is scrolled to, and says so if it was saved. */
  returnedFrom?: { id: string; saved: boolean };
}

function VariantRow({
  variant,
  csat,
  fields,
  readOnly,
  returned,
  onToggle,
  onEdit,
  onDelete,
}: {
  variant: CsatVariant;
  csat: InboxCsat;
  fields: CsatField[];
  readOnly: boolean;
  returned?: { saved: boolean };
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const reasonId = useId();
  const status = variantStatus(variant, csat.variants.filter((v) => v.id !== variant.id), csat, fields);
  const cannotSwitchOn = !variant.on && !!status.blocked;
  // Instructions are only for someone who can follow them.
  const parts = readOnly ? [status.notSent] : cannotSwitchOn ? [status.blocked] : [status.notSent, status.notSent && status.blocked];
  const reason = [...new Set(parts.filter(Boolean))].join(' ');
  const ref = useRef<HTMLLIElement>(null);
  const [arrived] = useState(!!returned);
  useEffect(() => {
    if (arrived) ref.current?.scrollIntoView?.({ block: 'center' });
  }, [arrived]);
  return (
    <li ref={ref} className="lc-inbs__variant">
      <div className="lc-inbs__row-label">
        <div className="lc-inbs__section-title-row">
          <bdi className="lc-inbs__label">{variant.name}</bdi>
          {status.needsUpdate && <span className="lc-inbs__tag">Needs update</span>}
          {status.notSent && <span className="lc-inbs__tag">Not being sent</span>}
          {returned?.saved && <span className="lc-inbs__row-desc" role="status">Saved</span>}
        </div>
        <p className="lc-inbs__row-desc">{status.condition}</p>
        {reason && (
          <p id={reasonId} className="lc-inbs__row-desc">{reason}</p>
        )}
      </div>
      {readOnly ? (
        <span className="lc-inbs__row-desc">{variant.on ? 'On' : 'Off'}</span>
      ) : (
        <div className="lc-inbs__variant-actions">
          <button
            type="button"
            role="switch"
            aria-checked={variant.on}
            aria-label={`Send the ${variant.name} variant`}
            aria-describedby={reason ? reasonId : undefined}
            disabled={cannotSwitchOn}
            className="lc-inbs__switch-track"
            onClick={onToggle}
          >
            <span className="lc-inbs__switch-thumb" />
          </button>
          <Button variant="default" size="xs" aria-label={`Edit ${variant.name}`} onClick={onEdit}>Edit</Button>
          <Button variant="default" color="red" size="xs" aria-label={`Delete ${variant.name}`} onClick={onDelete}>Delete</Button>
        </div>
      )}
    </li>
  );
}

export function CsatVariantsSection({
  csat,
  onChange,
  fields,
  state,
  onOpen,
  onRetry,
  onGoToCustomFields,
  returnedFrom,
  savedWithPage = false,
}: CsatVariantsProps & {
  csat: InboxCsat;
  onChange: (variants: CsatVariant[]) => void;
  /** Changes wait for the page's Save, as on a CSAT configuration, instead of applying at once. */
  savedWithPage?: boolean;
}) {
  // `open` is separate so the dialog keeps its variant's name while it closes.
  const [deleting, setDeleting] = useState<{ variant: CsatVariant; open: boolean } | null>(null);
  const closeDialog = () => setDeleting((d) => d && { ...d, open: false });
  const { variants } = csat;
  const readOnly = state === 'view-only';
  const ready = state !== 'loading' && state !== 'error';
  const canAdd = csat.enabled && csat.format === 'embedded' && fields.length > 0;

  const cannotAdd = !fields.length
    ? 'Variants are picked by a single-select conversation custom field, and this inbox has none yet.'
    : !csat.enabled
      ? 'Turn CSAT on to add variants.'
      : csat.format === 'link'
        ? 'Variants need Embedded CSAT. Change the CSAT format above to add one.'
        : '';
  const emptyText = cannotAdd || 'No variants yet. Add one to send a different survey, for example in another language.';
  // With rows showing, nothing else would say why Add variant is greyed out.
  const why = variants.length && cannotAdd ? ` ${cannotAdd}` : '';

  return (
    <section className="lc-inbs__group" aria-label="CSAT variants">
      <SectionHeading
        title="CSAT variants"
        description={
          savedWithPage
            ? `Sent instead of this survey when a chat matches. Changes are saved when you press Save.${why}`
            : `Sent instead of any other survey when a chat matches. Changes to variants save right away, without Update.${why}`
        }
        isNew
        action={
          ready && !readOnly && (
            <Button size="sm" disabled={!canAdd} onClick={() => onOpen('new')}>Add variant</Button>
          )
        }
      />
      <div className="lc-inbs__table">
        {state === 'loading' ? (
          <p className="lc-inbs__empty" role="status">Loading variants…</p>
        ) : state === 'error' ? (
          <div className="lc-inbs__empty" role="alert">
            <span>Couldn't load the variants.</span>
            <Button variant="default" size="xs" onClick={onRetry}>Retry</Button>
          </div>
        ) : !variants.length ? (
          <div className="lc-inbs__empty">
            <span>{emptyText}</span>
            {!fields.length && !readOnly && (
              <Button variant="default" size="xs" textTransform="none" onClick={onGoToCustomFields}>Go to Custom fields</Button>
            )}
          </div>
        ) : (
          <ul className="lc-inbs__variants">
            {variants.map((variant) => (
              <VariantRow
                key={variant.id}
                variant={variant}
                csat={csat}
                fields={fields}
                readOnly={readOnly}
                returned={returnedFrom?.id === variant.id ? returnedFrom : undefined}
                onToggle={() => onChange(variants.map((v) => (v.id === variant.id ? { ...v, on: !v.on } : v)))}
                onEdit={() => onOpen(variant.id)}
                onDelete={() => setDeleting({ variant, open: true })}
              />
            ))}
          </ul>
        )}
      </div>
      <Modal
        open={!!deleting?.open}
        onClose={closeDialog}
        title={`Delete the ${deleting?.variant.name ?? ''} variant?`}
        description={`Chats that match it get the usual survey ${savedWithPage ? 'once you save' : 'from now on'}. Surveys already sent are not changed.`}
        footer={
          <>
            <Button variant="default" onClick={closeDialog}>Cancel</Button>
            <Button
              color="red"
              onClick={() => {
                onChange(variants.filter((v) => v.id !== deleting?.variant.id));
                closeDialog();
              }}
            >
              Delete
            </Button>
          </>
        }
      />
    </section>
  );
}
