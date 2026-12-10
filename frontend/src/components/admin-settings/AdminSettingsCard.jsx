export default function AdminSettingsCard({ id, title, description, Icon, tone = 'white', children }) {
  return <section className={`admin-settings-card as-${tone}`} aria-labelledby={`${id}-title`} id={id}>
    <header className="as-card-heading"><div><h2 id={`${id}-title`}>{title}</h2><p>{description}</p></div><span className="as-card-icon"><Icon size={21} aria-hidden="true" /></span></header>
    {children}
  </section>;
}
