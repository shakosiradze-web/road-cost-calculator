import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { AppStateProvider } from './context/AppStateContext';
import { DashboardPage } from './pages/DashboardPage';
import { StockPage } from './pages/StockPage';
import { StockMovementPage } from './pages/StockMovementPage';
import { ProductionPage } from './pages/ProductionPage';
import { ConcreteSalesPage } from './pages/ConcreteSalesPage';
import { ConcreteOrdersPage } from './pages/ConcreteOrdersPage';
import { DebtorsPage } from './pages/DebtorsPage';
import { ConcreteDeliveryLogPage } from './pages/ConcreteDeliveryLogPage';
import { DrainageProductionPage } from './pages/DrainageProductionPage';
import { DrainageSalesPage } from './pages/DrainageSalesPage';
import { SalesPage } from './pages/SalesPage';
import { ReceivablesPage } from './pages/ReceivablesPage';
import { CashPage } from './pages/CashPage';
import { ConcreteCalculatorPage } from './pages/ConcreteCalculatorPage';
import { RoadCostCalculatorPage } from './pages/RoadCostCalculatorPage';
import { ReportsPage } from './pages/ReportsPage';
import { BackupPage } from './pages/BackupPage';
import './App.css';

export default function App() {
  return (
    <AppStateProvider>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="stock" element={<StockPage />} />
          <Route path="stock/movements" element={<StockMovementPage />} />
          <Route path="production" element={<ProductionPage />} />
          <Route path="concrete-sales" element={<ConcreteSalesPage />} />
          <Route path="concrete-orders" element={<ConcreteOrdersPage />} />
          <Route path="concrete-delivery-log" element={<ConcreteDeliveryLogPage />} />
          <Route path="debtors" element={<DebtorsPage />} />
          <Route path="drainage-production" element={<DrainageProductionPage />} />
          <Route path="drainage-sales" element={<DrainageSalesPage />} />
          <Route path="sales" element={<SalesPage />} />
          <Route path="receivables" element={<ReceivablesPage />} />
          <Route path="cash" element={<CashPage />} />
          <Route path="calculator/concrete" element={<ConcreteCalculatorPage />} />
          <Route path="calculator/road" element={<RoadCostCalculatorPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="backup" element={<BackupPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </AppStateProvider>
  );
}
