// mots-caches-engine.js — Pure word-search generator, 8-direction swipe snapping & selection matcher
(function (root) {
  const DIRECTIONS = {
    E:  { dr:  0, dc:  1, family: 'H', reverse: false, arrow: '→' },
    W:  { dr:  0, dc: -1, family: 'H', reverse: true,  arrow: '←' },
    S:  { dr:  1, dc:  0, family: 'V', reverse: false, arrow: '↓' },
    N:  { dr: -1, dc:  0, family: 'V', reverse: true,  arrow: '↑' },
    SE: { dr:  1, dc:  1, family: 'D', reverse: false, arrow: '↘' },
    NW: { dr: -1, dc: -1, family: 'D', reverse: true,  arrow: '↖' },
    SW: { dr:  1, dc: -1, family: 'D', reverse: true,  arrow: '↙' },
    NE: { dr: -1, dc:  1, family: 'D', reverse: false, arrow: '↗' }
  };

  const ALL_8 = Object.keys(DIRECTIONS);

  // Natural French/European letter frequency pool so filler cells look authentic
  const FILLER_ALPHABET =
    'EEEEEEEEAAAAAAAIIIIIIOOOOOORRRRRRSSSSSSTTTTTTNNNNNNLLLLLLUUUUUDDDDCCCCPPPPBBBBMMMMVVGGFFHHQJKWXYZ';

  function normalizeWord(input) {
    return String(input || '')
      .trim()
      .replace(/œ/gi, 'OE')
      .replace(/æ/gi, 'AE')
      .replace(/ß/g, 'SS')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z]/g, '')
      .toUpperCase();
  }

  function shuffleArray(arr, rng) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function toWordEntry(item) {
    if (typeof item === 'string') {
      const norm = normalizeWord(item);
      return {
        word: norm,
        display: item,
        normalized: norm,
        meta: null
      };
    }
    const raw = item && (item.word || item.normalized || item.display || '');
    const norm = normalizeWord(raw);
    return {
      word: norm,
      display: (item && item.display) || String(raw).toLowerCase(),
      normalized: norm,
      meta: item || null
    };
  }

  function canPlace(grid, size, word, r0, c0, dr, dc) {
    let overlaps = 0;
    for (let i = 0; i < word.length; i++) {
      const r = r0 + dr * i;
      const c = c0 + dc * i;
      if (r < 0 || r >= size || c < 0 || c >= size) return -1;
      const existing = grid[r][c];
      if (existing !== '' && existing !== word[i]) return -1;
      if (existing === word[i]) overlaps++;
    }
    return overlaps;
  }

  function generateWordSearchGrid(words, options = {}) {
    const size = Math.max(4, Number(options.size) || 10);
    const rng = typeof options.rng === 'function' ? options.rng : Math.random;
    const allowedDirs = Array.isArray(options.directions) && options.directions.length > 0
      ? options.directions.filter((d) => Boolean(DIRECTIONS[d]))
      : ALL_8.slice();
    const maxRestarts = Math.max(10, Number(options.maxRestarts) || 40);

    // Deduplicate & filter fitting words
    const seen = new Set();
    const entries = [];
    for (const raw of (Array.isArray(words) ? words : [])) {
      const entry = toWordEntry(raw);
      if (!entry.normalized || entry.normalized.length > size) continue;
      if (seen.has(entry.normalized)) continue;
      seen.add(entry.normalized);
      entries.push(entry);
    }

    // Place longest words first for dense 100% packing
    const sortedEntries = entries.slice().sort((a, b) => b.normalized.length - a.normalized.length);

    let bestGrid = null;
    let bestPlacements = [];

    for (let attempt = 0; attempt < maxRestarts; attempt++) {
      const grid = Array.from({ length: size }, () => Array(size).fill(''));
      const placements = [];
      const dirCounts = Object.fromEntries(allowedDirs.map((d) => [d, 0]));
      const familyCounts = { H: 0, V: 0, D: 0 };
      let allPlaced = true;

      // Slight tie-break shuffle among same-length words for extra variety
      const ordered = sortedEntries.slice();
      for (let i = 0; i < ordered.length; ) {
        let j = i + 1;
        while (j < ordered.length && ordered[j].normalized.length === ordered[i].normalized.length) j++;
        if (j - i > 1) {
          const slice = shuffleArray(ordered.slice(i, j), rng);
          ordered.splice(i, j - i, ...slice);
        }
        i = j;
      }

      for (const entry of ordered) {
        const w = entry.normalized;
        const candidates = [];

        for (const dirKey of allowedDirs) {
          const { dr, dc, family } = DIRECTIONS[dirKey];
          const minR = dr < 0 ? w.length - 1 : 0;
          const maxR = dr > 0 ? size - w.length : size - 1;
          const minC = dc < 0 ? w.length - 1 : 0;
          const maxC = dc > 0 ? size - w.length : size - 1;

          for (let r = minR; r <= maxR; r++) {
            for (let c = minC; c <= maxC; c++) {
              const overlaps = canPlace(grid, size, w, r, c, dr, dc);
              if (overlaps >= 0) {
                // Score rewards direction-family diversity, reverse variety, and clean letter crossings
                const famPenalty = familyCounts[family] * 3.5;
                const dirPenalty = dirCounts[dirKey] * 2.2;
                const overlapBonus = overlaps * 2.5;
                const jitter = rng() * 3.0;
                const score = overlapBonus - famPenalty - dirPenalty + jitter;
                candidates.push({ r, c, dirKey, dr, dc, family, score });
              }
            }
          }
        }

        if (candidates.length === 0) {
          allPlaced = false;
          break;
        }

        candidates.sort((a, b) => b.score - a.score);
        // Pick among top few highest-scoring spots for organic randomness
        const topK = Math.min(candidates.length, 5);
        const pick = candidates[Math.floor(rng() * topK)];

        const cells = [];
        for (let i = 0; i < w.length; i++) {
          const r = pick.r + pick.dr * i;
          const c = pick.c + pick.dc * i;
          grid[r][c] = w[i];
          cells.push({ r, c });
        }

        dirCounts[pick.dirKey]++;
        familyCounts[pick.family]++;
        placements.push({
          word: entry.word,
          display: entry.display,
          normalized: entry.normalized,
          direction: pick.dirKey,
          cells,
          start: cells[0],
          end: cells[cells.length - 1],
          audioSlug: entry.meta && entry.meta.audioSlug ? entry.meta.audioSlug : null,
          it: entry.meta && entry.meta.it ? entry.meta.it : null,
          emoji: entry.meta && entry.meta.emoji ? entry.meta.emoji : null
        });
      }

      if (placements.length > bestPlacements.length) {
        bestGrid = grid;
        bestPlacements = placements;
      }

      if (allPlaced) {
        bestGrid = grid;
        bestPlacements = placements;
        break;
      }
    }

    // Fill empty cells with weighted uppercase letters
    const finalGrid = bestGrid || Array.from({ length: size }, () => Array(size).fill(''));
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!finalGrid[r][c]) {
          const idx = Math.floor(rng() * FILLER_ALPHABET.length);
          finalGrid[r][c] = FILLER_ALPHABET[idx];
        }
      }
    }

    // Return placements in the original input word order for clean UI presentation
    const byNorm = new Map(bestPlacements.map((p) => [p.normalized, p]));
    const orderedPlacements = entries.map((e) => byNorm.get(e.normalized)).filter(Boolean);

    return {
      size,
      grid: finalGrid,
      placements: orderedPlacements
    };
  }

  /**
   * Snaps any pointer drag from startCell -> endCell to the nearest valid
   * horizontal, vertical, or 45-degree diagonal line (8 compass directions).
   */
  function getLineCells(startCell, endCell, size) {
    if (!startCell) return [];
    const r0 = Math.round(startCell.r);
    const c0 = Math.round(startCell.c);
    if (!endCell) return [{ r: r0, c: c0 }];

    const r1 = Math.round(endCell.r);
    const c1 = Math.round(endCell.c);
    const dr = r1 - r0;
    const dc = c1 - c0;

    if (dr === 0 && dc === 0) {
      return [{ r: r0, c: c0 }];
    }

    // Quantize drag angle to nearest 45-degree sector (8 directions)
    const angle = Math.atan2(dr, dc);
    const sector = Math.round(angle / (Math.PI / 4));
    const snappedAngle = sector * (Math.PI / 4);
    const stepR = Math.round(Math.sin(snappedAngle));
    const stepC = Math.round(Math.cos(snappedAngle));

    let steps;
    if (stepR === 0) {
      steps = Math.abs(dc);
    } else if (stepC === 0) {
      steps = Math.abs(dr);
    } else {
      steps = Math.max(1, Math.round((Math.abs(dr) + Math.abs(dc)) / 2));
    }

    const cells = [];
    const hasBound = typeof size === 'number' && size > 0;
    for (let i = 0; i <= steps; i++) {
      const r = r0 + stepR * i;
      const c = c0 + stepC * i;
      if (hasBound && (r < 0 || r >= size || c < 0 || c >= size)) break;
      cells.push({ r, c });
    }
    return cells;
  }

  function matchSelection(cells, grid, remainingWords) {
    if (!Array.isArray(cells) || cells.length < 2) return null;
    if (!Array.isArray(grid) || grid.length === 0) return null;
    if (!Array.isArray(remainingWords) || remainingWords.length === 0) return null;

    let forward = '';
    for (const cell of cells) {
      if (!cell || cell.r < 0 || cell.r >= grid.length) return null;
      const row = grid[cell.r];
      if (!row || cell.c < 0 || cell.c >= row.length) return null;
      forward += String(row[cell.c] || '').toUpperCase();
    }
    const backward = forward.split('').reverse().join('');

    for (const item of remainingWords) {
      const entry = toWordEntry(item);
      if (!entry.normalized) continue;
      if (forward === entry.normalized) {
        return {
          word: entry.word,
          display: entry.display,
          normalized: entry.normalized,
          reversed: false,
          entry: item
        };
      }
      if (backward === entry.normalized) {
        return {
          word: entry.word,
          display: entry.display,
          normalized: entry.normalized,
          reversed: true,
          entry: item
        };
      }
    }
    return null;
  }

  const api = {
    DIRECTIONS,
    ALL_8,
    normalizeWord,
    generateWordSearchGrid,
    getLineCells,
    matchSelection
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.MOTS_CACHES_ENGINE = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
