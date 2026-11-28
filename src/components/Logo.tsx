// The FarmBiz 101 wordmark with the wheat ear of the first app's logo.
export function WheatMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 56" className={className} aria-hidden="true" fill="currentColor">
      <path d="M19 54c0-12 .3-26 1.4-41" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <ellipse cx="21" cy="8" rx="3.2" ry="6.4" />
      <ellipse cx="14.5" cy="17" rx="3" ry="6.8" transform="rotate(-35 14.5 17)" />
      <ellipse cx="26.5" cy="17" rx="3" ry="6.8" transform="rotate(35 26.5 17)" />
      <ellipse cx="14" cy="27.5" rx="3" ry="6.8" transform="rotate(-35 14 27.5)" />
      <ellipse cx="26" cy="27.5" rx="3" ry="6.8" transform="rotate(35 26 27.5)" />
      <ellipse cx="13.5" cy="38" rx="3" ry="6.8" transform="rotate(-35 13.5 38)" />
      <ellipse cx="25.5" cy="38" rx="3" ry="6.8" transform="rotate(35 25.5 38)" />
    </svg>
  );
}

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-end gap-1.5 ${className}`} aria-label="FarmBiz 101">
      <WheatMark className="h-9 w-auto text-chalk-income" />
      <span className="text-[30px] font-extrabold leading-none tracking-tight text-chalk">FarmBiz</span>
      <span className="num text-[20px] leading-none text-harvest">101</span>
    </span>
  );
}
