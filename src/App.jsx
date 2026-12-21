import { lazy, Suspense, useEffect, useState } from 'react';
import Work from './Work.jsx';
import { content, EMAIL, BEHANCE, LINKEDIN, INSTAGRAM, RESUME } from './content.js';

const Scene = lazy(() => import('./Scene.jsx'));
const Skills3D = lazy(() => import('./Skills3D.jsx'));

function useReveal(deps) {
  useEffect(() => {
    const els = document.querySelectorAll('.reveal');
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add('in')),
      { threshold: 0.15 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, deps);
}

function initialLang() {
  try {
    return localStorage.getItem('muvfx-lang') || 'en';
  } catch {
    return 'en';
  }
}

function ResumeModal({ t, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={t.resumeTitle} onClick={onClose}>
      <div className="modal-panel resume-panel" onClick={(e) => e.stopPropagation()}>
        <header className="resume-head">
          <h3>{t.resumeTitle}</h3>
          <div className="resume-actions">
            <a href={RESUME} className="btn btn-small" download>{t.download} ↓</a>
            <a href={RESUME} className="btn btn-small btn-ghost" target="_blank" rel="noreferrer">{t.openTab} ↗</a>
            <button className="modal-close" onClick={onClose} aria-label={t.close}>✕</button>
          </div>
        </header>
        <iframe className="resume-frame" src={`${RESUME}#view=FitH`} title={t.resumeTitle} />
      </div>
    </div>
  );
}

export default function App() {
  const [lang, setLang] = useState(initialLang);
  const [copied, setCopied] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);
  const t = content[lang];

  // Phones can't show a PDF inside the page reliably, so they get the
  // browser's own viewer in a new tab. Larger screens get the in-page viewer.
  const openResume = (e) => {
    e.preventDefault();
    if (window.matchMedia('(max-width: 767px)').matches) {
      window.open(RESUME, '_blank', 'noopener');
    } else {
      setResumeOpen(true);
    }
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = t.dir;
    try {
      localStorage.setItem('muvfx-lang', lang);
    } catch {}
  }, [lang, t.dir]);

  useReveal([lang]);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  const submit = (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const subject = `${f.get('type')} · ${f.get('name')}`;
    const body = `${f.get('message')}\n\n${f.get('name')} · ${f.get('email')}`;
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <>
      <Suspense fallback={null}>
        <Scene />
      </Suspense>
      <div className="grain" aria-hidden="true" />

      <header className="nav">
        <a href="#top" className="logo" aria-label="MUVFX">
          <img className="logo-mark" src="/logo-mark.png" alt="" width="30" height="30" />
          <span>MUVFX</span>
        </a>
        <nav className="nav-links">
          <a href="#work">{t.nav.work}</a>
          <a href="#services">{t.nav.services}</a>
          <a href="#about">{t.nav.about}</a>
          <a href="#contact">{t.nav.contact}</a>
        </nav>
        <div className="nav-actions">
          <button className="lang" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}>{t.nav.lang}</button>
          <a href="#contact" className="btn btn-small">{t.nav.cta}</a>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="hero-copy">
            <p className="pill reveal"><span className="dot" />{t.hero.status}</p>
            <h1 className="reveal">
              {t.hero.title.map((line, i) => (
                <span key={i} className={i === t.hero.title.length - 1 ? 'accent' : ''}>{line}</span>
              ))}
            </h1>
            <p className="hero-sub reveal">{t.hero.sub}</p>
            <div className="hero-ctas reveal">
              <a href="#contact" className="btn">{t.hero.cta} <span className="arrow">→</span></a>
              <a href="#work" className="btn btn-ghost">{t.hero.secondary}</a>
            </div>
            <div className="proof reveal">
              <span className="mono">{t.hero.proofLabel}</span>
              {t.hero.proof.map((p) => <span key={p} className="proof-item">{p}</span>)}
            </div>
          </div>
          <div className="scroll-hint mono">{t.hero.scroll}<span /></div>
        </section>

        <div className="marquee" aria-hidden="true">
          <div className="marquee-track">
            {[...t.marquee, ...t.marquee, ...t.marquee].map((m, i) => (
              <span key={i}>{m}<i>✦</i></span>
            ))}
          </div>
        </div>

        <Work lang={lang} t={t} />

        <section id="services" className="section">
          <div className="section-head reveal">
            <p className="eyebrow mono">{t.services.eyebrow}</p>
            <h2>{t.services.title}</h2>
          </div>
          <div className="services">
            {t.services.items.map((s, i) => (
              <div key={s.name} className="service reveal" style={{ transitionDelay: `${i * 60}ms` }}>
                <span className="mono service-num">{String(i + 1).padStart(2, '0')}</span>
                <h3>{s.name}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="section-head reveal">
            <p className="eyebrow mono">{t.process.eyebrow}</p>
            <h2>{t.process.title}</h2>
          </div>
          <ol className="process">
            {t.process.steps.map((s, i) => (
              <li key={s.name} className="step reveal" style={{ transitionDelay: `${i * 90}ms` }}>
                <span className="step-num">{i + 1}</span>
                <h3>{s.name}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="about" className="section about">
          <div className="about-main reveal">
            <p className="eyebrow mono">{t.about.eyebrow}</p>
            <h2>{t.about.title}</h2>
            <p>{t.about.p1}</p>
            <p className="muted">{t.about.p2}</p>
            <a href={RESUME} className="btn btn-ghost" onClick={openResume}>{t.about.resume} ↗</a>
          </div>
          <div className="about-side reveal">
            <div className="stats">
              {t.about.stats.map(([n, l]) => (
                <div key={l} className="stat">
                  <strong>{n}</strong>
                  <span>{l}</span>
                </div>
              ))}
            </div>
            <p className="mono eyebrow">{t.about.toolkit}</p>
            <div className="tools">{t.about.tools.map((x) => <span key={x}>{x}</span>)}</div>
            <div className="skills-3d-wrapper">
              <Suspense fallback={<div className="skills-loading" aria-hidden="true" />}>
                <Skills3D />
              </Suspense>
            </div>
          </div>
        </section>

        <section id="contact" className="section contact">
          <div className="contact-copy reveal">
            <p className="eyebrow mono">{t.contact.eyebrow}</p>
            <h2>
              {t.contact.title[0]}<br /><span className="accent">{t.contact.title[1]}</span>
            </h2>
            <p className="muted">{t.contact.text}</p>
            <button className="email-chip" onClick={copyEmail}>
              <span>{EMAIL}</span>
              <span className="mono">{copied ? t.contact.copied : t.contact.copy}</span>
            </button>
            <div className="socials">
              <a href={BEHANCE} target="_blank" rel="noreferrer">Behance ↗</a>
              <a href={LINKEDIN} target="_blank" rel="noreferrer">LinkedIn ↗</a>
              <a href={INSTAGRAM} target="_blank" rel="noreferrer">Instagram ↗</a>
            </div>
            <p className="mono muted small">{t.contact.based}</p>
          </div>
          <form className="form reveal" onSubmit={submit}>
            <input name="name" required placeholder={t.contact.name} />
            <input name="email" type="email" required placeholder={t.contact.email} />
            <select name="type" defaultValue={t.contact.types[0]}>
              {t.contact.types.map((x) => <option key={x}>{x}</option>)}
            </select>
            <textarea name="message" required rows={5} placeholder={t.contact.message} />
            <button className="btn" type="submit">{t.contact.submit} <span className="arrow">→</span></button>
          </form>
        </section>
      </main>
      {resumeOpen && <ResumeModal t={t.about} onClose={() => setResumeOpen(false)} />}

      <footer className="footer">
        <span className="logo"><img className="logo-mark" src="/logo-mark.png" alt="" width="30" height="30" />MUVFX</span>
        <span className="mono muted">{t.footer}</span>
        <a href="#top" className="mono">↑ Top</a>
      </footer>
    </>
  );
}
