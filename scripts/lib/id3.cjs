// scripts/lib/id3.cjs — tiny dependency-free ID3v2.3/2.4 reader (TIT2 title + gemini marker).
// Shared by the gemini-3.8-flash-tts generators (skip logic, T11) and the content/audio tests (T8).
'use strict';
const fs = require('fs');

function synchsafe(b0, b1, b2, b3) {
  return ((b0 & 0x7f) << 21) | ((b1 & 0x7f) << 14) | ((b2 & 0x7f) << 7) | (b3 & 0x7f);
}

function decodeText(buf) {
  if (!buf || buf.length === 0) return '';
  const enc = buf[0];
  let body = buf.subarray(1);
  let out;
  if (enc === 0) out = body.toString('latin1');
  else if (enc === 3) out = body.toString('utf8');
  else if (enc === 1 || enc === 2) {
    // UTF-16 (with BOM for enc 1, BE for enc 2)
    let le = enc === 1;
    if (body.length >= 2 && body[0] === 0xff && body[1] === 0xfe) { le = true; body = body.subarray(2); }
    else if (body.length >= 2 && body[0] === 0xfe && body[1] === 0xff) { le = false; body = body.subarray(2); }
    if (!le) {
      const swapped = Buffer.alloc(body.length - (body.length % 2));
      for (let i = 0; i + 1 < body.length; i += 2) { swapped[i] = body[i + 1]; swapped[i + 1] = body[i]; }
      body = swapped;
    }
    out = body.toString('utf16le');
  } else out = body.toString('utf8');
  return out.replace(/\u0000+$/g, '').split('\u0000')[0];
}

/** Returns { title, artist, comment } read from the ID3v2 header, or null if none. */
function readId3Tags(mp3Path) {
  if (!fs.existsSync(mp3Path)) return null;
  const fd = fs.openSync(mp3Path, 'r');
  try {
    const head = Buffer.alloc(10);
    if (fs.readSync(fd, head, 0, 10, 0) < 10) return null;
    if (head.toString('latin1', 0, 3) !== 'ID3') return null;
    const major = head[3];
    const size = synchsafe(head[6], head[7], head[8], head[9]);
    const tag = Buffer.alloc(size);
    fs.readSync(fd, tag, 0, size, 10);
    const tags = {};
    let pos = 0;
    while (pos + 10 <= tag.length) {
      const id = tag.toString('latin1', pos, pos + 4);
      if (!/^[A-Z0-9]{4}$/.test(id)) break;
      const fsize = major >= 4
        ? synchsafe(tag[pos + 4], tag[pos + 5], tag[pos + 6], tag[pos + 7])
        : tag.readUInt32BE(pos + 4);
      if (fsize <= 0 || pos + 10 + fsize > tag.length) break;
      const data = tag.subarray(pos + 10, pos + 10 + fsize);
      if (id === 'TIT2') tags.title = decodeText(data);
      else if (id === 'TPE1') tags.artist = decodeText(data);
      else if (id === 'TXXX' || id === 'COMM') {
        const raw = decodeText(data);
        // TXXX = enc + description\0value ; keep the full latin/utf8 body for the marker check
        tags.comment = (tags.comment || '') + ' ' + data.subarray(1).toString('utf8').replace(/\u0000/g, ' ') + ' ' + raw;
      }
      pos += 10 + fsize;
    }
    return tags;
  } finally {
    fs.closeSync(fd);
  }
}

function normalizeTitle(s) {
  return String(s || '').normalize('NFC').trim();
}

/** True when the MP3 exists, is non-trivial, carries the gemini-3.8-flash-tts marker AND its ID3 title equals `expectedText`. */
function isUpToDateGeminiClip(mp3Path, expectedText) {
  if (!fs.existsSync(mp3Path)) return false;
  if (fs.statSync(mp3Path).size <= 1000) return false;
  const tags = readId3Tags(mp3Path);
  if (!tags) return false;
  const marker = `${tags.artist || ''} ${tags.comment || ''}`.toLowerCase();
  if (!marker.includes('gemini-3.8-flash-tts') && !marker.includes('gemini 3.8')) return false;
  if (expectedText === undefined) return true;
  return normalizeTitle(tags.title) === normalizeTitle(expectedText);
}

module.exports = { readId3Tags, isUpToDateGeminiClip, normalizeTitle };
