import { lazy, Suspense } from "react";
import { Navigate, Outlet, createBrowserRouter } from "react-router-dom";
import { Logo } from "../components/ui";
import { useMe } from "../features/auth/auth";

const LandingPage = lazy(() =>
  import("../pages/LandingPage").then(({ LandingPage }) => ({
    default: LandingPage,
  })),
);
const loadAuth = () => import("../pages/AuthPages");
const loadBusiness = () => import("../pages/BusinessPages");
const loadDashboard = () => import("../pages/DashboardPage");
const LoginPage = lazy(() =>
  loadAuth().then(({ LoginPage }) => ({ default: LoginPage })),
);
const RegisterPage = lazy(() =>
  loadAuth().then(({ RegisterPage }) => ({ default: RegisterPage })),
);
const BusinessOnboarding = lazy(() =>
  loadBusiness().then(({ BusinessOnboarding }) => ({
    default: BusinessOnboarding,
  })),
);
const WaitingPage = lazy(() =>
  loadBusiness().then(({ WaitingPage }) => ({ default: WaitingPage })),
);
const DashboardPage = lazy(() =>
  loadDashboard().then(({ DashboardPage }) => ({ default: DashboardPage })),
);
const NotFoundPage = lazy(() =>
  loadDashboard().then(({ NotFoundPage }) => ({ default: NotFoundPage })),
);

function Loading() {
  return (
    <main className="route-loading">
      <div role="status">
        <Logo />
        <p>Loading workspace…</p>
      </div>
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
    element: (
      <Suspense fallback={<Loading />}>
        <Outlet />
      </Suspense>
    ),
    children: [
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
    ],
  },
]);
