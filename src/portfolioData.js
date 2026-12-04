// One shared request for the Drive portfolio, used by the work section and the 3D scene.
let cached = null;

export function loadPortfolio() {
  if (!cached) {
    cached = fetch('/api/portfolio', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d) => {
        if (!Array.isArray(d.projects)) throw new Error('bad payload');
        return d;
      })
      .catch((e) => {
        cached = null;
        throw e;
      });
  }
  return cached;
}

// Picks design images to show on the floating 3D panels.
// Project covers first, then pieces from design-heavy folders, one per project before repeating.
export function pickShowcase(data, count = 7) {
  const isImg = (m) => m && m.type === 'image';
  const picks = [];
  const seen = new Set();
  const add = (m, project) => {
    if (isImg(m) && !seen.has(m.id) && picks.length < count) {
      seen.add(m.id);
      picks.push({ id: m.id, url: m.url, project: project.name });
    }
  };
  data.projects.forEach((p) => add(p.cover, p));
  const design = data.projects.filter((p) => /design|social|brand/i.test(`${p.name} ${p.category}`));
  for (let round = 0; picks.length < count && round < 6; round++) {
    design.forEach((p) => add(p.media.filter(isImg)[round + 1], p));
  }
  return picks;
}

export function thumbUrl(url, w = 720) {
  return `${url}${url.includes('?') ? '&' : '?'}w=${w}`;
}
