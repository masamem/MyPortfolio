import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { BEHANCE } from './content.js';

const ModelViewer = lazy(() => import('./ModelViewer.jsx'));

const CATEGORY_AR = {
  '3d': 'ثلاثي الأبعاد',
  branding: 'الهوية البصرية',
  'other work': 'أعمال أخرى',
  'social media': 'السوشيال ميديا',
  'ui ux · web development': 'الواجهات وتطوير الويب',
  videos: 'الفيديو',
  'ai videos': 'فيديوهات بالذكاء الاصطناعي',
  'motion graphics': 'موشن جرافيك',
  'other videos': 'فيديوهات أخرى',
};

const BLURBS = {
  branding: { en: 'Brand identity design: logo, visual system and applications.', ar: 'تصميم هوية بصرية: الشعار والنظام البصري وتطبيقاته.' },
  videos: { en: 'Video production, editing and motion design.', ar: 'إنتاج ومونتاج فيديو وتصميم حركة.' },
  'social media': { en: 'Social media posts and campaign designs.', ar: 'تصاميم منشورات وحملات لوسائل التواصل الاجتماعي.' },
  '3d': { en: '3D models and product visuals.', ar: 'مجسمات ثلاثية الأبعاد ومرئيات منتجات.' },
};

const UI = {
  en: { all: 'All', files: (n) => `${n} ${n === 1 ? 'file' : 'files'}`, open: 'Open project', close: 'Close', more: 'Load more', loading: 'Loading projects from Drive…', error: 'Projects didn’t load. See the full archive on Behance.', retry: 'Try again', pdf: 'Open PDF', drag: 'Drag to rotate', behance: 'More on Behance ↗', live: 'Visit live site' },
  ar: { all: 'الكل', files: (n) => `${n} ملف`, open: 'افتح المشروع', close: 'إغلاق', more: 'عرض المزيد', loading: 'جارٍ تحميل المشاريع من Drive…', error: 'لم تُحمَّل المشاريع. شاهد الأرشيف الكامل على بيهانس.', retry: 'حاول مجدداً', pdf: 'افتح ملف PDF', drag: 'اسحب للتدوير', behance: 'المزيد على بيهانس ↗', live: 'زيارة الموقع' },
};

const PAGE = 24;

// Live links per project. A URL written in the Drive folder's Description also works.
const LINKS = {
  'rebune media library': 'https://library.rebune.com/',
};
const URL_RE = /https?:\/\/[^\s)]+/;

function liveLink(p) {
  const fromDesc = (p.description?.en || '').match(URL_RE) || (p.description?.ar || '').match(URL_RE);
  return fromDesc ? fromDesc[0] : LINKS[p.name.trim().toLowerCase()] || '';
}
const HUES = [72, 190, 265, 25, 150, 330, 45, 210];

function label(name, lang) {
  if (!name) return '';
  return lang === 'ar' ? CATEGORY_AR[name.trim().toLowerCase()] || name : name;
}

function blurb(p, lang) {
  const own = (p.description?.[lang] || p.description?.en || '').replace(URL_RE, '').trim();
  if (own) return own;
  const b = BLURBS[p.category.trim().toLowerCase()];
  return b ? b[lang] : '';
}

function tilt(e) {
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5;
  const y = (e.clientY - r.top) / r.height - 0.5;
  el.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`;
}
function untilt(e) {
  e.currentTarget.style.transform = '';
}

function Cover({ media, hue }) {
  if (!media) return <div className="cover-fallback" style={{ '--h': hue }} />;
  if (media.type === 'video') {
    return (
      <video
        className="cover-media"
        src={media.url}
        muted
        loop
        playsInline
        preload="metadata"
        onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
        onMouseLeave={(e) => e.currentTarget.pause()}
      />
    );
  }
  return <img className="cover-media" src={media.url} alt="" loading="lazy" decoding="async" />;
}

function MediaItem({ m, ui }) {
  if (m.type === 'image') return <img src={m.url} alt={m.name} loading="lazy" decoding="async" />;
  if (m.type === 'video') return <video src={m.url} controls playsInline preload="metadata" />;
  if (m.type === '3d')
    return (
      <div className="model-box">
        <Suspense fallback={<div className="model-loading mono">3D…</div>}>
          <ModelViewer url={m.url} />
        </Suspense>
        <span className="mono model-hint">{ui.drag}</span>
      </div>
    );
  if (m.type === 'pdf')
    return (
      <a className="pdf-card" href={m.url} target="_blank" rel="noreferrer">
        <span className="pdf-icon">PDF</span>
        <span>{m.name}</span>
        <span className="mono accent">{ui.pdf} ↗</span>
      </a>
    );
  return null;
}

function ProjectModal({ project, lang, ui, onClose }) {
  const [shown, setShown] = useState(PAGE);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  // 3D and video first: they're the strongest pieces.
  const order = { '3d': 0, video: 1, image: 2, pdf: 3 };
  const media = [...project.media].sort((a, b) => (order[a.type] ?? 9) - (order[b.type] ?? 9));

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={project.name} onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <header className="modal-head">
          <div>
            <p className="mono eyebrow">
              {label(project.category, lang)}
              {project.subcategory ? ` / ${label(project.subcategory, lang)}` : ''} · {ui.files(project.media.length)}
            </p>
            <h3>{project.name}</h3>
            {blurb(project, lang) && <p className="muted">{blurb(project, lang)}</p>}
            {liveLink(project) && (
              <a className="btn btn-small live-btn" href={liveLink(project)} target="_blank" rel="noreferrer">
                {ui.live} ↗
              </a>
            )}
          </div>
          <button className="modal-close" onClick={onClose} aria-label={ui.close}>✕</button>
        </header>
        <div className="gallery">
          {media.slice(0, shown).map((m) => (
            <div key={m.id} className={`gallery-item g-${m.type}`}>
              <MediaItem m={m} ui={ui} />
            </div>
          ))}
        </div>
        {shown < media.length && (
          <button className="btn btn-ghost load-more" onClick={() => setShown((s) => s + PAGE)}>
            {ui.more} ({media.length - shown})
          </button>
        )}
      </div>
    </div>
  );
}

export default function Work({ lang, t }) {
  const ui = UI[lang];
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setError(false);
    fetch('/api/portfolio', { signal: ctrl.signal, headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d) => {
        if (!Array.isArray(d.projects)) throw new Error('bad payload');
        setData(d);
      })
      .catch((e) => e.name !== 'AbortError' && setError(true));
    return () => ctrl.abort();
  }, [attempt]);

  const categories = useMemo(() => {
    if (!data) return [];
    const used = new Set(data.projects.map((p) => p.category));
    return data.categories.map((c) => c.name).filter((n) => used.has(n));
  }, [data]);

  const projects = useMemo(
    () => (data ? data.projects.filter((p) => filter === 'all' || p.category === filter) : []),
    [data, filter]
  );

  return (
    <section id="work" className="section">
      <div className="section-head reveal in">
        <p className="eyebrow mono">{t.work.eyebrow}</p>
        <h2>{t.work.title}</h2>
      </div>

      {!data && !error && (
        <div className="work-grid">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className={`work-card skeleton ${i === 0 ? 'wide' : ''}`}>
              <div className="work-visual" />
              <div className="work-meta"><span className="mono muted">{ui.loading}</span></div>
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="work-error">
          <p>{ui.error}</p>
          <div className="hero-ctas">
            <button className="btn btn-ghost" onClick={() => setAttempt((a) => a + 1)}>{ui.retry}</button>
            <a className="btn" href={BEHANCE} target="_blank" rel="noreferrer">Behance ↗</a>
          </div>
        </div>
      )}

      {data && (
        <>
          <div className="filters" role="tablist">
            {['all', ...categories].map((c) => (
              <button key={c} role="tab" aria-selected={filter === c} className={`chip ${filter === c ? 'active' : ''}`} onClick={() => setFilter(c)}>
                {c === 'all' ? ui.all : label(c, lang)}
              </button>
            ))}
          </div>
          <div className="work-grid">
            {projects.map((p, i) => (
              <div key={p.id} className={`work-cell ${i === 0 && filter === 'all' ? 'wide' : ''}`}>
              <button
                className={`work-card ${i === 0 && filter === 'all' ? 'wide' : ''}`}
                style={{ '--h': HUES[i % HUES.length] }}
                onMouseMove={tilt}
                onMouseLeave={untilt}
                onClick={() => setOpen(p)}
                aria-label={`${ui.open}: ${p.name}`}
              >
                <div className="work-visual">
                  <Cover media={p.cover} hue={HUES[i % HUES.length]} />
                  <div className="cover-shade" />
                  <span className="work-index mono">{String(i + 1).padStart(2, '0')}</span>
                  <span className="work-count mono">{ui.files(p.media.length)}</span>
                </div>
                <div className="work-meta">
                  <div>
                    <h3>{p.name}</h3>
                    <p className="work-desc">{blurb(p, lang)}</p>
                    <div className="tags">
                      <span>{label(p.category, lang)}</span>
                      {p.subcategory && <span>{label(p.subcategory, lang)}</span>}
                    </div>
                  </div>
                </div>
                <span className="work-view mono">{ui.open} ↗</span>
              </button>
              {liveLink(p) && (
                <a className="live-link mono" href={liveLink(p)} target="_blank" rel="noreferrer">
                  {ui.live} ↗
                </a>
              )}
              </div>
            ))}
          </div>
          <p className="work-foot"><a href={BEHANCE} target="_blank" rel="noreferrer" className="mono muted">{ui.behance}</a></p>
        </>
      )}

      {open && <ProjectModal project={open} lang={lang} ui={ui} onClose={() => setOpen(null)} />}
    </section>
  );
}
