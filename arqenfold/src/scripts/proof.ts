/** Live readings from the browser's own Performance API. Nothing is sent anywhere. */
const put = (id: string, text: string) => { document.getElementById(id)!.textContent = text; };

let lcp = 0;
try {
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) lcp = e.startTime;
    show();
  }).observe({ type: 'largest-contentful-paint', buffered: true });
} catch { /* not supported; first paint is used below */ }

function show() {
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  const files = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
  // encodedBodySize still reports the real weight when a file came from cache.
  const bytes = files.reduce((s, f) => s + f.encodedBodySize, nav?.encodedBodySize ?? 0);
  const third = files.filter((f) => /^https?:/.test(f.name) && new URL(f.name).origin !== location.origin).length;
  const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0;
  const paint = lcp || fcp;
  put('m-size', bytes ? `${Math.round(bytes / 1024)} KB` : 'Not reported');
  put('m-paint', paint ? `${(paint / 1000).toFixed(2)} s` : 'Not reported');
  put('m-files', String(files.length + 1));
  put('m-third', String(third));
}

if (document.readyState === 'complete') show();
else addEventListener('load', () => setTimeout(show, 0));
new IntersectionObserver((e) => e[0].isIntersecting && show()).observe(document.getElementById('proof')!);

export {};
