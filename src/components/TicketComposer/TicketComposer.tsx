/**
 * TicketComposer — LimeChat design system (Figma node 8985:37228
 * "ticket_input", `Default` + `Private note` property states), the reply
 * box beneath an open ticket's conversation.
 *
 *   <TicketComposer
 *     mode={mode} onModeChange={setMode}
 *     value={draft} onChange={setDraft}
 *     maxLength={1000}
 *     onSend={() => send(draft)}
 *   />
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Button } from '../Button';
import { Modal } from '../Modal';
import { SegmentedTabs } from '../SegmentedTabs';
import type { TicketChannel } from '../TicketListItem';
import { AttachmentTiles } from './AttachmentTiles';
import { AiImproveToolbar, type AiImproveStyle } from './AiImproveToolbar';
import { FormattingToolbar, keepFocus } from './FormattingToolbar';
import { MODE_CONFIG, ModeTabs, type TicketComposerMode } from './ModeTabs';
import { useFileDrop } from './useFileDrop';
import { useTextHistory } from './useTextHistory';
import { applyFormat, supportsFormatting, type TextFormat } from './textFormat';
import { TEMPLATE_FILTERS, inCategory, parseSearch, stepFilter, type TemplateFilter } from './templateCategories';
import { CannedResponsesDrawer, type CannedResponseOption } from './CannedResponsesDrawer';
import { iconProps } from '../iconProps';
import { Icon, CloseIcon } from '../icons';
import './TicketComposer.css';

export type { TicketComposerMode };

const MicIcon = () => (
  <svg {...iconProps()}>
    <path d="M9 2m0 3a3 3 0 0 1 3 -3h0a3 3 0 0 1 3 3v5a3 3 0 0 1 -3 3h0a3 3 0 0 1 -3 -3z" />
    <path d="M5 10a7 7 0 0 0 14 0" />
    <path d="M8 21l8 0" />
    <path d="M12 17l0 4" />
  </svg>
);
/** A reply carries at most this many files, however they were added. */
const MAX_ATTACHMENTS = 5;

/** "/" followed by a shortcut so far, e.g. "/gree" — the whole draft, so a "/" mid-sentence stays a "/". */
const SLASH_COMMAND = /^\/[\w-]*$/;

export interface TicketComposerProps {
  mode?: TicketComposerMode;
  onModeChange?: (mode: TicketComposerMode) => void;
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
  /** Segmented control size: control heights 24 / 32 / 40 / 48 / 56 px. */
  tabSize?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  onMic?: () => void;
  onEmoji?: () => void;
  onSend?: () => void;
  /** Rewrites the draft with AI in the chosen style; the button is disabled while the box is empty. */
  onAiImprove?: (style: AiImproveStyle) => void;
  /** Replies the drawer offers; opened by the Canned responses button or by typing "/". */
  cannedResponses?: CannedResponseOption[];
  /** Where the reply goes; decides which formatting markers the toolbar writes (none for Instagram and SMS). */
  channel?: TicketChannel;
  /** Approved templates the Templates button offers, each with a serial `code`. */
  templates?: CannedResponseOption[];
}

export function TicketComposer({
  mode = 'reply',
  onModeChange,
  value,
  onChange,
  maxLength = 1000,
  tabSize = 'sm',
  onMic,
  onEmoji,
  onSend,
  onAiImprove,
  cannedResponses = [],
  channel,
  templates = [],
}: TicketComposerProps) {
  const [focused, setFocused] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  // Bumped each time a file is turned away, so the notice shows again (and its timer restarts) on every attempt.
  const [limitNotice, setLimitNotice] = useState(0);
  useEffect(() => {
    if (limitNotice === 0) return;
    const timer = setTimeout(() => setLimitNotice(0), 4000);
    return () => clearTimeout(timer);
  }, [limitNotice]);
  const isNote = mode === 'note';

  const rootRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const drawerId = useId();
  // "/" opens the canned list and the Templates button the template list. Either way the box doubles as the
  // search field: text after "/" searches canned responses, any text searches templates.
  const [drawer, setDrawer] = useState<'canned' | 'templates' | null>(null);
  const drawerOpen = drawer !== null;
  const [activeIndex, setActiveIndex] = useState(0);
  const [category, setCategory] = useState<TemplateFilter>('All');
  // The formatting and AI rows are exclusive: opening one closes the other.
  const [openRow, setOpenRow] = useState<'format' | 'ai' | null>(null);
  const formatOpen = openRow === 'format';
  const aiOpen = openRow === 'ai' && value.trim() !== '';
  const toggleRow = (row: 'format' | 'ai') => setOpenRow((current) => (current === row ? null : row));
  const canFormat = !isNote && supportsFormatting(channel);
  const history = useTextHistory(value, onChange);

  const aiToggleRef = useRef<HTMLButtonElement>(null);

  const format = (kind: TextFormat) => {
    const box = textareaRef.current;
    if (!box || !channel) return;
    history.record(false);
    const next = applyFormat(value, box.selectionStart, box.selectionEnd, kind, channel);
    onChange(next.value);
    // The new value lands on the next render; put the selection back after it.
    requestAnimationFrame(() => {
      box.focus();
      box.setSelectionRange(next.selectionStart, next.selectionEnd);
    });
  };
  const search = drawer === 'templates' ? parseSearch(value.trimStart()) : null;
  const query = search
    ? search.rest.trim().toLowerCase()
    : SLASH_COMMAND.test(value)
      ? value.slice(1).toLowerCase().replace(/[-_]/g, ' ')
      : '';
  // A typed filter ("in:utility") wins over the tab picked before it.
  const activeCategory = search?.filter ?? category;
  const matches = (drawer === 'templates' ? templates : cannedResponses).filter(
    (r) => r.name.toLowerCase().includes(query) || r.code?.includes(query),
  );
  // The category tab narrows the templates on top of whatever is typed; its counts follow the search.
  const shown = drawer === 'templates' ? inCategory(matches, activeCategory) : matches;
  const active = Math.min(activeIndex, shown.length - 1);

  const closeDrawer = () => setDrawer(null);
  const openDrawer = (kind: 'canned' | 'templates') => {
    // Each drawer starts from a clean box: canned responses from a "/", templates from empty (it then reads
    // "Search for templates"). Whatever was typed is replaced, and typing on narrows the list.
    const start = kind === 'canned' ? '/' : '';
    if (value !== start) {
      history.record(false);
      onChange(start);
    }
    setDrawer(kind);
    setCategory('All');
    setActiveIndex(0);
    textareaRef.current?.focus();
  };

  const changeCategory = (next: TemplateFilter) => {
    setCategory(next);
    setActiveIndex(0);
    // Picking a tab drops a typed filter, which would otherwise override it.
    if (search && search.rest !== value.trimStart()) {
      history.record(false);
      onChange(search.rest);
    }
  };

  const handleChange = (next: string) => {
    // A lone "\" opens the templates drawer, as "/" opens canned responses.
    if (next === '\\' && !isNote) {
      openDrawer('templates');
      return;
    }
    history.record(true);
    onChange(next);
    // Typing "/" opens the canned drawer and narrows it; other text there means the agent is writing, not searching.
    // The templates drawer stays open while typing, until a pick, Esc or a click outside.
    setDrawer((current) => (current === 'templates' ? current : SLASH_COMMAND.test(next) ? 'canned' : null));
    setActiveIndex(0);
  };

  const pickCanned = (option: CannedResponseOption) => {
    const isTemplate = drawer === 'templates';
    // A template's picture and text are one message: if the picture won't fit, take neither.
    if (isTemplate && option.attachment && attachments.length >= MAX_ATTACHMENTS) {
      setLimitNotice((n) => n + 1);
      return;
    }
    history.record(false);
    // ponytail: the demo has no picture data, so the image is an empty file carrying only its name.
    if (option.attachment) addFiles([new File([], option.attachment)]);
    // An image canned response is the picture alone, so only the search text that found it is dropped.
    if (!option.attachment || isTemplate) onChange(option.message);
    else if (SLASH_COMMAND.test(value)) onChange('');
    closeDrawer();
    textareaRef.current?.focus();
  };

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && ['z', 'y'].includes(e.key.toLowerCase())) {
      e.preventDefault();
      if (e.key.toLowerCase() === 'y' || e.shiftKey) history.redo();
      else history.undo();
      return;
    }
    // Enter and the arrows belong to the input method while it is composing a word.
    if (!drawerOpen || e.nativeEvent.isComposing) return;
    // Left and right only switch tabs while there is no text for the caret to move through.
    const plainKey = !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey;
    if (drawer === 'templates' && value === '' && plainKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      changeCategory(stepFilter(activeCategory, e.key === 'ArrowRight' ? 1 : -1));
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (shown.length > 0) setActiveIndex((active + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length);
    } else if (e.key === 'Enter' && (shown[active] || drawer === 'templates')) {
      e.preventDefault(); // with no match, a new line would only be added to the search text
      if (shown[active]) pickCanned(shown[active]);
    }
  };

  useEffect(() => {
    if (!drawerOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) closeDrawer();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [drawerOpen]);
  const placeholder = MODE_CONFIG[mode].placeholder;
  // The counter only appears once the draft is within reach of the limit.
  const showCounter = !isNote && value.length >= maxLength * 0.8;

  const addFiles = (files: File[]) => {
    if (files.length > MAX_ATTACHMENTS - attachments.length) setLimitNotice((n) => n + 1);
    if (files.length > 0) setAttachments((prev) => [...prev, ...files].slice(0, MAX_ATTACHMENTS)); // extras are dropped
  };

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    addFiles(Array.from(e.target.files ?? []));
    e.target.value = ''; // lets the same file be chosen again
  };

  // Dragging files over the composer turns the reply box into a dropzone.
  const { dragging, dropHandlers } = useFileDrop(addFiles);

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
    setPreviewIndex((current) => (current === index ? null : current));
  };

  const handleSend = () => {
    onSend?.();
    setAttachments([]);
    history.reset();
  };

  const previewUrls = useMemo(
    () => attachments.map((file) => (file.type.startsWith('image/') ? URL.createObjectURL(file) : '')),
    [attachments],
  );
  useEffect(() => () => previewUrls.forEach((url) => url && URL.revokeObjectURL(url)), [previewUrls]);

  const previewFile = previewIndex !== null ? attachments[previewIndex] : null;
  const previewUrl = previewIndex !== null ? previewUrls[previewIndex] : undefined;

  return (
    <>
    <div
      ref={rootRef}
      className="lc-ticket-composer"
      data-mode={mode}
      data-focused={focused || undefined}
      onKeyDown={(e) => {
        // Escape closes the drawer, from the textarea or from any control inside.
        if (e.key !== 'Escape' || !drawerOpen || e.defaultPrevented) return;
        e.preventDefault();
        closeDrawer();
        textareaRef.current?.focus();
      }}
      {...dropHandlers}
    >
      {dragging && (
        <div className="lc-ticket-composer__dropzone" aria-hidden="true">
          <Icon name="paperclip" size={20} />
          <span>Drop files to attach</span>
          <span className="lc-ticket-composer__dropzone-hint">Up to {MAX_ATTACHMENTS} files</span>
        </div>
      )}

      {limitNotice > 0 && (
        <div className="lc-ticket-composer__notice" role="status">
          {MAX_ATTACHMENTS} files can be added as attachments
          <button type="button" aria-label="Dismiss" onClick={() => setLimitNotice(0)}>
            <CloseIcon size={12} />
          </button>
        </div>
      )}

      {drawerOpen && (
        <CannedResponsesDrawer
          id={drawerId}
          label={drawer === 'templates' ? 'Templates' : 'Canned responses'}
          options={shown}
          query={query}
          activeIndex={active}
          onActiveChange={setActiveIndex}
          onPick={pickCanned}
          listKey={activeCategory}
          header={
            drawer === 'templates' && templates.length > 0 ? (
              <div className="lc-ticket-composer__category-bar">
                <SegmentedTabs
                  ariaLabel="Template category"
                  className="lc-ticket-composer__categories"
                  tabs={TEMPLATE_FILTERS.map((id) => ({ id, label: id, badge: inCategory(matches, id).length }))}
                  value={activeCategory}
                  onChange={changeCategory}
                />
                <span className="lc-ticket-composer__shortcut-hint">
                  Type <kbd>in:utility</kbd> to filter
                </span>
                <span className="lc-ticket-composer__sr-only" aria-live="polite">
                  {activeCategory}: {shown.length} {shown.length === 1 ? 'template' : 'templates'}
                </span>
              </div>
            ) : undefined
          }
          emptyMessage={
            // Only when another tab has a match: otherwise "All" would be just as empty.
            drawer === 'templates' && activeCategory !== 'All' && matches.length > 0 ? (
              <>
                No {activeCategory.toLowerCase()} templates found.{' '}
                <button
                  type="button"
                  className="lc-ticket-composer__show-all"
                  onClick={() => {
                    changeCategory('All');
                    textareaRef.current?.focus();
                  }}
                >
                  Show all
                </button>
              </>
            ) : drawer === 'templates' && templates.length === 0 ? (
              'No approved templates yet'
            ) : undefined
          }
        />
      )}

      {attachments.length > 0 && (
        <AttachmentTiles files={attachments} previewUrls={previewUrls} onPreview={setPreviewIndex} onRemove={removeAttachment} />
      )}

      <div className="lc-ticket-composer__input-row">
        <textarea
          ref={textareaRef}
          className="lc-ticket-composer__textarea"
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={handleTextareaKeyDown}
          aria-controls={drawerOpen ? drawerId : undefined}
          aria-activedescendant={drawerOpen && shown.length > 0 ? `${drawerId}-${active}` : undefined}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={drawer === 'templates' ? 'Search for templates' : placeholder}
          aria-label={placeholder}
          rows={1}
          maxLength={maxLength}
        />
        {drawer === 'canned' && value === '/' && (
          // A textarea placeholder only shows when empty, so this prompt trails the "/" itself.
          <div className="lc-ticket-composer__slash-hint" aria-hidden="true">
            <span>/</span>Search for canned responses
          </div>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
        onChange={handleFilesSelected}
        style={{ display: 'none' }}
      />

      <AiImproveToolbar
        open={aiOpen}
        toggleRef={aiToggleRef}
        containerRef={rootRef}
        onSelect={(style) => {
          onAiImprove?.(style);
          setOpenRow(null);
        }}
      />

      <div className="lc-ticket-composer__options">
        <div className="lc-ticket-composer__start">
          <ModeTabs
            mode={mode}
            onModeChange={(next) => {
              closeDrawer(); // templates can't go into a private note
              onModeChange?.(next);
            }}
            size={tabSize}
          />
          {canFormat && (
            // Aa and its options share one pill, so the options read as the Aa button unfolding.
            <div className="lc-ticket-composer__format-group" data-open={formatOpen || undefined}>
              <button
                type="button"
                className="lc-ticket-composer__icon-btn lc-ticket-composer__format-toggle"
                aria-label="Formatting options"
                title="Formatting options"
                aria-pressed={formatOpen}
                disabled={value.trim() === ''}
                onMouseDown={keepFocus}
                onClick={() => toggleRow('format')}
              >
                Aa
              </button>
              <FormattingToolbar open={formatOpen} onFormat={format} />
            </div>
          )}
          <button type="button" className="lc-ticket-composer__icon-btn" aria-label="Insert emoji" onClick={onEmoji}>
            <Icon name="mood-smile" />
          </button>
          <button
            type="button"
            ref={aiToggleRef}
            className="lc-ticket-composer__icon-btn"
            aria-label="Improve with AI"
            title="Improve with AI"
            aria-pressed={aiOpen}
            disabled={value.trim() === ''}
            onClick={() => toggleRow('ai')}
          >
            <Icon name="sparkle" />
          </button>
        </div>

        {showCounter && (
          <div className="lc-ticket-composer__counter">
            {value.length} / {maxLength}
          </div>
        )}

        <div className="lc-ticket-composer__end">
          <div className="lc-ticket-composer__icons">
            {!isNote && (
              <button
                type="button"
                className="lc-ticket-composer__icon-btn"
                aria-label="Canned responses"
                title="Canned responses"
                aria-haspopup="listbox"
                aria-pressed={drawer === 'canned'}
                onClick={() => openDrawer('canned')}
              >
                <Icon name="message-circle" />
              </button>
            )}
            {!isNote && (
              <button
                type="button"
                className="lc-ticket-composer__icon-btn"
                aria-label="Templates"
                title="Templates"
                aria-haspopup="listbox"
                aria-pressed={drawer === 'templates'}
                onClick={() => openDrawer('templates')}
            >
                <Icon name="layout" />
              </button>
            )}
            {!isNote && (
              <button type="button" className="lc-ticket-composer__icon-btn" aria-label="Record voice note" onClick={onMic}>
                <MicIcon />
              </button>
            )}
            <button
              type="button"
              className="lc-ticket-composer__icon-btn"
              aria-label="Attach file"
              title={attachments.length >= MAX_ATTACHMENTS ? `You can attach up to ${MAX_ATTACHMENTS} files` : 'Attach file'}
              disabled={attachments.length >= MAX_ATTACHMENTS}
              onClick={() => fileInputRef.current?.click()}
            >
              <Icon name="paperclip" />
            </button>
          </div>

          {/* While a drawer is open the box holds search text, which must not be sent. */}
          <Button variant="filled" color={isNote ? 'yellow' : 'primary'} size="sm" disabled={drawerOpen} onClick={handleSend}>
            {isNote ? 'Save' : 'Reply'}
          </Button>
        </div>
      </div>
    </div>

    {previewFile && (
      <Modal open onClose={() => setPreviewIndex(null)} title="" width={600} className="lc-ticket-composer__preview-modal">
        <div className="lc-ticket-composer__preview-frame">
          <img src={previewUrl} alt={previewFile.name} className="lc-ticket-composer__preview-image" />
          <button
            type="button"
            className="lc-ticket-composer__preview-close"
            aria-label="Close"
            onClick={() => setPreviewIndex(null)}
          >
            <CloseIcon size={14} />
          </button>
        </div>
      </Modal>
    )}
    </>
  );
}

export default TicketComposer;
