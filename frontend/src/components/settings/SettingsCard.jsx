export default function SettingsCard({ id, title, description, Icon, children, tone = 'white' }) {
  return <section className={`settings-card settings-card--${tone}`} aria-labelledby={id}>
    <header className="settings-card-header"><span className="settings-section-icon"><Icon size={21} strokeWidth={1.7} aria-hidden="true" /></span><div><h2 id={id}>{title}</h2><p>{description}</p></div></header>
    <div className="settings-card-body">{children}</div>
  </section>;
}
