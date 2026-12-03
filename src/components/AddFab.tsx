import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useVoiceHelp } from '@/lib/speak';

// The main action of a list, under the thumb, just above the bottom bar:
// one hand on a big phone cannot reach the top corner.
export function AddFab({ to, label }: { to: string; label: string }) {
  const say = useVoiceHelp();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(86px+env(safe-area-inset-bottom,0px))] z-20">
      <div className="mx-auto flex max-w-xl justify-end px-4">
        <Link to={to} onClick={() => say(label)}
          className="btn-primary pointer-events-auto min-h-[60px] rounded-full px-6 text-[17px] font-extrabold shadow-[0_8px_20px_-6px_rgb(27_27_58/0.45)]">
          <Plus className="h-6 w-6" strokeWidth={2.75} />{label}
        </Link>
      </div>
    </div>
  );
}
