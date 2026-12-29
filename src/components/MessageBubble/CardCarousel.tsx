import { useEffect, useRef, useState } from 'react';
import { useScrollFade } from '../../hooks/useScrollFade';
import { Icon } from '../icons';
import type { IconName } from '../iconPaths';
import { formatWhatsApp } from './formatWhatsApp';
import './CardCarousel.css';

export interface CardButton {
  type: 'reply' | 'url' | 'phone';
  label: string;
  url?: string;
}

/** One card, whichever kind of message it came from (bot-sent carousel, template, product cards). */
export interface MessageCard {
  title?: string;
  body?: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  buttons?: CardButton[];
}

export type CardLayout = 'carousel' | 'stack';

const BUTTON_ICONS: Record<CardButton['type'], IconName> = {
  reply: 'arrow-back-up',
  url: 'external-link',
  phone: 'phone',
};

// Card links come from bot and shop data, so anything but a web address stays unclickable.
const isWebUrl = (url?: string): url is string => /^https?:\/\//i.test(url ?? '');

function CardMedia({ card }: { card: MessageCard }) {
  const [broken, setBroken] = useState(false);
  const { mediaUrl, mediaType, title } = card;

  if (!mediaUrl || broken) {
    return (
      <div className="lc-card__media lc-card__media--missing">
        <Icon name="photo" aria-hidden="true" />
        <span>{mediaUrl ? "Image couldn't load here" : 'No image'}</span>
      </div>
    );
  }
  if (mediaType === 'video') {
    return (
      <video className="lc-card__media" src={mediaUrl} controls preload="metadata" aria-label={title ?? 'Card video'} />
    );
  }
  return <img className="lc-card__media" src={mediaUrl} alt={title ?? ''} onError={() => setBroken(true)} />;
}

function Card({ card }: { card: MessageCard }) {
  return (
    <li className="lc-card">
      <CardMedia key={card.mediaUrl} card={card} />
      <div className="lc-card__body">
        {card.title && <p className="lc-card__title">{formatWhatsApp(card.title)}</p>}
        {card.body && <p className="lc-card__text">{formatWhatsApp(card.body)}</p>}
      </div>
      {card.buttons?.map((button, i) => {
        const content = (
          <>
            <Icon name={BUTTON_ICONS[button.type]} aria-hidden="true" />
            <span>{button.label}</span>
          </>
        );
        // Only links do anything. Reply and call buttons belong to the customer.
        return button.type === 'url' && isWebUrl(button.url) ? (
          <a key={i} className="lc-card__button" href={button.url} target="_blank" rel="noopener noreferrer" title={button.label}>
            {content}
          </a>
        ) : (
          <div key={i} className="lc-card__button" title={button.label}>
            {content}
          </div>
        );
      })}
    </li>
  );
}

/** The cards under a bot message: side by side like a WhatsApp carousel, or stacked. */
export function CardCarousel({ cards, layout = 'carousel' }: { cards: MessageCard[]; layout?: CardLayout }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const scrollFade = useScrollFade();

  const measure = () => {
    const track = trackRef.current;
    if (!track) return;
    const start = track.scrollLeft <= 1;
    const end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
    setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  };

  useEffect(() => {
    measure();
    if (typeof ResizeObserver === 'undefined' || !trackRef.current) return;
    const observer = new ResizeObserver(measure);
    observer.observe(trackRef.current);
    return () => observer.disconnect();
  }, [cards, layout]);

  const overflows = layout === 'carousel' && !(edges.start && edges.end);

  const scrollByCard = (direction: 1 | -1) => {
    const track = trackRef.current;
    const [first, second] = (track?.children ?? []) as HTMLCollectionOf<HTMLElement>;
    // The distance between two cards' left edges, so the gap stays a CSS-only setting.
    if (track && second) track.scrollBy({ left: direction * (second.offsetLeft - first.offsetLeft) });
  };

  return (
    <div className="lc-card-carousel" data-layout={layout}>
      <ul
        ref={trackRef}
        className="lc-card-carousel__track"
        aria-label={`${cards.length} ${cards.length === 1 ? 'card' : 'cards'}`}
        tabIndex={overflows ? 0 : undefined}
        data-scrolling={scrollFade['data-scrolling']}
        onScroll={() => {
          measure();
          scrollFade.onScroll();
        }}
      >
        {cards.map((card, i) => (
          <Card key={i} card={card} />
        ))}
      </ul>
      {overflows &&
        ([-1, 1] as const).map((direction) => {
          const atEnd = direction === -1 ? edges.start : edges.end;
          return (
            // `aria-disabled` rather than `disabled`, so focus stays put on reaching the last card.
            <button
              key={direction}
              type="button"
              className="lc-card-carousel__arrow"
              data-direction={direction === -1 ? 'previous' : 'next'}
              aria-label={direction === -1 ? 'Previous card' : 'Next card'}
              aria-disabled={atEnd}
              onClick={() => !atEnd && scrollByCard(direction)}
            >
              <Icon name={direction === -1 ? 'chevron-left' : 'chevron-right'} />
            </button>
          );
        })}
    </div>
  );
}
