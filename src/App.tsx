import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { LevelModeProvider } from "@/hooks/useLevelMode";
import Landing from "./pages/Landing";
import Scenarios from "./pages/Scenarios";
import Practice from "./pages/Practice";
import Progress from "./pages/Progress";
import ExamenFinal from "./pages/ExamenFinal";
import ExamenFinalObjeciones from "./pages/ExamenFinalObjeciones";
import Auth from "./pages/Auth";
import Prospecting from "./pages/Prospecting";
import Admin from "./pages/Admin";
import ResetPassword from "./pages/ResetPassword";
import CoachCenter from "./pages/CoachCenter";
import IntroMargarita from "./pages/IntroMargarita";
import ProductosCremacion from "./pages/ProductosCremacion";
import DudasCremacion from "./pages/DudasCremacion";
import Wrapped from "./pages/Wrapped";
import CremacionRevealOverlay from "@/components/cremacion/CremacionRevealOverlay";
import TourRunner from "@/components/onboarding/TourRunner";
import TutorialCenter from "@/components/onboarding/TutorialCenter";

const queryClient = new QueryClient();

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  console.log("hola");
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Cargando...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return <>{children}</>;
};

const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Cargando...</div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/practice" replace />;
  }

  return <>{children}</>;
};

const AppRoutes = () => (
  <Routes>
    {/* Public landing page */}
    <Route path="/" element={<Landing />} />

    {/* Video de presentación de Margarita (misma UI, auto-reproducible) */}
    <Route path="/intro" element={<IntroMargarita />} />

    {/* "Wrapped" del Torneo de la Excelencia: resumen tipo historias, público para compartir por link */}
    <Route path="/wrapped" element={<Wrapped />} />
    
    {/* Practice can be accessed by anyone (free tier) or authenticated users */}
    <Route path="/practice" element={<Practice />} />

    {/* Legacy /objeciones URL — redirect to /practice. The level is now
        stored in context, not the URL. */}
    <Route path="/objeciones" element={<Navigate to="/practice" replace />} />
    
    {/* Prospecting scenarios - requires authentication */}
    <Route
      path="/prospecting"
      element={
        <ProtectedRoute>
          <Prospecting />
        </ProtectedRoute>
      }
    />
    
    {/* Módulo Cremación: buscador de productos y dudas frecuentes */}
    <Route
      path="/productos"
      element={
        <ProtectedRoute>
          <ProductosCremacion />
        </ProtectedRoute>
      }
    />
    <Route
      path="/cremacion/dudas"
      element={
        <ProtectedRoute>
          <DudasCremacion />
        </ProtectedRoute>
      }
    />

    {/* Protected routes */}
    <Route
      path="/scenarios"
      element={
        <ProtectedRoute>
          <Scenarios />
        </ProtectedRoute>
      }
    />
    <Route
      path="/progress"
      element={
        <ProtectedRoute>
          <Progress />
        </ProtectedRoute>
      }
    />
    <Route
      path="/quests"
      element={
        <ProtectedRoute>
          <ExamenFinal />
        </ProtectedRoute>
      }
    />
    <Route
      path="/examen-objeciones"
      element={
        <ProtectedRoute>
          <ExamenFinalObjeciones />
        </ProtectedRoute>
      }
    />
    
    {/* Auth routes */}
    <Route
      path="/auth"
      element={
        <PublicRoute>
          <Auth />
        </PublicRoute>
      }
    />
    
    {/* Password reset route */}
    <Route path="/reset-password" element={<ResetPassword />} />

    {/* Admin route - protected */}
    <Route path="/admin" element={
      <ProtectedRoute>
        <Admin />
      </ProtectedRoute>
    } />

    {/* Coach Center - protected */}
    <Route path="/coach-center" element={
      <ProtectedRoute>
        <CoachCenter />
      </ProtectedRoute>
    } />
    
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <LevelModeProvider>
            <AppRoutes />
            {/* Sistema global de tutoriales guiados (menú + runner Joyride) */}
            <TourRunner />
            <TutorialCenter />
            {/* Bienvenida animada la primera vez que se enciende Cremación */}
            <CremacionRevealOverlay />
          </LevelModeProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
