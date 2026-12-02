export function withPageEffects(html) {
  if (html.includes('class="home-hero"')) {
    html = html.replace(/href="\/home-v1\.css(?:\?[^"]*)?"/g, 'href="/home-v1.css?v=cinema-1"');
  }
  let assets = '';
  const include = (name, styles = false) => {
    if (html.includes(`src="/effects/${name}.js"`)) return;
    if (styles) assets += `<link rel="stylesheet" href="/effects/${name}.css">`;
    assets += `<script type="module" src="/effects/${name}.js"></script>`;
  };
  if (html.includes('class="home-featured ') || (html.includes('class="pt-card"') &&
      /rel="canonical" href="[^"]*\/private-china-tours\/destinations\/(?:\?[^"]*)?"/.test(html))) include('cards');
  if (html.includes('class="cruise-hero"') || html.includes('class="product-inline-photo"') ||
      html.includes('class="wrap section rail-photos"')) include('gallery', true);
  if (html.includes('class="explorer-stops"')) include('river', true);
  if ((html.includes(' rail-itinerary"') || html.includes('class="explorer-details"')) &&
      /\bdays?\s+\d/i.test(html)) include('itinerary', true);
  if (html.includes('src="/quote-builder.js')) include('inquiry', true);
  return assets ? html.replace('</head>', assets + '</head>') : html;
}
