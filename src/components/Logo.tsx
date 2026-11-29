import logo from '@/assets/logo-farmbiz.webp';

// The original FarmBiz 101 wordmark.
export function Logo({ className = 'h-10' }: { className?: string }) {
  return <img src={logo} alt="FarmBiz 101" className={`w-auto select-none ${className}`} draggable={false} />;
}
