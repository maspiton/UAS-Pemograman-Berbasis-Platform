import { useState } from 'react';
import { ArrowUpRight, BadgeCheck, Bookmark, Heart, Trophy } from 'lucide-react';
import { favoriteInitials, formatFavoriteAward, portfolioUrl } from '../../utils/adminFavoriteLanguage.js';

export default function AdminFavoriteCard({ item, text, language, featured, duplicate, removing, onRemove, onSave, saved = false }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const tabIndex = duplicate ? -1 : 0;

  return <article className={`admin-favorite-card${featured ? ' is-featured' : ''}`} aria-hidden={duplicate || undefined}>
    <div className="af-card-top"><div className="af-avatar">
      {item.photo && !photoFailed ? <img src={item.photo} alt={item.name} loading="lazy" draggable="false" onError={() => setPhotoFailed(true)} /> : <span aria-hidden="true">{favoriteInitials(item.name)}</span>}
    </div><Bookmark size={21} aria-hidden="true" /></div>
    <div className="af-identity"><h3>{item.name}</h3><p>{text.nim}: <span>{item.nim}</span></p><p>{item.studyProgram || text.unknown}</p></div>
    <div className="af-verified"><BadgeCheck size={20} aria-hidden="true" /><strong>{Number(item.verifiedAchievements || 0).toLocaleString(language)}</strong><span>{text.verified}</span></div>
    <div className="af-highlights"><h4><Trophy size={16} aria-hidden="true" />{text.highlights}</h4>
      {item.highlights?.length ? <ul>{item.highlights.map(achievement => <li key={achievement.id}><strong>{achievement.name}</strong><span>{[formatFavoriteAward(achievement.award), achievement.year].filter(Boolean).join(' · ')}</span></li>)}</ul> : <p>{text.noHighlights}</p>}
    </div>
    <div className="af-card-actions"><a href={portfolioUrl(item.nim)} target="_blank" rel="noopener noreferrer" tabIndex={tabIndex} className="af-button primary">{text.view}<ArrowUpRight size={17} aria-hidden="true" /></a><button type="button" tabIndex={tabIndex} className="af-button af-love" disabled={removing} aria-pressed={saved} onClick={() => saved ? onRemove(item) : onSave(item)} aria-label={`${saved ? text.remove : text.save}: ${item.name}`}><Heart size={16} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />{saved ? text.saved : text.save}</button></div>
  </article>;
}
