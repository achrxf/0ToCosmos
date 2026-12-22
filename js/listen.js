// Read-aloud buttons, using the voices already on the device. Nothing is sent anywhere by the site.
const synth = window.speechSynthesis; let active = null;
export function listenButton(getText, label = 'Listen') {
  if (!synth) return null;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'listen';
  const set = on => { b.classList.toggle('on', on); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${on ? '<path d="M6 5h4v14H6zM14 5h4v14h-4z" fill="currentColor"/>' : '<path d="M7 4l13 8-13 8z" fill="currentColor"/>'}</svg>${on ? 'Stop' : label}`; };
  set(false);
  const stop = () => { synth.cancel(); set(false); active = null; };
  b.addEventListener('click', () => {
    if (active === stop) return stop();
    if (active) active();
    active = stop; set(true);
    // short pieces: some browsers cut long speech off
    const parts = getText().replace(/\s+/g, ' ').match(/[^.!?]+[.!?”]*\s*/g) || [];
    const voices = synth.getVoices().filter(v => /^en/i.test(v.lang)), voice = voices.find(v => /natural|google|samantha|daniel/i.test(v.name)) || voices[0];
    parts.forEach((p, i) => { const u = new SpeechSynthesisUtterance(p); u.lang = 'en-GB'; if (voice) u.voice = voice; u.rate = 0.96; if (i === parts.length - 1) u.onend = () => { if (active === stop) stop(); }; synth.speak(u); });
  });
  addEventListener('pagehide', () => { if (active === stop) stop(); });
  return Object.assign(b, { stop: () => { if (active === stop) stop(); } });
}
document.querySelectorAll('.lesson').forEach(l => {
  const h = l.querySelector('.lesson__text h2'), big = l.querySelector('.big-idea'); if (!h || !big) return;
  const title = h.textContent.trim();
  const b = listenButton(() => title + '. ' + [...l.querySelectorAll('.lesson__text > p:not(.sure), .tell p')].map(p => p.textContent.trim()).join(' '));
  if (b) { b.setAttribute('aria-label', 'Listen to this lesson: ' + title); big.before(b); }
});
