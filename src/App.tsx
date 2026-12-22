import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate, useLocation } from "react-router-dom";
import { lazy, Suspense } from "react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Login from "./pages/Login";
import ResetPassword from "./pages/ResetPassword";
import PlansManage from "./pages/PlansManage";
import Students from "./pages/Students";
import Schedule from "./pages/Schedule";
import ClassManagement from "./pages/ClassManagement";
import AttendanceControl from "./pages/AttendanceControl";
import FrequencyReport from "./pages/FrequencyReport";
import ClassReplacements from "./pages/ClassReplacements";
import Revenue from "./pages/Revenue";
import Expenses from "./pages/Expenses";
import CashFlow from "./pages/CashFlow";
import Birthdays from "./pages/Birthdays";
import FinancialProjection from "./pages/FinancialProjection";
import LessonPlan from "./pages/LessonPlan";
import Tests from "./pages/Tests";
import Miniliga from "./pages/Miniliga";
import BiDashboard from "./pages/BiDashboard";
import BiHistory from "./pages/BiHistory";
import ArenaLiveKiosk from "./pages/ArenaLiveKiosk";
import AppLayout from "./components/AppLayout";
import NotFound from "./pages/NotFound";
import { AppProvider } from "@/contexts/AppContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { PrivacyProvider } from "@/contexts/PrivacyContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { CopilotoIA } from "@/components/CopilotoIA";
import { InstallPwaBanner } from "@/components/InstallPwaBanner";

const BeachPark = lazy(() => import("./pages/BeachPark"));
const BeachParkApresentacao = lazy(() => import("./pages/BeachParkApresentacao"));
const ApresentacaoPublica = lazy(() => import("./pages/ApresentacaoPublica"));

const queryClient = new QueryClient();

/** O estudo Beach Park tem Copiloto próprio e fica fora do app principal. */
const ExtrasGlobais = () => {
  const { pathname } = useLocation();
  if (pathname.startsWith("/beachpark") || pathname.startsWith("/ap/")) return null;
  return (
    <>
      <CopilotoIA />
      <InstallPwaBanner />
    </>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <PrivacyProvider>
            <AppProvider>
            <Routes>
              <Route path="/" element={<Login />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
                <Route path="/dashboard" element={<Navigate to="/bi-history" replace />} />
                <Route path="/plans/manage" element={<PlansManage />} />
                <Route path="/students" element={<Students />} />
                <Route path="/birthdays" element={<Birthdays />} />
                <Route path="/schedule" element={<Schedule />} />
                <Route path="/classes" element={<ClassManagement />} />
                <Route path="/attendance" element={<AttendanceControl />} />
                <Route path="/frequency" element={<FrequencyReport />} />
                <Route path="/class-replacements" element={<ClassReplacements />} />
                <Route path="/replacement-classes" element={<Navigate to="/class-replacements" replace />} />
                <Route path="/reposicao-aulas" element={<Navigate to="/class-replacements" replace />} />
                <Route path="/miniliga" element={<Miniliga />} />
                <Route path="/miniligas" element={<Navigate to="/miniliga" replace />} />
                <Route path="/lesson-plan" element={<LessonPlan />} />
                <Route path="/tests" element={<Tests />} />
                <Route path="/finance/revenue" element={<Revenue />} />
                <Route path="/finance/expenses" element={<Expenses />} />
                <Route path="/finance/cash-flow" element={<CashFlow />} />
                <Route path="/finance/projection" element={<FinancialProjection />} />
                <Route path="/bi-dashboard" element={<BiDashboard />} />
                <Route path="/bi-history" element={<BiHistory />} />
              </Route>
              {/* Modo TV / Arena Kiosk (Tela Cheia Dedicada) */}
              <Route
                path="/arena-live"
                element={
                  <ProtectedRoute>
                    <ErrorBoundary fallbackTitle="Modo TV / Arena Live">
                      <ArenaLiveKiosk />
                    </ErrorBoundary>
                  </ProtectedRoute>
                }
              />
              <Route path="/arena-kiosk" element={<Navigate to="/arena-live" replace />} />
              {/* Estudo de aquisição da Arena Beach Park: acesso só para membros (beachpark_membros) */}
              <Route
                path="/beachpark"
                element={
                  <ErrorBoundary fallbackTitle="Estudo Beach Park">
                    <Suspense fallback={null}>
                      <BeachPark />
                    </Suspense>
                  </ErrorBoundary>
                }
              />
              {/* Apresentações Beach Park: membros apresentam e criam links; quem recebe abre por /ap/:token */}
              <Route
                path="/beachpark/apresentacao"
                element={
                  <ErrorBoundary fallbackTitle="Apresentações Beach Park">
                    <Suspense fallback={null}>
                      <BeachParkApresentacao />
                    </Suspense>
                  </ErrorBoundary>
                }
              />
              <Route
                path="/ap/:token"
                element={
                  <ErrorBoundary fallbackTitle="Apresentação">
                    <Suspense fallback={null}>
                      <ApresentacaoPublica />
                    </Suspense>
                  </ErrorBoundary>
                }
              />
              <Route path="*" element={<NotFound />} />
            </Routes>
            <ExtrasGlobais />
          </AppProvider>
          </PrivacyProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
