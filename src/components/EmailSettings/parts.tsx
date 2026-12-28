/** Small layout pieces shared by the Email settings screens. */
import { useId, type ReactNode } from 'react';
import { Icon } from '../icons';

export function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId}>
      <div className="lc-es__heading">
        <h2 id={titleId} className="lc-es__title">{title}</h2>
        {description && <p className="lc-es__hint">{description}</p>}
      </div>
      {children}
    </section>
  );
}

/** Something risky but allowed. Announced when it appears. */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="lc-es__notice" role="status">
      <Icon name="alert-triangle" width={16} height={16} />
      <p>{children}</p>
    </div>
  );
}
