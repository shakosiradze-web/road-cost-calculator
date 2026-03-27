export function Button({ children, variant = 'primary', large = true, className = '', type = 'button', ...rest }) {
  const v = variant === 'secondary' ? 'btn-secondary' : variant === 'danger' ? 'btn-danger' : 'btn-primary';
  const sz = large ? 'btn-lg' : '';
  return (
    <button type={type} className={`btn ${v} ${sz} ${className}`.trim()} {...rest}>
      {children}
    </button>
  );
}
