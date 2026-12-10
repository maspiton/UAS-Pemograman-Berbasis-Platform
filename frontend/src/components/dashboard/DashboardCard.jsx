export default function DashboardCard({ children, className = '', ...props }) {
  return <section className={`dashboard-card ${className}`} {...props}>{children}</section>;
}
