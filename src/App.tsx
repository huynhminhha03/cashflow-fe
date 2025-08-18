import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { LanguageProvider } from "@/locales";
import Login from "./pages/Login";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Departments from "./pages/Departments";
import BudgetTypes from "./pages/BudgetTypes";
import Budgets from "./pages/Budgets";
import CashFlowTypes from "./pages/CashFlowTypes";
import CashFlows from "./pages/CashFlows";
import Transactions from "./pages/Transactions";
import NotFound from "./pages/NotFound";
import { AuthService } from "./lib/auth";
import Periods from "./pages/Period";
import CashFlowTypeTargets from "./pages/CashFlowTypeTargets";
import Currencies from "./pages/Currencies";

const queryClient = new QueryClient();

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  return AuthService.isAuthenticated() ? <>{children}</> : <Navigate to="/login" replace />;
};

const App = () => (
  <LanguageProvider defaultLanguage="vi">
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }>
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="departments" element={<Departments />} />
              <Route path="budget-types" element={<BudgetTypes />} />
              <Route path="budgets" element={<Budgets />} />
              <Route path="periods" element={<Periods />} />
              <Route path="cash-flow-types" element={<CashFlowTypes />} />
              <Route path="cash-flow-type-targets" element={<CashFlowTypeTargets />} />
              <Route path="cash-flows" element={<CashFlows />} />
              <Route path="transactions" element={<Transactions />} />
              <Route path="currencies" element={<Currencies />} />
            </Route>  
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </LanguageProvider>
);

export default App;
