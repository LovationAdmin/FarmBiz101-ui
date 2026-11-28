import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useSession } from '@/lib/session';
import { BottomNav } from '@/components/BottomNav';
import { LockScreen } from '@/components/LockScreen';
import { useLocked } from '@/lib/lock';
import Login from '@/screens/Login';
import Home from '@/screens/Home';
import Entry from '@/screens/Entry';

// Screens used less often load on demand: the first screen opens faster on low-end phones.
const Onboarding = lazy(() => import('@/screens/Onboarding'));
const History = lazy(() => import('@/screens/History'));
const Farm = lazy(() => import('@/screens/Farm'));
const Debts = lazy(() => import('@/screens/Debts'));
const Say = lazy(() => import('@/screens/Say'));
const Sms = lazy(() => import('@/screens/Sms'));
const Stock = lazy(() => import('@/screens/Stock'));
const ProductForm = lazy(() => import('@/screens/ProductForm'));
const ProductDetail = lazy(() => import('@/screens/ProductDetail'));

function Tabs() {
  return (
    <>
      <Outlet />
      <BottomNav />
    </>
  );
}

export default function App() {
  const { signedIn, farm } = useSession();
  const locked = useLocked();
  if (!signedIn) return <Login />;
  if (locked) return <LockScreen />;
  if (!farm) return <Suspense fallback={null}><Onboarding /></Suspense>;
  return (
    <Suspense fallback={null}>
    <Routes>
      <Route element={<Tabs />}>
        <Route index element={<Home />} />
        <Route path="stock" element={<Stock />} />
        <Route path="history" element={<History />} />
        <Route path="farm" element={<Farm />} />
      </Route>
      <Route path="add/:kind" element={<Entry />} />
      <Route path="edit/:id" element={<Entry />} />
      <Route path="debts" element={<Debts />} />
      <Route path="say" element={<Say />} />
      <Route path="sms" element={<Sms />} />
      <Route path="stock/new" element={<ProductForm />} />
      <Route path="stock/:id" element={<ProductDetail />} />
      <Route path="stock/:id/edit" element={<ProductForm />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}
