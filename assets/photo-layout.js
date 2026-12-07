(() => {
  const gallery = document.querySelector('[data-photo-gallery]');
  if (!gallery) return;

  const maxBandSize = 5;
  let frame;
  let previousWidth;

  function ratioFor(image) {
    if (image.naturalWidth && image.naturalHeight) return image.naturalWidth / image.naturalHeight;
    const width = Number(image.getAttribute('width'));
    const height = Number(image.getAttribute('height'));
    return width > 0 && height > 0 ? width / height : 1.5;
  }

  function pack(photos, width, gap) {
    const narrow = width < 500;
    const idealArea = width * width * (narrow ? .07 : .05);
    const highlightArea = width * width * .26;
    const minSide = narrow ? 87 : 117;
    const minimumSides = photos.map(({ ratio }) => Math.min(minSide, width, width / ratio));
    const candidates = photos.map((photo, index) => [[{ index, ratio: photo.ratio, offset: 0 }]]);

    // At every split, width = ratio * height + offset. The offset accounts for gutters.
    for (let count = 2; count <= maxBandSize; count++) {
      for (let start = 0; start + count <= photos.length; start++) {
        const layouts = [];
        for (let split = 1; split < count; split++) {
          for (const first of candidates[start][split - 1]) {
            for (const second of candidates[start + split][count - split - 1]) {
              layouts.push({ first, second, sideBySide: true,
                ratio: first.ratio + second.ratio, offset: first.offset + second.offset + gap });
              const ratio = 1 / (1 / first.ratio + 1 / second.ratio);
              const offset = ratio * (first.offset / first.ratio + second.offset / second.ratio - gap);
              layouts.push({ first, second, sideBySide: false, ratio, offset });
            }
          }
        }
        candidates[start][count - 1] = layouts;
      }
    }

    function measure(node, x, y, tileWidth, tileHeight, tiles) {
      if (node.index !== undefined) {
        tiles.push({ index: node.index, x, y, width: tileWidth, height: tileHeight });
      } else if (node.sideBySide) {
        const firstWidth = node.first.ratio * tileHeight + node.first.offset;
        measure(node.first, x, y, firstWidth, tileHeight, tiles);
        measure(node.second, x + firstWidth + gap, y, tileWidth - firstWidth - gap, tileHeight, tiles);
      } else {
        const firstHeight = (tileWidth - node.first.offset) / node.first.ratio;
        measure(node.first, x, y, tileWidth, firstHeight, tiles);
        measure(node.second, x, y + firstHeight + gap, tileWidth, tileHeight - firstHeight - gap, tiles);
      }
    }

    function cost(tiles, height) {
      // A very wide panorama can require the full row to reach its maximum possible short side.
      if (tiles.some(tile => Math.min(tile.width, tile.height) + 1e-6 < minimumSides[tile.index])) return Infinity;
      const regular = tiles.filter(tile => !photos[tile.index].highlighted);
      const largestRegular = Math.max(0, ...regular.map(tile => tile.width * tile.height));
      let penalty = tiles.length === 1 && regular.length ? 1 : 0;
      if (tiles.length >= 3 && tiles.every(tile => tile.y === 0)) penalty += .3;
      for (const [index, tile] of tiles.entries()) {
        const highlighted = photos[tile.index].highlighted;
        const area = tile.width * tile.height;
        const target = highlighted ? highlightArea : idealArea;
        penalty += Math.log(area / target) ** 2 * (highlighted ? 2 : 1);
        if (highlighted) penalty += 8 * Math.max(0, 1 - area / Math.max(target * .65, largestRegular * 1.7)) ** 2;
        // Prefer album order when scanning down the band, allowing small staggered offsets.
        for (let earlier = 0; earlier < index; earlier++) {
          const inversion = tiles[earlier].y - tile.y - gap;
          if (inversion > 0) penalty += .45 * inversion / height;
        }
      }
      return penalty;
    }

    const best = new Array(photos.length + 1);
    best[photos.length] = { score: 0 };
    for (let start = photos.length - 1; start >= 0; start--) {
      let choice = { score: Infinity };
      for (const [size, layouts] of candidates[start].entries()) {
        const end = start + size + 1;
        for (const layout of layouts) {
          const height = (width - layout.offset) / layout.ratio;
          if (height <= 0) continue;
          const tiles = [];
          measure(layout, 0, 0, width, height, tiles);
          const score = cost(tiles, height) + best[end].score;
          if (score < choice.score) choice = { score, end, height, tiles };
        }
      }
      best[start] = choice;
    }

    let top = 0;
    for (let start = 0; start < photos.length; start = best[start].end) {
      const band = best[start];
      for (const tile of band.tiles) {
        const { style } = photos[tile.index].figure;
        style.left = `${tile.x}px`;
        style.top = `${top + tile.y}px`;
        style.width = `${tile.width}px`;
        style.height = `${tile.height}px`;
      }
      top += band.height + gap;
    }
    return top - gap;
  }

  function layoutGallery() {
    frame = undefined;
    const width = gallery.getBoundingClientRect().width;
    previousWidth = width;
    if (!width || !gallery.children.length) return;
    const gap = parseFloat(getComputedStyle(gallery).columnGap);
    const photos = Array.from(gallery.children, figure => ({
      figure,
      ratio: ratioFor(figure.querySelector('img')),
      highlighted: figure.classList.contains('photo-gallery-item-highlighted')
    }));
    gallery.style.height = `${pack(photos, width, gap)}px`;
    gallery.classList.add('photo-gallery-packed');
  }

  function scheduleLayout() {
    if (frame === undefined) frame = requestAnimationFrame(layoutGallery);
  }

  gallery.addEventListener('load', event => {
    if (event.target.tagName === 'IMG') scheduleLayout();
  }, true);
  new MutationObserver(scheduleLayout).observe(gallery, { childList: true });
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(() => {
      if (gallery.getBoundingClientRect().width !== previousWidth) scheduleLayout();
    }).observe(gallery);
  }
  window.addEventListener('resize', scheduleLayout);
  scheduleLayout();
})();
