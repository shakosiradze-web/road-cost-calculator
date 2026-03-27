import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { MainHeader } from './MainHeader';

export function AppShell() {
  return (
    <div className="app-shell">
      <Sidebar />
      <div className="app-main">
        <MainHeader />
        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
