import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import './FilterSelect.css';

export default function FilterSelect({ value, onChange, options, ariaLabel, className = '', disabled = false, name, placement = 'bottom' }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const ref = useRef(null);
  const listId = useId();
  const selected = options.find(option => option.value === value) || options[0];
  useEffect(() => {
    const close = event => { if (!ref.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  useEffect(() => { const index = options.findIndex(option => option.value === value); setActive(index < 0 ? 0 : index); }, [value, options]);
  const choose = option => { onChange(option.value); setOpen(false); };
  const keyDown = event => {
    if (disabled) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) setOpen(true);
      else setActive(current => (current + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
    } else if ((event.key === 'Enter' || event.key === ' ') && open) { event.preventDefault(); choose(options[active]); }
    else if (event.key === 'Escape') { setOpen(false); }
  };
  return <div className={`filter-select ${className}`} ref={ref}>
    <button type="button" name={name} className={`filter-select-trigger${open ? ' is-open' : ''}`} disabled={disabled} aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={open} aria-controls={listId} onClick={() => setOpen(current => !current)} onKeyDown={keyDown}>
      <span>{selected?.label}</span><ChevronDown size={16} aria-hidden="true" />
    </button>
    {open && <div id={listId} className={`filter-select-menu${placement === 'top' ? ' is-top' : ''}`} role="listbox" aria-label={ariaLabel} tabIndex={-1}>{options.map((option, index) => <button type="button" role="option" aria-selected={option.value === value} className={`filter-select-option${option.value === value ? ' is-selected' : ''}`} key={option.value} onMouseEnter={() => setActive(index)} onClick={() => choose(option)}><span>{option.label}</span>{option.value === value && <Check size={16} aria-hidden="true" />}</button>)}</div>}
  </div>;
}
