import { useI18n } from '@/i18n';
import { useStock } from '@/lib/hooks';
import { useSession } from '@/lib/session';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ShopCard } from '@/components/ShopCard';

// The public shop link and the orders it brings, on their own screen.
export default function Shop() {
  const { t } = useI18n();
  const { farm } = useSession();
  const stock = useStock(farm?.id) ?? [];
  return (
    <div className="min-h-[100dvh] pb-10">
      <ScreenHeader motif="kente-ewe" title={t('shop.title')} back="/stock" />
      <main className="mx-auto max-w-xl px-4 pt-2">
        <ShopCard itemsForSale={stock.filter((p) => p.forSale && p.price && p.onHand > 0).length} />
      </main>
    </div>
  );
}
