import type { ReactNode } from 'react';

/** A full-bleed working demonstration inside a case study. */
export const Demo = ({ className, tone, children }: { className: string; tone: 'dark' | 'light'; children: ReactNode }) => <section className={`demo ${className}`} data-tone={tone} aria-label="Demonstration"><div className="set">{children}</div></section>;
