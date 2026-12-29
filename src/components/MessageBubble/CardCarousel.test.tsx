import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MessageBubble } from './MessageBubble';
import { formatWhatsApp } from './formatWhatsApp';

const card = { title: 'Matte Lipstick', mediaUrl: '/photo.jpg' };

describe('MessageBubble carousel', () => {
  it('shows the message, its cards, and only web links as clickable', () => {
    render(
      <MessageBubble
        variant="carousel"
        cards={[
          {
            ...card,
            buttons: [
              { type: 'url', label: 'Buy now', url: 'https://example.com' },
              { type: 'url', label: 'Unsafe', url: 'javascript:alert(1)' },
              { type: 'reply', label: 'See reviews' },
            ],
          },
          card,
        ]}
      >
        Some picks
      </MessageBubble>,
    );
    expect(screen.getByText('Some picks')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: '2 cards' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Buy now' })).toHaveAttribute('href', 'https://example.com');
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('says so when an image is missing or fails to load', () => {
    render(<MessageBubble variant="carousel" cards={[card, { title: 'Lip Tint' }]} />);
    expect(screen.getByText('No image')).toBeInTheDocument();
    fireEvent.error(screen.getByRole('img', { name: 'Matte Lipstick' }));
    expect(screen.getByText("Image couldn't load here")).toBeInTheDocument();
  });

  it('offers arrows only when the cards overflow', () => {
    const width = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(900);
    const scrollBy = vi.fn();
    HTMLElement.prototype.scrollBy = scrollBy;
    render(<MessageBubble variant="carousel" cards={[card, card, card]} />);

    expect(screen.getByRole('button', { name: 'Previous card' })).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Next card' }));
    expect(scrollBy).toHaveBeenCalledTimes(1);
    width.mockRestore();
  });

  it('says a failed message was not delivered', () => {
    render(<MessageBubble variant="carousel" status="failed" failedReason="too long" cards={[card]} />);
    expect(screen.getByText('Not delivered: too long')).toBeInTheDocument();
  });
});

describe('formatWhatsApp', () => {
  const html = (text: string) => render(<p>{formatWhatsApp(text)}</p>).container.firstElementChild?.innerHTML;

  it('formats WhatsApp markers', () => {
    expect(html('*bold* _it_ ~old~ ```a*b```')).toBe('<strong>bold</strong> <em>it</em> <s>old</s> <code>a*b</code>');
  });

  it('keeps the stray asterisks a customer sees from markdown bold', () => {
    expect(html('**₹899**')).toBe('<strong>*₹899*</strong>');
  });

  it('leaves markers inside words and sums alone', () => {
    expect(html('snake_case_id 2*3*4 a * b')).toBe('snake_case_id 2*3*4 a * b');
  });
});
