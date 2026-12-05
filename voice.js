// Solar Star voice standard: every app reads aloud the same way.
// Published at /voice.js. Use: import * as voice from '/voice.js';
//
// - Natural voice first: Dana's picks (Isabella for English, Sara for Italian, from Kokoro on
//   Andromeda), then the device's best natural voice, then any voice in the language.
// - Speed: pass rate (0.5 slow … 1 normal … 1.3 fast) from the app's slider.
// - Language: pass lang ('en', 'it', …) or leave it out to use the page's language.

const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
export const canSpeak = Boolean(synth);

// Preferred voices by language, best first. Names are matched loosely (lower case, "contains").
const PREFERRED = {
  en: ['bf_isabella', 'isabella'],
  it: ['if_sara', 'sara'],
};
// Words device makers use for their good voices.
const NATURAL = ['natural', 'neural', 'online', 'enhanced', 'premium', 'google', 'siri', 'kokoro', 'piper'];
const FRIENDLY = { bf_isabella: 'Isabella (natural, British)', if_sara: 'Sara (natural, Italian)' };

const lang2 = (lang) => (lang || document.documentElement.lang || navigator.language || 'en').slice(0, 2).toLowerCase();
const name = (v) => v.name.toLowerCase();

function score(v, lang) {
  const pref = PREFERRED[lang] || [];
  const p = pref.findIndex((n) => name(v).includes(n));
  if (p >= 0) return 100 - p;
  if (NATURAL.some((w) => name(v).includes(w))) return 50;
  if (v.localService === false) return 40; // cloud voices usually sound better
  return v.default ? 10 : 0;
}

// Voices for a language, best first. Each has .label for menus.
export function listVoices(lang) {
  if (!synth) return [];
  const l = lang2(lang);
  return synth
    .getVoices()
    .filter((v) => v.lang?.toLowerCase().startsWith(l) || PREFERRED[l]?.some((n) => name(v).includes(n)))
    .sort((a, b) => score(b, l) - score(a, l))
    .map((v) => Object.assign(v, { label: FRIENDLY[name(v)] || v.name }));
}

// Languages this device can speak, e.g. ['en', 'it'].
export function languages() {
  if (!synth) return [];
  return [...new Set(synth.getVoices().map((v) => v.lang?.slice(0, 2).toLowerCase()).filter(Boolean))].sort();
}

// The voice to use: the saved choice if it still exists, otherwise the best for the language.
export function pickVoice({ lang, voiceURI = '' } = {}) {
  if (!synth) return null;
  const all = synth.getVoices();
  return all.find((v) => voiceURI && v.voiceURI === voiceURI) || listVoices(lang)[0] || null;
}

export function onVoicesChanged(fn) {
  synth?.addEventListener?.('voiceschanged', fn);
}

export function stop() {
  synth?.cancel();
}

// Speaks text. onWord(charIndex) fires as each word starts (not every voice reports words).
export function speak(text, { lang, rate = 1, voiceURI = '', onWord, onStart, onEnd } = {}) {
  if (!synth || !text) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voice = pickVoice({ lang, voiceURI });
  if (voice) {
    u.voice = voice;
    u.lang = voice.lang;
  } else {
    u.lang = lang2(lang);
  }
  u.rate = rate;
  u.onboundary = (e) => {
    if (onWord && (e.name === 'word' || e.name === undefined)) onWord(e.charIndex);
  };
  u.onstart = () => onStart?.();
  u.onend = u.onerror = () => onEnd?.();
  // Safari sometimes ignores speak() right after cancel(); a short pause avoids that.
  setTimeout(() => synth.speak(u), 60);
}
