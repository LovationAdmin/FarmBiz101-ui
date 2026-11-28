import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useSession } from '@/lib/session';
import { BottomNav } from '@/components/BottomNav';
import Login from '@/screens/Login';
import Onboarding from '@/screens/Onboarding';
import Home from '@/screens/Home';
import Entry from '@/screens/Entry';
import History from '@/screens/History';
import Farm from '@/screens/Farm';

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
  if (!signedIn) return <Login />;
  if (!farm) return <Onboarding />;
  return (
    <Routes>
      <Route element={<Tabs />}>
        <Route index element={<Home />} />
        <Route path="history" element={<History />} />
        <Route path="farm" element={<Farm />} />
      </Route>
      <Route path="add/:kind" element={<Entry />} />
      <Route path="edit/:id" element={<Entry />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
