(() => {
  const gallery = document.querySelector('[data-photo-gallery]');
  if (!gallery) return;

  const maxBandSize = 5;
  const standardRatios = [9 / 16, 3 / 4, 1, 4 / 3, 16 / 9];
  let frame;
  let previousWidth;

  function ratioFor(image) {
    if (image.naturalWidth && image.naturalHeight) return image.naturalWidth / image.naturalHeight;
    const width = Number(image.getAttribute('width'));
    const height = Number(image.getAttribute('height'));
    return width > 0 && height > 0 ? width / height : 1.5;
  }

  function closestRatio(ratio) {
    return standardRatios.reduce((best, standard) =>
      Math.abs(Math.log(ratio / standard)) < Math.abs(Math.log(ratio / best)) ? standard : best);
  }

  function sizeWeight(key) {
    // Let each photo keep its size preference across reloads and album edits.
    let hash = 2166136261;
    for (let index = 0; index < key.length; index++) {
      hash = Math.imul(hash ^ key.charCodeAt(index), 16777619);
    }
    return .62 + (hash >>> 0) / 4294967296;
  }

  function pack(photos, width, gap) {
    const narrow = width < 500;
    const minSide = narrow ? 87 : 117;
    const idealArea = Math.max(width * width * (narrow ? .07 : .05), minSide ** 2 * 1.35);
    const largestPreferredArea = minSide ** 2 * 4.75;
    const highlightArea = Math.min(idealArea * 3, largestPreferredArea);
    const similarAreaDifference = Math.log(1.6);
    const minimumSides = photos.map(({ ratio }) => Math.min(minSide, width, width / ratio));
    const regularTargets = photos.map(({ ratio, weight }, index) => {
      const minimumArea = minimumSides[index] ** 2 * Math.max(ratio, 1 / ratio);
      return Math.max(minimumArea, idealArea * weight);
    });
    const candidates = photos.map((photo, index) => [[{ index, ratio: photo.ratio, offset: 0 }]]);
    const aspectClasses = photos.map(photo => closestRatio(photo.ratio));

    function splitLayout(first, second, sideBySide) {
      if (sideBySide) return { first, second, sideBySide,
        ratio: first.ratio + second.ratio, offset: first.offset + second.offset + gap };
      const ratio = 1 / (1 / first.ratio + 1 / second.ratio);
      const offset = ratio * (first.offset / first.ratio + second.offset / second.ratio - gap);
      return { first, second, sideBySide, ratio, offset };
    }

    function swapPhotos(node, index) {
      if (node.index === index) return candidates[index + 1][0][0];
      if (node.index === index + 1) return candidates[index][0][0];
      if (node.index !== undefined) return node;
      return splitLayout(swapPhotos(node.first, index), swapPhotos(node.second, index), node.sideBySide);
    }

    // At every split, width = ratio * height + offset. The offset accounts for gutters.
    for (let count = 2; count <= maxBandSize; count++) {
      for (let start = 0; start + count <= photos.length; start++) {
        const layouts = [];
        for (let split = 1; split < count; split++) {
          for (const first of candidates[start][split - 1]) {
            for (const second of candidates[start + split][count - split - 1]) {
              layouts.push(splitLayout(first, second, true), splitLayout(first, second, false));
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

    function grade(layout, end, rearranged) {
      const height = (width - layout.offset) / layout.ratio;
      if (height <= 0) return;
      const tiles = [];
      measure(layout, 0, 0, width, height, tiles);
      // A very wide panorama can require the full row to reach its maximum possible short side.
      if (tiles.some(tile => Math.min(tile.width, tile.height) + 1e-6 < minimumSides[tile.index])) return;
      const largestRegular = Math.max(0, ...tiles.filter(tile => !photos[tile.index].highlighted)
        .map(tile => tile.width * tile.height));
      const smallestHighlight = Math.min(Infinity, ...tiles.filter(tile => photos[tile.index].highlighted)
        .map(tile => tile.width * tile.height));
      let penalty = rearranged ? .12 : 0;
      if (tiles.length === 1 && largestRegular) penalty += 1;
      const motif = tiles.length === 1 ? 'single' : tiles.every(tile => tile.y === 0) ? 'row' :
        tiles[0].height === height ? 'left' : tiles.at(-1).height === height ? 'right' : 'mosaic';
      if (motif === 'row' && tiles.length >= 3) penalty += .65;
      for (const [index, tile] of tiles.entries()) {
        const highlighted = photos[tile.index].highlighted;
        const area = tile.width * tile.height;
        const target = highlighted ? highlightArea : regularTargets[tile.index];
        const sizeDifference = Math.log(area / target);
        penalty += sizeDifference ** 2 * (highlighted ? 5 : 1.65) * (sizeDifference > 0 ? 1.5 : 1);
        // Keep oversized tiles costly even when the photo has a highlight tag.
        penalty += 14 * Math.max(0, Math.log(area / largestPreferredArea)) ** 2;
        if (highlighted) {
          const preferredMinimum = Math.max(target * .88, largestRegular * 1.25);
          penalty += 38 * Math.max(0, 1 - area / preferredMinimum) ** 2;
        }
        // Prefer album order when scanning down the band, allowing small staggered offsets.
        for (let earlier = 0; earlier < index; earlier++) {
          const other = tiles[earlier];
          const inversion = (other.y - tile.y) * Math.sign(tile.index - other.index) - gap;
          if (inversion > 0) penalty += .45 * inversion / height;
          if (!highlighted && !photos[other.index].highlighted) {
            const xGap = Math.max(other.x - tile.x - tile.width, tile.x - other.x - other.width);
            const yGap = Math.max(other.y - tile.y - tile.height, tile.y - other.y - other.height);
            if (Math.min(xGap, yGap) < 0 && Math.max(xGap, yGap) < gap + .01) {
              // Favor a mix of sizes among tiles that share an edge.
              const difference = Math.abs(Math.log(area / (other.width * other.height)));
              penalty += 4 * Math.max(0, 1 - difference / similarAreaDifference) ** 2;
            }
          }
        }
      }
      return { end, height, tiles, motif, penalty, largestRegular, smallestHighlight };
    }

    const bands = candidates.map((sets, start) => {
      const options = [];
      for (const [size, layouts] of sets.entries()) {
        const end = start + size + 1;
        const swaps = [];
        for (let index = start; index < end - 1; index++) {
          if (aspectClasses[index] !== aspectClasses[index + 1] &&
              !photos[index].highlighted && !photos[index + 1].highlighted) swaps.push(index);
        }
        for (const layout of layouts) {
          const original = grade(layout, end, false);
          if (original) options.push(original);
          for (const index of swaps) {
            const alternate = grade(swapPhotos(layout, index), end, true);
            if (alternate) options.push(alternate);
          }
        }
      }
      return options;
    });

    function arrange(areaBoundary, separateHighlights = false) {
      const best = new Array(photos.length + 1);
      best[photos.length] = { score: 0 };
      for (let start = photos.length - 1; start >= 0; start--) {
        let choice = { score: Infinity };
        for (const band of bands[start]) {
          if (separateHighlights) {
            if (band.smallestHighlight < Infinity && band.tiles.length > 1) continue;
          } else if (Number.isFinite(areaBoundary) &&
              (band.largestRegular > areaBoundary || band.smallestHighlight <= areaBoundary)) {
            // Use one size boundary for the entire gallery. A highlight must clear it in every band.
            continue;
          }
          const next = best[band.end];
          const repetition = next.band?.motif === band.motif ? .28 : 0;
          const score = band.penalty + repetition + next.score;
          if (score < choice.score) choice = { score, band };
        }
        best[start] = choice;
      }
      if (!best[0].band) return;
      const selected = [];
      for (let start = 0; start < photos.length; start = best[start].band.end) selected.push(best[start].band);
      return { score: best[0].score, bands: selected };
    }

    let plan;
    if (photos.some(photo => photo.highlighted) && photos.some(photo => !photo.highlighted)) {
      // Try shared boundaries spanning the useful range for regular and featured tiles.
      for (let boundary = idealArea; boundary <= largestPreferredArea * 2; boundary *= 1.13) {
        const trial = arrange(boundary);
        if (trial && (!plan || trial.score < plan.score)) plan = trial;
      }
      if (!plan) plan = arrange(Infinity, true);
    } else {
      plan = arrange(Infinity);
    }
    const largestRegular = Math.max(0, ...plan.bands.map(band => band.largestRegular));
    let top = 0;
    for (const band of plan.bands) {
      // If the original ratios cannot satisfy the size order in a mosaic, give that highlight its own framed row.
      const rowHeight = band.tiles.length === 1 && band.smallestHighlight <= largestRegular ?
        Math.max(band.height, largestRegular * 1.05 / width) : band.height;
      for (const tile of band.tiles) {
        const { style } = photos[tile.index].figure;
        style.left = `${tile.x}px`;
        style.top = `${top + tile.y}px`;
        style.width = `${tile.width}px`;
        style.height = `${band.tiles.length === 1 ? rowHeight : tile.height}px`;
      }
      top += rowHeight + gap;
    }
    return top - gap;
  }

  function layoutGallery() {
    frame = undefined;
    const width = gallery.getBoundingClientRect().width;
    previousWidth = width;
    if (!width || !gallery.children.length) return;
    const gap = parseFloat(getComputedStyle(gallery).columnGap);
    const photos = Array.from(gallery.children, (figure, index) => {
      const image = figure.querySelector('img');
      const key = figure.querySelector('[data-flickr]')?.dataset.flickr || image.alt || String(index);
      return {
        figure,
        ratio: ratioFor(image),
        weight: sizeWeight(key),
        highlighted: figure.classList.contains('photo-gallery-item-highlighted')
      };
    });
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
