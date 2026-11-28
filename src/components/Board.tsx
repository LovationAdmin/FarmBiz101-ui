import type { ReactNode } from 'react';

// The market slate: dark green board, chalk lettering.
export function Board({ children }: { children: ReactNode }) {
  return (
    <header className="safe-top bg-board text-chalk">
      <div className="mx-auto max-w-xl px-5 pb-5 pt-3">{children}</div>
    </header>
  );
}
