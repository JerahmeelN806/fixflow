import { Navigate, Outlet, createBrowserRouter } from "react-router-dom";
import { useMe } from "../features/auth/auth";
import { LoginPage, RegisterPage } from "../pages/AuthPages";
import { BusinessOnboarding, WaitingPage } from "../pages/BusinessPages";
import { DashboardPage, NotFoundPage } from "../pages/DashboardPage";
import { LandingPage } from "../pages/LandingPage";
function Loading() {
  return (
    <main className="grid min-h-screen place-items-center text-slate">
      Loading FixFlow…
    </main>
  );
}
function Protected() {
  const q = useMe();
  if (q.isPending) return <Loading />;
  if (!q.data) return <Navigate to="/login" replace />;
  return <Outlet />;
}
function PublicOnly() {
  const q = useMe();
  if (q.isPending) return <Loading />;
  if (q.data)
    return <Navigate to={q.data.business ? "/" : "/waiting"} replace />;
  return <Outlet />;
}
function HasBusiness() {
  const q = useMe();
  if (q.isPending) return <Loading />;
  if (!q.data) return <LandingPage />;
  if (!q.data.business) return <Navigate to="/waiting" replace />;
  return <Outlet />;
}
export const router = createBrowserRouter([
  {
    element: <PublicOnly />,
    children: [
      { path: "/login", element: <LoginPage /> },
      { path: "/register", element: <RegisterPage /> },
    ],
  },
  {
    element: <Protected />,
    children: [
      { path: "/onboarding/business", element: <BusinessOnboarding /> },
      { path: "/waiting", element: <WaitingPage /> },
    ],
  },
  {
    element: <HasBusiness />,
    children: [{ path: "/", element: <DashboardPage /> }],
  },
  { path: "*", element: <NotFoundPage /> },
]);
