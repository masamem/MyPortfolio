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

// Hand-picked social designs for the glass panels (Drive file IDs). Missing ones are skipped.
const FEATURED = [
  '1cnMj0IAxS9-_911r9E-mwfPwBN89Wjhc', // penguin with the product box in the snow
  '1atPqIILDlOt0oeZapotzgHcEzNqz61oy', // red spider-web pressure cooker
  '15_H6ZcbtvJPwB_c89B097H9oq1KR8cH-', // water flosser splash
  '12dtGbwSFbXDbsSwtFzv03WPAq_4aX_KZ', // stand mixer splash
  '1Y4nZ-SMIHsgDPdeW9uV5gYzOi5qlG-x_', // kettle with silk swirl
  '1Cj7HJyj-nh69zlaO0C-sYqKYx79471nn', // wok with flying vegetables
  '1FVksFK_UEzl7jhRGdSRPm0Jj1_v9Gq1X', // dark blender
];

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
  const byId = new Map();
  data.projects.forEach((p) => p.media.forEach((m) => byId.set(m.id, [m, p])));
  FEATURED.forEach((id) => byId.has(id) && add(...byId.get(id)));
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
