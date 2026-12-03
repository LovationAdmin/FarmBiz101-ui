import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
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
const Accounts = lazy(() => import('@/screens/Accounts'));
const Import = lazy(() => import('@/screens/Import'));
const Farm = lazy(() => import('@/screens/Farm'));
const Debts = lazy(() => import('@/screens/Debts'));
const Say = lazy(() => import('@/screens/Say'));
const Sms = lazy(() => import('@/screens/Sms'));
const PublicShop = lazy(() => import('@/screens/PublicShop'));
const Orders = lazy(() => import('@/screens/Orders'));
const Stock = lazy(() => import('@/screens/Stock'));
const ProductForm = lazy(() => import('@/screens/ProductForm'));
const ProductDetail = lazy(() => import('@/screens/ProductDetail'));
const Shop = lazy(() => import('@/screens/Shop'));
const Advisor = lazy(() => import('@/screens/Advisor'));
const Projects = lazy(() => import('@/screens/Projects'));
const ProjectEdit = lazy(() => import('@/screens/ProjectForm'));
const ProjectView = lazy(() => import('@/screens/ProjectDetail'));
const Team = lazy(() => import('@/screens/Team'));
const Weather = lazy(() => import('@/screens/Weather'));
const Work = lazy(() => import('@/screens/Work'));
const Setup = lazy(() => import('@/screens/Setup'));

function Tabs() {
  return (
    <>
      <Outlet />
      <BottomNav />
    </>
  );
}

export default function App() {
  const { signedIn, farm, work } = useSession();
  const locked = useLocked();
  const { pathname } = useLocation();
  // The shop link is public: buyers have no account.
  if (pathname.startsWith('/b/')) {
    return <Suspense fallback={null}><Routes><Route path="/b/:slug" element={<PublicShop />} /></Routes></Suspense>;
  }
  if (!signedIn) return <Login />;
  if (locked) return <LockScreen />;
  // A team member opens the farm's work, not the owner's screens.
  if (work) return <Suspense fallback={null}><Work /></Suspense>;
  if (!farm) return <Suspense fallback={null}><Onboarding /></Suspense>;
  return (
    <Suspense fallback={null}>
    <Routes>
      <Route element={<Tabs />}>
        <Route index element={<Home />} />
        <Route path="stock" element={<Stock />} />
        <Route path="projects" element={<Projects />} />
        <Route path="history" element={<History />} />
        <Route path="accounts" element={<Accounts />} />
        <Route path="farm" element={<Farm />} />
      </Route>
      <Route path="add/:kind" element={<Entry />} />
      <Route path="edit/:id" element={<Entry />} />
      <Route path="debts" element={<Debts />} />
      <Route path="accounts/import" element={<Import />} />
      <Route path="say" element={<Say />} />
      <Route path="sms" element={<Sms />} />
      <Route path="orders" element={<Orders />} />
      <Route path="shop" element={<Shop />} />
      <Route path="advisor" element={<Advisor />} />
      <Route path="projects/new" element={<ProjectEdit />} />
      <Route path="projects/:id" element={<ProjectView />} />
      <Route path="projects/:id/edit" element={<ProjectEdit />} />
      <Route path="team" element={<Team />} />
      <Route path="weather" element={<Weather />} />
      <Route path="setup" element={<Setup />} />
      <Route path="stock/new" element={<ProductForm />} />
      <Route path="stock/:id" element={<ProductDetail />} />
      <Route path="stock/:id/edit" element={<ProductForm />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}
