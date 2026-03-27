import { useLocation } from 'react-router-dom';

const titles = {
  '/': 'დღევანდელი მდგომარეობა',
  '/stock': 'ნედლეული — საწყობის ნაშთები',
  '/production': 'ბეტონის წარმოების ჩანაწერები',
  '/sales': 'გაყიდვები და ინვოისები',
  '/receivables': 'დებიტორები / გადასახადები',
  '/cash': 'სალარო — შემოსავალი და ხარჯები',
  '/calculator/concrete': 'ბეტონის თვითღირებულება (მ³)',
  '/calculator/road': 'გზის სამუშაოების თვითღირებულება',
  '/reports': 'ანგარიშები',
  '/backup': 'მონაცემების რეზერვი და აღდგენა',
};

export function MainHeader() {
  const { pathname } = useLocation();
  const title = titles[pathname] || 'სისტემა';

  return (
    <header className="main-header">
      <h1 className="main-header-title">{title}</h1>
      <div className="main-header-meta">ლოკალური რეჟიმი — მონაცემები ინახება ამ კომპიუტერში</div>
    </header>
  );
}
