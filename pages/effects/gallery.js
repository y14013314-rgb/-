import 'photoswipe/style.css';
import './gallery.css';

const heroImages = '.cruise-hero-slide:not([inert]):not([aria-hidden="true"]) > img';
const inlineImages = '.product-inline-photo img, .product-gallery figure img';
let opening = false;

async function openPhotos(images, selected, trigger) {
  if (opening || !selected) return;
  opening = true;
  const source = selected.currentSrc || selected.src;
  try {
    selected.loading = 'eager';
    const [{default: PhotoSwipe}] = await Promise.all([import('photoswipe'), selected.decode()]);
    const dataSource = images.map(image => ({
      src: image.currentSrc || image.src,
      alt: image.alt,
      width: image.naturalWidth || selected.naturalWidth,
      height: image.naturalHeight || selected.naturalHeight,
      credit: image.closest('figure')?.querySelector('figcaption')?.textContent || image.closest('article')?.dataset.credit || ''
    }));
    const viewer = new PhotoSwipe({
      dataSource, index: images.indexOf(selected), bgOpacity: 1,
      showHideAnimationType: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'none' : 'fade',
      showAnimationDuration: 190, hideAnimationDuration: 160, returnFocus: false,
      secondaryZoomLevel: zoom => Math.max(1, zoom.fit * 2)
    });
    viewer.on('loadComplete', ({content, isError}) => {
      if (isError || !content.element?.naturalWidth) return;
      const item = dataSource[content.index];
      const {naturalWidth, naturalHeight} = content.element;
      if (item.width === naturalWidth && item.height === naturalHeight) return;
      item.width = naturalWidth;
      item.height = naturalHeight;
      viewer.refreshSlideContent(content.index);
    });
    viewer.on('uiRegister', () => viewer.ui.registerElement({
      name: 'photo-credit', order: 9, appendTo: 'root',
      onInit(element) {
        viewer.on('change', () => { element.textContent = dataSource[viewer.currIndex].credit; });
      }
    }));
    viewer.on('destroy', () => {
      opening = false;
      trigger.focus({preventScroll: true});
    });
    viewer.init();
  } catch {
    opening = false;
    location.assign(source);
  }
}

for (const gallery of document.querySelectorAll('.cruise-hero, .rail-photos .tour-photos')) {
  const isHero = gallery.matches('.cruise-hero');
  const selector = isHero ? heroImages : '.tour-photo-track figure img';
  if (!gallery.querySelector(selector)) continue;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'view-product-photos';
  button.textContent = 'View photos';
  button.setAttribute('aria-haspopup', 'dialog');
  gallery.append(button);
  let startX = 0, startY = 0;
  gallery.addEventListener('pointerdown', event => {
    startX = event.clientX;
    startY = event.clientY;
  }, {passive: true});
  gallery.addEventListener('click', event => {
    const target = event.target;
    if (target !== button) {
      if (target.closest('a, button, .cruise-hero-copy') ||
          !target.closest('.cruise-hero-slide, .tour-photo-track') ||
          Math.hypot(event.clientX - startX, event.clientY - startY) > 10) return;
    }
    const images = [...gallery.querySelectorAll(selector)];
    const center = gallery.getBoundingClientRect().left + gallery.clientWidth / 2;
    const distance = image => Math.abs(image.getBoundingClientRect().left + image.clientWidth / 2 - center);
    const selected = images.includes(target) ? target : images.reduce((best, image) =>
      distance(image) < distance(best) ? image : best, images[0]);
    openPhotos(images, selected, button);
  });
}

for (const image of document.querySelectorAll(inlineImages)) {
  if (image.closest('a')) continue;
  const link = document.createElement('a');
  link.href = image.currentSrc || image.src;
  link.className = 'enlarge-product-photo';
  link.setAttribute('aria-label', image.alt ? `Enlarge photo: ${image.alt}` : 'Enlarge photo');
  link.setAttribute('aria-haspopup', 'dialog');
  image.replaceWith(link);
  link.append(image);
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openPhotos([...document.querySelectorAll(inlineImages)], image, link);
  });
}
