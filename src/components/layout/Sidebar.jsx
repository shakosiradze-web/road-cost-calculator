import { NavLink } from 'react-router-dom';

const links = [
  { to: '/', label: 'დეშბორდი', end: true },
  { to: '/stock', label: 'ნედლეული / საწყობი' },
  { to: '/stock/movements', label: 'მასალის შემოტანა / ხარჯვა' },
  { to: '/concrete-sales', label: 'ბეტონის გაყიდვები' },
  { to: '/concrete-orders', label: 'ბეტონის შეკვეთები' },
  { to: '/concrete-delivery-log', label: 'ბეტონის რეისების ჟურნალი' },
  { to: '/debtors', label: 'ბეტონის დებიტორები' },
  { to: '/drainage-production', label: 'სანიაღვრეების წარმოება' },
  { to: '/drainage-sales', label: 'სანიაღვრეების გაყიდვა' },
  { to: '/production', label: 'ბეტონის დღიური შეჯამება' },
  { to: '/sales', label: 'გაყიდვები / ინვოისები' },
  { to: '/receivables', label: 'დებიტორები' },
  { to: '/cash', label: 'სალარო / ხარჯები' },
  { to: '/calculator/concrete', label: 'ბეტონი — ღირებულება (მ³)' },
  { to: '/calculator/road', label: 'გზის თვითღირებულება' },
  { to: '/reports', label: 'ანგარიშები' },
  { to: '/backup', label: 'რეზერვი / აღდგენა' },
];

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-title">ბეტონის ქარხანა</div>
        <div className="sidebar-brand-sub">საგზაო ხარჯების კონტროლი</div>
      </div>
      <nav className="sidebar-nav">
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => 'sidebar-link' + (isActive ? ' active' : '')}>
            {l.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
