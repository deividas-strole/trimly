'use strict';
const $ = id => document.getElementById(id);
const v = $('v'), cv = $('cv'), ctx = cv.getContext('2d');
const S = { start: 0, end: 0, exporting: false };
let actx, srcNode, gain, dest, rec, chunks = [], wake, outBlob, outName;

const fmt = t => Math.floor(t / 60) + ':' + (t % 60).toFixed(1).padStart(4, '0');
const speed = () => +$('speed').value;

/* ---------- loading ---------- */
$('open').onclick = () => $('file').click();
$('file').onchange = e => {
  const f = e.target.files[0];
  if (!f) return;
  if (v.src) URL.revokeObjectURL(v.src);
  v.src = URL.createObjectURL(f);
  $('empty').hidden = true; $('editor').hidden = false; $('result').hidden = true;
};
v.onloadedmetadata = () => {
  S.start = 0; S.end = v.duration;
  for (const id of ['tp', 'ts', 'te']) $(id).max = v.duration;
  $('tp').value = 0; $('ts').value = 0; $('te').value = v.duration;
  v.playbackRate = speed();
  sizeCanvas(); labels(); v.currentTime = 0;
};
function sizeCanvas() {
  const w = v.videoWidth, h = v.videoHeight;
  if (!w) return;
  const k = Math.min(1, +$('res').value / Math.min(w, h));
  cv.width = Math.round(w * k / 2) * 2; cv.height = Math.round(h * k / 2) * 2;
}
$('res').onchange = sizeCanvas;
function labels() {
  $('info').textContent = `Start ${fmt(S.start)} · End ${fmt(S.end)} · Output ${fmt((S.end - S.start) / speed())}`;
}

/* ---------- audio graph (lets us record sound; silent during export) ---------- */
function audio() {
  if (actx) return actx.resume();
  actx = new AudioContext();
  srcNode = actx.createMediaElementSource(v);
  gain = actx.createGain();
  dest = actx.createMediaStreamDestination();
  srcNode.connect(actx.destination); srcNode.connect(gain); gain.connect(dest);
  return actx.resume();
}

/* ---------- drawing (same code for preview and export) ---------- */
const filterStr = () =>
  `brightness(${$('fb').value}%) contrast(${$('fc').value}%) saturate(${$('fs').value}%) ${$('fp').value}`;

function draw() {
  if (v.videoWidth) {
    ctx.filter = filterStr();
    ctx.drawImage(v, 0, 0, cv.width, cv.height);
    ctx.filter = 'none';
    const t = $('txt').value.trim();
    if (t) {
      const px = $('tsize').value * cv.height / 100;
      ctx.font = `bold ${px}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round'; ctx.lineWidth = px / 7; ctx.strokeStyle = '#000'; ctx.fillStyle = $('tcol').value;
      const y = { top: .12, mid: .5, bot: .88 }[$('tpos').value] * cv.height;
      ctx.strokeText(t, cv.width / 2, y, cv.width * .94);
      ctx.fillText(t, cv.width / 2, y, cv.width * .94);
    }
    if (!v.paused) {
      if (S.exporting) $('prog').value = (v.currentTime - S.start) / (S.end - S.start);
      else $('tp').value = v.currentTime;
      if (v.currentTime >= S.end) S.exporting ? finish() : (v.pause(), v.currentTime = S.start);
    }
  }
  requestAnimationFrame(draw);
}
draw();

/* ---------- controls ---------- */
$('play').onclick = async () => {
  if (S.exporting) return;
  if (!v.paused) return v.pause();
  await audio();
  if (v.currentTime < S.start || v.currentTime >= S.end - .05) v.currentTime = S.start;
  v.play();
};
$('tp').oninput = () => { if (!S.exporting) v.currentTime = +$('tp').value; };
$('ts').oninput = () => { S.start = Math.min(+$('ts').value, S.end - .1); $('ts').value = S.start; v.currentTime = S.start; labels(); };
$('te').oninput = () => { S.end = Math.max(+$('te').value, S.start + .1); $('te').value = S.end; v.currentTime = Math.max(0, S.end - .1); labels(); };
$('setS').onclick = () => { S.start = Math.min(v.currentTime, S.end - .1); $('ts').value = S.start; labels(); };
$('setE').onclick = () => { S.end = Math.max(v.currentTime, S.start + .1); $('te').value = S.end; labels(); };
$('speed').onchange = () => { v.playbackRate = speed(); labels(); };

/* ---------- export ---------- */
$('exp').onclick = async () => {
  if (S.exporting || !v.videoWidth) return;
  await audio();
  S.exporting = true; $('exp').disabled = true; $('result').hidden = true;
  $('prog').hidden = false; $('prog').value = 0;
  v.pause(); v.currentTime = S.start;
  await new Promise(r => { v.addEventListener('seeked', r, { once: true }); setTimeout(r, 600); });

  const types = ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  const mimeType = types.find(t => MediaRecorder.isTypeSupported(t));
  const stream = cv.captureStream(30);
  dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
  gain.gain.value = $('mute').checked ? 0 : 1;
  try { srcNode.disconnect(actx.destination); } catch {}   // no sound from speaker while exporting

  chunks = [];
  const bps = +$('res').value >= 1080 ? 10e6 : 5e6;
  rec = new MediaRecorder(stream, mimeType ? { mimeType, videoBitsPerSecond: bps } : { videoBitsPerSecond: bps });
  rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  rec.onstop = () => {
    const type = (rec.mimeType || 'video/webm').split(';')[0];
    outBlob = new Blob(chunks, { type });
    outName = `clip-${Date.now()}.${type.includes('mp4') ? 'mp4' : 'webm'}`;
    const url = URL.createObjectURL(outBlob);
    $('out').src = url; $('dl').href = url; $('dl').download = outName;
    $('share').hidden = !(navigator.canShare && navigator.canShare({ files: [new File([outBlob], outName, { type })] }));
    $('result').hidden = false; $('prog').hidden = true; $('exp').disabled = false;
    try { srcNode.connect(actx.destination); } catch {}
    try { wake && wake.release(); } catch {}
    S.exporting = false; v.currentTime = S.start;
    $('result').scrollIntoView({ behavior: 'smooth' });
  };
  try { wake = await navigator.wakeLock.request('screen'); } catch {}
  rec.start(500);
  v.play();
};
function finish() {
  if (rec && rec.state !== 'inactive') { v.pause(); rec.stop(); }
}
v.onended = () => S.exporting && finish();
$('share').onclick = () =>
  navigator.share({ files: [new File([outBlob], outName, { type: outBlob.type })] }).catch(() => {});

/* ---------- PWA ---------- */
let deferred;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('install').hidden = false; });
$('install').onclick = async () => { if (deferred) { deferred.prompt(); deferred = null; $('install').hidden = true; } };
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
