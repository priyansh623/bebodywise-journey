/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, type ChangeEvent } from 'react';
import { css } from './css';
import { P, NOISE } from './data';

type State = {
  screen: string; prev: string[]; p: number; query: string; mode: 'onboard' | 'checkin'; qi: number;
  on: Record<string, any>; ci: Record<string, any>; photos: Record<string, string>; done: Record<number, boolean>;
  checked: boolean; scanFound: boolean; sheet: number; reminder?: boolean; setupStep?: number;
};

const SETUP_STEPS = ['Reading your answers', 'Saving your starting point', 'Building your daily routine', 'Preparing your 12 week timeline'];
const SETUP_STEP_MS = 650;

const Check = ({ w, sw }: { w: number; sw: number }) => (
  <svg width={w} height={w} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
);
const ChevR = ({ w, sw, stroke = 'currentColor' }: { w: number; sw: number; stroke?: string }) => (
  <svg width={w} height={w} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
);
const Trend = ({ w, sw }: { w: number; sw: number }) => (
  <svg width={w} height={w} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"><path d="M22 7 13.5 15.5 8.5 10.5 2 17" /><path d="M16 7h6v6" /></svg>
);
const Msg = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" /></svg>
);

const STORE_KEY = 'bbw-journey-v1';
const INITIAL: State = { screen: 'intro', prev: [], p: 0, query: '', mode: 'onboard', qi: 0, on: {}, ci: {}, photos: {}, done: {}, checked: false, scanFound: false, sheet: 0 };

function loadState(): State {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (saved && P[saved.p]) return { ...INITIAL, ...saved, scanFound: false, sheet: 0 };
  } catch { /* corrupt or unavailable storage: start fresh */ }
  return INITIAL;
}

// Downscale to a JPEG data URL so photos survive a reload within storage limits.
function toDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const src = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 900 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(src);
      resolve(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = reject;
    img.src = src;
  });
}

export default class App extends Component<object, State> {
  state: State = loadState();
  t?: number; t2?: number; t3?: number;

  go(s: string) { this.setState(st => ({ screen: s, prev: [...st.prev, st.screen] })); window.scrollTo(0, 0); }
  componentDidUpdate(_: object, ps: State) {
    if (this.state.screen === 'scan' && ps.screen !== 'scan') { clearTimeout(this.t); this.t = window.setTimeout(() => this.setState({ scanFound: true }), 2400); }
    if (this.state.screen === 'setup' && ps.screen !== 'setup') {
      clearTimeout(this.t3);
      const tick = (i: number) => {
        this.t3 = window.setTimeout(() => {
          if (i < SETUP_STEPS.length) { this.setState({ setupStep: i + 1 }); tick(i + 1); }
          else this.setState({ screen: 'home', prev: [], setupStep: 0 });
        }, SETUP_STEP_MS);
      };
      tick(0);
    }
    const { scanFound: _f, sheet: _s, query: _q, setupStep: _u, ...keep } = this.state;
    const toSave = keep.screen === 'scan' ? { ...keep, screen: 'activate' } : keep.screen === 'setup' ? { ...keep, screen: 'home' } : keep;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(toSave)); } catch { /* storage full: keep working in memory */ }
  }
  componentWillUnmount() { clearTimeout(this.t); clearTimeout(this.t2); clearTimeout(this.t3); }
  base() { const pr = P[this.state.p]; const q = pr.onboard.find((x: any) => x.id === 'm'); return this.state.on.m ?? q.def; }
  hist() {
    const s = this.state, pr = P[s.p], b = this.base(), c = pr.metric.curve, uses = [null, 7, 6, 7];
    const h: any[] = [0, 1, 2, 3].map(w => ({ w, m: Math.round(b * c[w] * NOISE[w]), use: uses[w] }));
    if (s.checked) { const q = pr.checkin; h.push({ w: 4, m: s.ci.m ?? q.find((x: any) => x.id === 'm').def, use: s.ci.use ?? q.find((x: any) => x.id === 'use').def }); }
    return h;
  }
  advice() {
    const s = this.state, pr = P[s.p], a = s.ci, cq = pr.checkin;
    const use = a.use ?? cq.find((x: any) => x.id === 'use').def; const m = a.m ?? cq.find((x: any) => x.id === 'm').def; const b = this.base();
    const side = (a.side || []).filter((x: string) => !/^None/.test(x));
    const home = () => this.setState({ screen: 'home', prev: [] }); const exp = () => this.setState({ sheet: 1 });
    if (side.length || s.on.diab === 'Yes') return { tag: 'Let us check in', bg: '#FBEFE6', title: 'Please speak to a doctor before you continue.', body: side.length ? 'You mentioned ' + side[0].charAt(0).toLowerCase() + side[0].slice(1) + '. This can happen, but a doctor should take a look before you keep using the product.' : 'Because you have diabetes, a doctor should check your heels before you continue. This is a routine precaution.', steps: ['Pause the product until you have spoken to a doctor.', 'Your answers and photos will be shared with the doctor, so the call will be quick.'], ctaLabel: 'Talk to a doctor', cta: exp };
    if (use < 5) return { tag: 'A small fix', bg: '#F3F2EB', title: 'Using it more regularly will make the biggest difference.', body: 'You used it on ' + use + ' of 7 ' + pr.useWord.split(' ')[0] + ' this week. Results depend on daily use, and missed days slow progress more than most people expect.', steps: ['Set a daily reminder at a time that already fits your routine.', 'Keep the product somewhere you will see it, such as next to your toothbrush.', 'Read the usage steps again to check you are using the right amount.'], ctaLabel: s.reminder ? 'Reminder set for 10 pm' : 'Set a daily reminder', cta: () => this.setState({ reminder: true }) };
    if (m <= b * pr.metric.curve[4] * 1.06) return { tag: 'On track', bg: '#E6EFF8', title: 'You are on track, so keep your routine the same.', body: 'Your numbers this week match what we expect at week 4. The biggest changes usually show between weeks 6 and 12, so staying consistent now matters most.', steps: ['Continue your routine exactly as you are doing it.', 'Your next check-in opens in 7 days.'], ctaLabel: 'Back to my journey', cta: home };
    return { tag: 'Still early', bg: '#E6EFF8', title: 'It is still early, and this is normal at week 4.', body: 'Your numbers have not moved much yet. Many people see their first clear change between weeks 6 and 8, so please keep going for a few more weeks.', steps: ['Continue using it every day.', 'If nothing changes by week 8, we will suggest a free chat with a doctor.'], ctaLabel: 'Back to my journey', cta: home };
  }

  renderVals() {
    const s = this.state, pr = P[s.p], sc = s.screen; const week = s.checked ? 5 : 4, day = s.checked ? 29 : 26;
    const qs = s.mode === 'onboard' ? pr.onboard : pr.checkin, q = qs[s.qi], store = s.mode === 'onboard' ? 'on' : 'ci';
    const titles: Record<string, string[]> = { activate: ['Activate product', ''], quiz: [s.mode === 'onboard' ? 'About your concern' : 'Week 4 check-in', (s.qi + 1) + ' of ' + qs.length], guide: ['Product guide', ''], result: ['Your guidance', ''], progress: ['My progress', ''] };
    const cur = (s as any)[store][q.id]; const setA = (v: any) => this.setState(st => ({ [store]: { ...(st as any)[store], [q.id]: v } }) as any);
    const excl = (o: string) => /^(None|Nothing|I have not noticed)/.test(o);
    const qOpts = (q.opts || []).map((o: string) => {
      const sel = q.type === 'multi' ? (cur || []).includes(o) : cur === o;
      return {
        label: o, border: sel ? '#00589B' : '#E3E7EC', bg: sel ? '#F2F7FC' : '#fff', ring: sel ? '#00589B' : '#C4CBD4', fill: sel ? '#00589B' : '#fff', radius: q.type === 'multi' ? '6px' : '50%',
        pick: () => { if (q.type === 'multi') { let v: string[] = cur || []; v = v.includes(o) ? v.filter(x => x !== o) : excl(o) ? [o] : [...v.filter(x => !excl(x)), o]; setA(v); } else setA(o); },
      };
    });
    const nv = cur ?? q.def;
    const slots = (q.slots || []).map((l: string, i: number) => {
      const k = s.mode + '_' + i;
      return { label: l, has: !!s.photos[k], url: s.photos[k] || '', onFile: (e: ChangeEvent<HTMLInputElement>) => { const f = e.target.files && e.target.files[0]; if (f) { toDataUrl(f).then(u => this.setState(st => ({ photos: { ...st.photos, [k]: u } }))).catch(() => {}); } } };
    });
    const hasPhoto = slots.some((x: any) => x.has);
    const ok = q.type === 'multi' ? (cur || []).length > 0 : q.type === 'single' ? !!cur : true;
    const last = s.qi === qs.length - 1;
    const nextLabel = q.type === 'photo' && !hasPhoto ? 'Skip photos for now' : last ? (s.mode === 'onboard' ? 'Start my journey' : 'See my guidance') : 'Continue';
    const h = this.hist(), b = h[0].m, lm = h[h.length - 1].m, cv: number[] = pr.metric.curve;
    const vals = h.map(x => x.m).concat(cv.map(c => b * c * 1.12), cv.map(c => b * c * .9)); const mx = Math.max(...vals) * 1.05, mn = Math.min(...vals) * .9;
    const X = (w: number) => 24 + w * 72, Y = (v: number) => 140 - (v - mn) / (mx - mn) * 120;
    const ch = {
      line: h.map(x => X(x.w) + ',' + Y(x.m)).join(' '), exp: cv.map((c, w) => X(w) + ',' + Y(b * c)).join(' '),
      band: cv.map((c, w) => X(w) + ',' + Y(b * c * 1.12)).concat(cv.map((c, w) => X(w) + ',' + Y(b * c * .9)).reverse()).join(' '),
      dots: h.map(x => 'M' + (X(x.w) - 4) + ' ' + Y(x.m) + ' a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0').join(' '), top: Math.round(mx), bot: Math.round(mn), xl: ['Start', 'W1', 'W2', 'W3', 'W4'],
    };
    const pct = Math.round((b - lm) / b * 100); const wk = h[h.length - 1].w; const fill = (t: string) => t.replace('{a}', b).replace('{b}', lm).replace('{p}', String(pct)).replace('{w}', wk);
    const good = lm <= b * cv[wk] * 1.06 && pct > 3;
    const used = h.filter(x => x.use != null); const tot = used.reduce((a, x) => a + x.use, 0);
    const pr2 = { head: fill(pr.metric.head), sub: fill(good ? pr.metric.good : pr.metric.flat), dir: 'Lower is better', useLine: 'You used it on ' + tot + ' of the last ' + used.length * 7 + ' ' + pr.useWord.split(' ')[0] + '. Using it on 6 or more each week gives the most reliable results.' };
    const useBars = used.map(x => ({ h: (x.use / 7 * 52 + 4) + 'px', c: x.use >= 6 ? '#00589B' : '#E8B04A', l: 'W' + x.w }));
    const compare = [{ label: 'Week 0', has: !!s.photos.onboard_0, url: s.photos.onboard_0 || '', ph: 'starting photo' }, { label: s.checked ? 'Week 4' : 'Week 4 (after check-in)', has: !!s.photos.checkin_0, url: s.photos.checkin_0 || '', ph: 'this week\'s photo' }];
    const routine = pr.routine.map((r: any, i: number) => ({ ...r, ring: s.done[i] ? '#00589B' : '#C4CBD4', fill: s.done[i] ? '#00589B' : '#fff', toggle: () => this.setState(st => ({ done: { ...st.done, [i]: !st.done[i] } })) }));
    const ql = s.query.trim().toLowerCase(); const res = P.map((x: any, i: number) => ({ ...x, i })).filter((x: any) => !ql || (x.name + ' ' + x.concern).toLowerCase().includes(ql));
    const pickP = (i: number) => { this.setState({ p: i, mode: 'onboard', qi: 0, on: {}, done: {}, checked: false, screen: 'quiz', prev: ['activate'] }); window.scrollTo(0, 0); };
    const sh = s.sheet;
    return {
      showHeader: sc === 'intro' || sc === 'home', showBack: !!titles[sc], backTitle: (titles[sc] || [])[0], backMeta: (titles[sc] || [])[1], showSteps: sc === 'quiz', stepPct: ((s.qi + 1) / qs.length * 100) + '%',
      back: () => {
        if (sc === 'quiz' && s.qi > 0) return this.setState({ qi: s.qi - 1 });
        if (sc === 'quiz' && s.mode === 'checkin') return this.setState({ screen: 'home', prev: [] });
        if (sc === 'result' || (sc === 'progress' && s.prev.includes('result'))) return this.setState({ screen: 'home', prev: [] });
        this.setState(st => ({ screen: st.prev[st.prev.length - 1] || 'home', prev: st.prev.slice(0, -1) }));
      },
      isIntro: sc === 'intro', isActivate: sc === 'activate', isScan: sc === 'scan', isQuiz: sc === 'quiz', isHome: sc === 'home', isGuide: sc === 'guide', isResult: sc === 'result', isProgress: sc === 'progress', isSetup: sc === 'setup', setupStep: s.setupStep || 0,
      introPoints: [{ n: 1, t: 'Activate your product.', d: 'Scan your pack and tell us about your concern.' }, { n: 2, t: 'Know what to expect.', d: 'You get clear steps and an honest timeline for results.' }, { n: 3, t: 'Check in every week.', d: 'Track real numbers and photos, and get advice on what to do next.' }],
      goActivate: () => this.go('activate'), goScan: () => { this.setState({ scanFound: false }); this.go('scan'); }, closeScan: () => this.setState({ screen: 'activate', scanFound: false }), confirmScan: () => pickP(0), scanFound: s.scanFound, scanning: !s.scanFound,
      query: s.query, onQuery: (e: ChangeEvent<HTMLInputElement>) => this.setState({ query: e.target.value }), listTitle: ql ? 'Search results' : 'From your recent orders', results: res.map((x: any) => ({ ...x, pick: () => pickP(x.i) })), noResults: !!ql && !res.length,
      qv: { section: q.sec, title: q.title, sub: q.sub || '', isChoice: q.type === 'single' || q.type === 'multi', isNum: q.type === 'num', isPhoto: q.type === 'photo' }, qOpts, slots,
      num: { val: nv, unit: q.unit, tip: q.tip, minus: () => setA(Math.max(q.min, nv - q.step)), plus: () => setA(Math.min(q.max, nv + q.step)) },
      nextBg: ok ? '#00589B' : '#A9BED3', nextLabel,
      nextQ: () => {
        if (!ok) return; if (!last) { this.setState({ qi: s.qi + 1 }); return window.scrollTo(0, 0); }
        if (s.mode === 'onboard') this.setState({ screen: 'setup', prev: [], setupStep: 0 }); else this.setState({ checked: true, screen: 'result', prev: ['home'] }); window.scrollTo(0, 0);
      },
      prod: { ...pr, expectV: pr.expect.map((e: any, i: number) => ({ ...e, dot: i === 0 ? '#00589B' : '#9FBCD9' })) }, week, day, journeyPct: (day / 84 * 100) + '%',
      checkinDue: !s.checked, checkinDone: s.checked, advice: this.advice(), ciCount: pr.checkin.length,
      goCheckin: () => { this.setState({ mode: 'checkin', qi: 0, ci: {} }); this.go('quiz'); }, goResult: () => this.go('result'), goGuide: () => this.go('guide'), goProgress: () => this.go('progress'),
      goHomeTab: () => { if (['home', 'guide', 'result', 'progress'].includes(sc)) this.setState({ screen: 'home', prev: [] }); },
      routine, routineLen: routine.length, doneCount: pr.routine.filter((_: any, i: number) => s.done[i]).length, histCi: h.length - 1,
      metricLabel: pr.metric.label, lastM: lm, lastUse: h[h.length - 1].use, deltaText: (pct >= 0 ? pct + '% lower' : (-pct) + '% higher') + ' than at the start', deltaColor: pct > 0 ? '#1E7B4F' : '#B5651D',
      pr: pr2, ch, useBars, compare,
      sheetOpen: sh > 0, sheetPick: sh === 1, sheetCall: sh > 1, openExpert: () => this.setState({ sheet: 1 }), closeExpert: () => { clearTimeout(this.t2); this.setState({ sheet: 0 }); },
      startCall: () => { this.setState({ sheet: 2 }); clearTimeout(this.t2); this.t2 = window.setTimeout(() => this.setState(st => st.sheet === 2 ? { sheet: 3 } : null), 2200); }, startChat: () => this.setState({ sheet: 4 }),
      callTitle: sh === 2 ? 'Connecting you to Dr. Neha' : sh === 3 ? 'Dr. Neha is on the line' : 'Your message has been sent',
      callSub: sh === 2 ? 'She is reviewing your check-ins and photos now. This usually takes less than a minute.' : sh === 3 ? 'Your call has started. You are charged ₹30 per minute, and you can end the call at any time.' : 'Dr. Neha usually replies within 2 hours. You will find the conversation in Doctors, under Chats.',
      callBtn: sh === 2 ? 'Cancel' : sh === 3 ? 'End call' : 'Done',
    };
  }

  render() {
    const v: any = this.renderVals();
    return (
      <div style={css('max-width:430px;margin:0 auto;min-height:100vh;background:#fff;position:relative;padding-bottom:84px;box-shadow:0 0 40px rgba(0,0,0,.06)')}>

        {v.showHeader && (
          <div style={css('display:flex;align-items:center;justify-content:space-between;padding:18px 20px 12px;position:sticky;top:0;background:#fff;z-index:5')}>
            <div style={css('font-size:26px;font-weight:700;letter-spacing:-.3px')}>My Journey</div>
            <div style={css('display:flex;gap:20px;align-items:center;color:#1C1C1C')}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><circle cx="12" cy="10" r="3" /><path d="M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662" /></svg>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="8" cy="21" r="1" /><circle cx="19" cy="21" r="1" /><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" /></svg>
            </div>
          </div>
        )}

        {v.showBack && (
          <div style={css('position:sticky;top:0;background:#fff;z-index:5')}>
            <div style={css('display:flex;align-items:center;gap:8px;padding:14px 16px 12px;border-bottom:1px solid #F0F0F0')}>
              <button onClick={v.back} style={css('width:36px;height:36px;border:none;background:none;padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center;color:#1C1C1C')}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg></button>
              <div style={css('font-size:19px;font-weight:700;flex:1')}>{v.backTitle}</div>
              <div style={css('font-size:14px;color:#6B6B6B;font-weight:500')}>{v.backMeta}</div>
            </div>
            {v.showSteps && (
              <div style={css('height:4px;background:#EEF1F4')}><div style={{ ...css('height:4px;background:#00589B;transition:width .3s'), width: v.stepPct }} /></div>
            )}
          </div>
        )}

        {v.isIntro && (
          <div style={css('padding:4px 16px 0')}>
            <div style={css('border-radius:22px;overflow:hidden;background:linear-gradient(180deg,#6A8CB8 0%,#C9D7EA 62%,#EEF3F9 100%);padding:40px 24px;min-height:240px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center')}>
              <div style={css("font-family:'Source Serif 4',serif;font-size:15px;letter-spacing:1.5px;color:#14243A")}>YOUR PRODUCT COMPANION</div>
              <div style={css("font-family:'Source Serif 4',serif;font-weight:600;font-size:30px;line-height:1.18;color:#fff;margin:10px 0 0;text-wrap:balance")}>Real results take time, and we will be with you the whole way.</div>
            </div>
            <div style={css('display:flex;flex-direction:column;gap:16px;padding:24px 4px 8px')}>
              {v.introPoints.map((p: any) => (
                <div key={p.n} style={css('display:flex;gap:14px;align-items:flex-start')}>
                  <div style={css('width:36px;height:36px;border-radius:10px;background:#EAF2F9;color:#00589B;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0')}>{p.n}</div>
                  <div style={css('font-size:15px;line-height:1.45;color:#3A3A3A;padding-top:1px')}><b style={css('color:#1C1C1C')}>{p.t}</b> {p.d}</div>
                </div>
              ))}
            </div>
            <button onClick={v.goActivate} style={css('width:100%;margin-top:18px;height:54px;border:none;border-radius:12px;background:#00589B;color:#fff;font-size:18px;font-weight:700;cursor:pointer')}>Activate my product</button>
            <div style={css('text-align:center;font-size:13px;color:#8A8A8A;margin-top:12px')}>It takes about two minutes to set up.</div>
          </div>
        )}

        {v.isActivate && (
          <div style={css('padding:20px 16px')}>
            <div style={css('font-size:22px;font-weight:700')}>Find your product</div>
            <div style={css('font-size:15px;color:#6B6B6B;margin-top:4px;line-height:1.45')}>Scan the code on your pack, or search for the product by name.</div>
            <div onClick={v.goScan} style={css('margin-top:18px;background:#00589B;border-radius:16px;padding:18px;display:flex;align-items:center;gap:14px;cursor:pointer;color:#fff')}>
              <div style={css('width:48px;height:48px;border-radius:12px;background:rgba(255,255,255,.14);display:flex;align-items:center;justify-content:center;flex-shrink:0')}><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2" /><path d="M17 3h2a2 2 0 0 1 2 2v2" /><path d="M21 17v2a2 2 0 0 1-2 2h-2" /><path d="M7 21H5a2 2 0 0 1-2-2v-2" /><path d="M8 7v10" /><path d="M12 7v10" /><path d="M17 7v10" /></svg></div>
              <div style={css('flex:1')}><div style={css('font-weight:700;font-size:17px')}>Scan QR code or barcode</div><div style={css('font-size:13px;opacity:.85;margin-top:2px')}>You will find it on the back of your pack.</div></div>
              <ChevR w={20} sw={2.4} />
            </div>
            <div style={css('display:flex;align-items:center;gap:12px;margin:22px 0 14px;color:#8A8A8A;font-size:13px')}><div style={css('flex:1;height:1px;background:#ECECEC')} />or search for it<div style={css('flex:1;height:1px;background:#ECECEC')} /></div>
            <div style={css('display:flex;align-items:center;gap:10px;border:1.5px solid #E1E5EA;border-radius:12px;padding:0 14px;height:52px;color:#6B6B6B')}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
              <input value={v.query} onChange={v.onQuery} placeholder="Type a product name, like Hair Serum" style={css('flex:1;border:none;outline:none;font-size:16px;color:#1C1C1C;background:none')} />
            </div>
            <div style={css('font-size:15px;font-weight:700;margin-top:22px')}>{v.listTitle}</div>
            <div style={css('display:flex;flex-direction:column;margin-top:6px')}>
              {v.results.map((p: any) => (
                <div key={p.i} onClick={p.pick} style={css('display:flex;gap:14px;align-items:center;padding:12px 0;border-bottom:1px solid #F2F2F2;cursor:pointer')}>
                  <img src={p.img} style={css('width:64px;height:64px;object-fit:cover;border-radius:10px')} />
                  <div style={css('flex:1;min-width:0')}><div style={css('color:#00589B;font-size:13px')}>{p.concern}</div><div style={css('font-weight:700;font-size:15px;margin-top:2px')}>{p.name}</div><div style={css('font-size:12px;color:#8A8A8A;margin-top:3px')}>{p.ordered}</div></div>
                  <ChevR w={18} sw={2.2} stroke="#9A9A9A" />
                </div>
              ))}
            </div>
            {v.noResults && (
              <div style={css('background:#F3F2EB;border-radius:14px;padding:16px;font-size:14px;line-height:1.5;color:#4A4A4A;margin-top:8px')}>We could not find a product with that name. Try the name printed on the front of your pack, or scan the code instead.</div>
            )}
          </div>
        )}

        {v.isScan && (
          <div style={css('position:fixed;inset:0;max-width:430px;margin:0 auto;background:#0E1622;z-index:20;display:flex;flex-direction:column;color:#fff')}>
            <div style={css('display:flex;align-items:center;justify-content:space-between;padding:18px 16px')}>
              <button onClick={v.closeScan} style={css('width:40px;height:40px;border-radius:12px;border:none;background:rgba(255,255,255,.12);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer')}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg></button>
              <div style={css('font-weight:700;font-size:17px')}>Scan your pack</div>
              <div style={css('width:40px')} />
            </div>
            <div style={css('flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:0 32px')}>
              <div style={css('position:relative;width:260px;height:260px;border-radius:20px;overflow:hidden;background:radial-gradient(circle at 50% 45%,#2B3A50,#121B28)')}>
                <img src="/assets/serum.png" style={css('position:absolute;inset:30px;width:200px;height:200px;object-fit:cover;opacity:.45;border-radius:10px')} />
                <div style={css('position:absolute;left:0;top:0;width:44px;height:44px;border-left:4px solid #fff;border-top:4px solid #fff;border-radius:20px 0 0 0')} />
                <div style={css('position:absolute;right:0;top:0;width:44px;height:44px;border-right:4px solid #fff;border-top:4px solid #fff;border-radius:0 20px 0 0')} />
                <div style={css('position:absolute;left:0;bottom:0;width:44px;height:44px;border-left:4px solid #fff;border-bottom:4px solid #fff;border-radius:0 0 0 20px')} />
                <div style={css('position:absolute;right:0;bottom:0;width:44px;height:44px;border-right:4px solid #fff;border-bottom:4px solid #fff;border-radius:0 0 20px 0')} />
                <div style={css('position:absolute;left:14px;right:14px;height:2px;background:#6FB2EE;box-shadow:0 0 12px #6FB2EE;animation:scanline 2.2s ease-in-out infinite')} />
              </div>
              <div style={css('text-align:center;font-size:15px;line-height:1.5;opacity:.85')}>Point your camera at the QR code or barcode on the back of the pack. Hold it steady for a second.</div>
            </div>
            {v.scanFound && (
              <div style={css('background:#fff;color:#1C1C1C;border-radius:22px 22px 0 0;padding:22px 18px 26px')}>
                <div style={css('display:flex;align-items:center;gap:8px;color:#1E7B4F;font-weight:700;font-size:14px')}><Check w={18} sw={2.6} />We found your product</div>
                <div style={css('display:flex;gap:14px;align-items:center;margin-top:14px')}>
                  <img src="/assets/serum.png" style={css('width:68px;height:68px;border-radius:12px;object-fit:cover')} />
                  <div><div style={css('color:#00589B;font-size:13px')}>Hair Thinning</div><div style={css('font-weight:700;font-size:16px')}>Advanced Hair Growth Serum</div><div style={css('font-size:12px;color:#8A8A8A;margin-top:2px')}>Batch BW2411 · Expires Oct 2027</div></div>
                </div>
                <button onClick={v.confirmScan} style={css('width:100%;margin-top:18px;height:52px;border:none;border-radius:12px;background:#00589B;color:#fff;font-size:17px;font-weight:700;cursor:pointer')}>Yes, this is my product</button>
              </div>
            )}
            {v.scanning && (
              <div style={css('padding:0 16px 34px;display:flex;justify-content:center')}><button onClick={v.closeScan} style={css('background:none;border:none;color:#fff;font-size:15px;font-weight:700;text-decoration:underline;cursor:pointer')}>Type the product name instead</button></div>
            )}
          </div>
        )}

        {v.isQuiz && (
          <div style={css('padding:24px 16px')}>
            <div style={css('font-size:13px;font-weight:700;color:#00589B;letter-spacing:.5px')}>{v.qv.section}</div>
            <div style={css('font-size:23px;font-weight:700;line-height:1.28;margin-top:6px;text-wrap:pretty')}>{v.qv.title}</div>
            <div style={css('font-size:15px;color:#6B6B6B;margin-top:6px;line-height:1.45')}>{v.qv.sub}</div>

            {v.qv.isChoice && (
              <div style={css('display:flex;flex-direction:column;gap:10px;margin-top:22px')}>
                {v.qOpts.map((o: any) => (
                  <div key={o.label} onClick={o.pick} style={{ ...css('display:flex;align-items:center;gap:12px;padding:15px 16px;border-radius:12px;cursor:pointer'), border: '1.5px solid ' + o.border, background: o.bg }}>
                    <div style={{ ...css('width:22px;height:22px;flex-shrink:0;display:flex;align-items:center;justify-content:center;color:#fff'), borderRadius: o.radius, border: '2px solid ' + o.ring, background: o.fill }}><Check w={13} sw={4} /></div>
                    <div style={css('font-size:16px;font-weight:500;flex:1;line-height:1.35')}>{o.label}</div>
                  </div>
                ))}
              </div>
            )}

            {v.qv.isNum && (
              <>
                <div style={css('margin-top:26px;border:1.5px solid #E3E7EC;border-radius:18px;padding:22px 18px;display:flex;align-items:center;justify-content:space-between')}>
                  <button onClick={v.num.minus} style={css('width:52px;height:52px;border-radius:14px;border:none;background:#EAF2F9;color:#00589B;display:flex;align-items:center;justify-content:center;cursor:pointer')}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M5 12h14" /></svg></button>
                  <div style={css('text-align:center')}><div style={css('font-size:44px;font-weight:900;letter-spacing:-1px;line-height:1')}>{v.num.val}</div><div style={css('font-size:14px;color:#6B6B6B;margin-top:6px')}>{v.num.unit}</div></div>
                  <button onClick={v.num.plus} style={css('width:52px;height:52px;border-radius:14px;border:none;background:#EAF2F9;color:#00589B;display:flex;align-items:center;justify-content:center;cursor:pointer')}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M5 12h14" /><path d="M12 5v14" /></svg></button>
                </div>
                <div style={css('display:flex;gap:10px;background:#F3F2EB;border-radius:14px;padding:14px 16px;font-size:14px;line-height:1.5;color:#4A4A4A;margin-top:14px')}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00589B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={css('flex-shrink:0;margin-top:2px')}><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></svg><span>{v.num.tip}</span>
                </div>
              </>
            )}

            {v.qv.isPhoto && (
              <>
                <div style={css('display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:22px')}>
                  {v.slots.map((s: any) => (
                    <label key={s.label} style={css('display:flex;flex-direction:column;gap:8px;cursor:pointer')}>
                      <input type="file" accept="image/*" capture="environment" onChange={s.onFile} style={css('display:none')} />
                      <div style={css('aspect-ratio:3/4;border-radius:14px;overflow:hidden;border:1.5px dashed #B9C8D8;background:repeating-linear-gradient(135deg,#F4F7FA 0 10px,#EBF0F5 10px 20px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#00589B;position:relative')}>
                        {s.has && <img src={s.url} style={css('position:absolute;inset:0;width:100%;height:100%;object-fit:cover')} />}
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" /><circle cx="12" cy="13" r="3" /></svg>
                        <div style={css('font-size:13px;font-weight:700')}>Take photo</div>
                      </div>
                      <div style={css('font-size:13px;line-height:1.4;color:#3A3A3A')}>{s.label}</div>
                    </label>
                  ))}
                </div>
                <div style={css('display:flex;gap:10px;align-items:flex-start;font-size:13px;color:#6B6B6B;line-height:1.5;margin-top:16px')}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={css('flex-shrink:0;margin-top:2px')}><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                  <span>Your photos are private and only visible to you. You can share them with a Be Bodywise doctor if you choose to.</span>
                </div>
              </>
            )}

            <button onClick={v.nextQ} style={{ ...css('width:100%;margin-top:28px;height:54px;border:none;border-radius:12px;color:#fff;font-size:18px;font-weight:700;cursor:pointer'), background: v.nextBg }}>{v.nextLabel}</button>
          </div>
        )}

        {v.isHome && (
          <div style={css('padding:4px 16px 24px;display:flex;flex-direction:column;gap:22px')}>
            <div style={css('border:1px solid #E6E9EE;border-radius:18px;overflow:hidden')}>
              <div style={css('display:flex;gap:14px;padding:14px;align-items:center')}>
                <img src={v.prod.img} style={css('width:84px;height:84px;object-fit:cover;border-radius:12px')} />
                <div style={css('flex:1;min-width:0')}>
                  <div style={css("display:inline-block;font-family:'Source Serif 4',serif;font-style:italic;font-size:14px;background:#E9E3FB;padding:2px 10px;border-radius:6px")}>Week {v.week} of 12</div>
                  <div style={css('font-weight:700;font-size:17px;line-height:1.25;margin-top:6px')}>{v.prod.name}</div>
                  <div style={css('color:#00589B;font-size:14px;margin-top:2px')}>{v.prod.concern}</div>
                </div>
              </div>
              <div style={css('padding:0 14px 14px')}>
                <div style={css('height:8px;border-radius:4px;background:#EAF2F9;overflow:hidden')}><div style={{ ...css('height:8px;background:#00589B'), width: v.journeyPct }} /></div>
                <div style={css('display:flex;justify-content:space-between;font-size:12px;color:#8A8A8A;margin-top:6px')}><span>Day {v.day}</span><span>Full results usually show by day 84</span></div>
              </div>
            </div>

            {v.checkinDue && (
              <div style={css('background:#F3F2EB;border-radius:20px;padding:22px 20px')}>
                <div style={css('font-size:21px;font-weight:700;line-height:1.25')}>Your week {v.week} check-in is ready.</div>
                <div style={css('font-size:15px;color:#5E5E5E;margin-top:8px;line-height:1.5')}>It has {v.ciCount} questions and takes about three minutes. Your answers and photos show how things are really changing.</div>
                <button onClick={v.goCheckin} style={css('width:100%;margin-top:16px;height:50px;border:none;border-radius:10px;background:#00589B;color:#fff;font-size:17px;font-weight:700;cursor:pointer')}>Start check-in</button>
              </div>
            )}
            {v.checkinDone && (
              <div onClick={v.goResult} style={css('background:#EAF2F9;border-radius:20px;padding:18px 20px;cursor:pointer;display:flex;align-items:center;gap:12px')}>
                <div style={css('flex:1')}><div style={css('font-size:13px;color:#00589B;font-weight:700;letter-spacing:.4px')}>YOUR LATEST GUIDANCE</div><div style={css('font-size:17px;font-weight:700;margin-top:4px;line-height:1.3')}>{v.advice.title}</div><div style={css('font-size:14px;color:#5E5E5E;margin-top:4px')}>Your next check-in opens in 7 days.</div></div>
                <ChevR w={20} sw={2.4} stroke="#00589B" />
              </div>
            )}

            <div>
              <div style={css('display:flex;justify-content:space-between;align-items:baseline')}><div style={css('font-size:21px;font-weight:700')}>Today's routine</div><div style={css('font-size:14px;color:#6B6B6B')}>{v.doneCount} of {v.routineLen} done</div></div>
              <div style={css('font-size:13px;color:#8A8A8A;margin-top:3px')}>This is based on the usage instructions for your {v.prod.short}.</div>
              <div style={css('display:flex;flex-direction:column;gap:10px;margin-top:12px')}>
                {v.routine.map((r: any) => (
                  <div key={r.t} onClick={r.toggle} style={css('display:flex;gap:12px;align-items:center;padding:14px;border:1px solid #E6E9EE;border-radius:14px;cursor:pointer')}>
                    <div style={{ ...css('width:26px;height:26px;border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0;color:#fff'), border: '2px solid ' + r.ring, background: r.fill }}><Check w={14} sw={3.5} /></div>
                    <div style={css('flex:1')}><div style={css('font-weight:700;font-size:15px')}>{r.t}</div><div style={css('font-size:13px;color:#6B6B6B;margin-top:2px;line-height:1.4')}>{r.d}</div></div>
                    <div style={css('font-size:12px;color:#6B6B6B;background:#F2F3F5;padding:4px 8px;border-radius:6px;font-weight:700')}>{r.when}</div>
                  </div>
                ))}
              </div>
            </div>

            <div style={css('display:grid;grid-template-columns:1fr 1fr;gap:12px')}>
              <div onClick={v.goGuide} style={css('border:1px solid #E6E9EE;border-radius:16px;padding:16px;cursor:pointer')}>
                <div style={css('width:40px;height:40px;border-radius:10px;background:#EAF2F9;display:flex;align-items:center;justify-content:center;color:#00589B')}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></svg></div>
                <div style={css('font-weight:700;font-size:16px;margin-top:12px')}>How to use</div><div style={css('font-size:13px;color:#6B6B6B;margin-top:2px')}>See the steps and what to expect.</div>
              </div>
              <div onClick={v.goProgress} style={css('border:1px solid #E6E9EE;border-radius:16px;padding:16px;cursor:pointer')}>
                <div style={css('width:40px;height:40px;border-radius:10px;background:#EAF2F9;display:flex;align-items:center;justify-content:center;color:#00589B')}><Trend w={22} sw={2} /></div>
                <div style={css('font-weight:700;font-size:16px;margin-top:12px')}>My progress</div><div style={css('font-size:13px;color:#6B6B6B;margin-top:2px')}>You have done {v.histCi} check-ins.</div>
              </div>
            </div>

            <div onClick={v.openExpert} style={css('display:flex;gap:14px;align-items:center;padding:14px;border:1px solid #E6E9EE;border-radius:16px;cursor:pointer')}>
              <img src="/assets/doc.png" style={css('width:60px;height:60px;border-radius:12px;object-fit:cover;object-position:top')} />
              <div style={css('flex:1')}><div style={css('font-weight:700;font-size:15px')}>Do you have a question?</div><div style={css('font-size:13px;color:#6B6B6B;margin-top:2px;line-height:1.4')}>A Be Bodywise doctor can review your progress with you.</div></div>
              <div style={css('font-size:14px;font-weight:700;color:#00589B;border:1.5px solid #00589B;border-radius:8px;padding:8px 12px')}>Talk now</div>
            </div>
          </div>
        )}

        {v.isGuide && (
          <div style={css('padding:0 0 24px')}>
            <div style={css('background:linear-gradient(180deg,#DCE5F0,#EEF3F8);display:flex;justify-content:center;padding:18px 0 0')}><img src={v.prod.img} style={css('width:220px;height:200px;object-fit:cover;object-position:center 30%')} /></div>
            <div style={css('padding:18px 16px 0')}>
              <div style={css('color:#00589B;font-size:14px')}>{v.prod.concern}</div>
              <div style={css('font-size:22px;font-weight:700;margin-top:2px')}>{v.prod.name}</div>
              <div style={css('display:flex;gap:8px;margin-top:10px')}>{v.prod.tags.map((t: string) => <div key={t} style={css('background:#F2F3F5;color:#6B6B6B;font-weight:700;font-size:13px;padding:5px 10px;border-radius:6px')}>{t}</div>)}</div>
              <div style={css('font-size:19px;font-weight:700;margin-top:26px')}>How to use</div>
              <div style={css('display:flex;flex-direction:column;margin-top:10px')}>
                {v.prod.steps.map((s: any) => (
                  <div key={s.n} style={css('display:flex;gap:14px;padding:12px 0;border-bottom:1px solid #F0F0F0')}>
                    <div style={css('width:28px;height:28px;border-radius:8px;background:#00589B;color:#fff;font-size:14px;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0')}>{s.n}</div>
                    <div style={css('font-size:15px;line-height:1.45;padding-top:3px')}>{s.t}</div>
                  </div>
                ))}
              </div>
              <div style={css('font-size:19px;font-weight:700;margin-top:26px')}>What to expect</div>
              <div style={css('display:flex;flex-direction:column;margin-top:12px;border-left:2px solid #D6E3EF;margin-left:8px')}>
                {v.prod.expectV.map((e: any) => (
                  <div key={e.w} style={css('position:relative;padding:0 0 18px 20px')}>
                    <div style={{ ...css('position:absolute;left:-7px;top:3px;width:12px;height:12px;border-radius:3px;border:2px solid #fff'), background: e.dot }} />
                    <div style={css("font-family:'Source Serif 4',serif;font-style:italic;font-size:15px;color:#00589B")}>{e.w}</div>
                    <div style={css('font-size:15px;margin-top:2px;line-height:1.45')}>{e.t}</div>
                  </div>
                ))}
              </div>
              <div style={css('background:#F3F2EB;border-radius:14px;padding:14px 16px;font-size:14px;line-height:1.5;color:#4A4A4A;margin-top:6px')}><b>Good to know:</b> {v.prod.note}</div>
            </div>
          </div>
        )}

        {v.isResult && (
          <div style={css('padding:24px 16px;display:flex;flex-direction:column;gap:18px')}>
            <div style={{ ...css('border-radius:22px;padding:24px 22px'), background: v.advice.bg }}>
              <div style={css("display:inline-block;font-family:'Source Serif 4',serif;font-style:italic;font-size:15px;background:#fff;padding:3px 10px;border-radius:6px")}>{v.advice.tag}</div>
              <div style={css("font-family:'Source Serif 4',serif;font-weight:600;font-size:26px;line-height:1.22;color:#14325A;margin-top:14px;text-wrap:balance")}>{v.advice.title}</div>
              <div style={css('font-size:15px;line-height:1.55;color:#3E4A58;margin-top:10px')}>{v.advice.body}</div>
            </div>
            <div style={css('display:grid;grid-template-columns:1fr 1fr;gap:10px')}>
              <div style={css('border:1px solid #E6E9EE;border-radius:14px;padding:14px')}><div style={css('font-size:12px;color:#6B6B6B')}>{v.metricLabel}</div><div style={css('font-size:24px;font-weight:900;margin-top:4px')}>{v.lastM}</div><div style={{ ...css('font-size:12px;font-weight:700;margin-top:2px'), color: v.deltaColor }}>{v.deltaText}</div></div>
              <div style={css('border:1px solid #E6E9EE;border-radius:14px;padding:14px')}><div style={css('font-size:12px;color:#6B6B6B')}>Used this week</div><div style={css('font-size:24px;font-weight:900;margin-top:4px')}>{v.lastUse} of 7</div><div style={css('font-size:12px;color:#6B6B6B;font-weight:700;margin-top:2px')}>{v.prod.useWord}</div></div>
            </div>
            <div style={css('font-size:18px;font-weight:700')}>What to do next</div>
            <div style={css('display:flex;flex-direction:column;gap:10px;margin-top:-6px')}>
              {v.advice.steps.map((s: string) => (
                <div key={s} style={css('display:flex;gap:12px;align-items:flex-start;padding:14px;border:1px solid #E6E9EE;border-radius:14px')}><div style={css('width:8px;height:8px;border-radius:2px;background:#00589B;margin-top:7px;flex-shrink:0')} /><div style={css('font-size:15px;line-height:1.45')}>{s}</div></div>
              ))}
            </div>
            <button onClick={v.advice.cta} style={css('width:100%;height:54px;border:none;border-radius:12px;background:#00589B;color:#fff;font-size:18px;font-weight:700;cursor:pointer')}>{v.advice.ctaLabel}</button>
            <button onClick={v.goProgress} style={css('width:100%;height:44px;border:none;background:none;color:#00589B;font-size:16px;font-weight:700;cursor:pointer;margin-top:-8px')}>See my progress</button>
          </div>
        )}

        {v.isProgress && (
          <div style={css('padding:20px 16px;display:flex;flex-direction:column;gap:24px')}>
            <div>
              <div style={css("font-family:'Source Serif 4',serif;font-weight:600;font-size:25px;line-height:1.25;color:#14325A;text-wrap:pretty")}>{v.pr.head}</div>
              <div style={css('font-size:15px;line-height:1.55;color:#4A4A4A;margin-top:8px')}>{v.pr.sub}</div>
            </div>

            <div style={css('border:1px solid #E6E9EE;border-radius:18px;padding:18px 14px 14px')}>
              <div style={css('display:flex;justify-content:space-between;align-items:baseline;padding:0 4px')}><div style={css('font-weight:700;font-size:15px')}>{v.metricLabel}</div><div style={css('font-size:12px;color:#6B6B6B')}>{v.pr.dir}</div></div>
              <div style={css('position:relative;margin-top:12px')}>
                <svg viewBox="0 0 320 170" style={css('width:100%;display:block;overflow:visible')}>
                  <line x1="24" y1="20" x2="312" y2="20" stroke="#F0F2F5" /><line x1="24" y1="80" x2="312" y2="80" stroke="#F0F2F5" /><line x1="24" y1="140" x2="312" y2="140" stroke="#E3E7EC" />
                  <polygon points={v.ch.band} fill="#EAF2F9" />
                  <polyline points={v.ch.exp} fill="none" stroke="#9FBCD9" strokeWidth="1.5" strokeDasharray="4 4" />
                  <polyline points={v.ch.line} fill="none" stroke="#00589B" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                  <path d={v.ch.dots} fill="#fff" stroke="#00589B" strokeWidth="2.5" />
                  <text x="0" y="24" fontSize="10" fill="#8A8A8A" fontFamily="Satoshi">{v.ch.top}</text>
                  <text x="0" y="144" fontSize="10" fill="#8A8A8A" fontFamily="Satoshi">{v.ch.bot}</text>
                </svg>
                <div style={css('display:flex;justify-content:space-between;padding:6px 0 0 18px;font-size:11px;color:#8A8A8A')}>
                  {v.ch.xl.map((x: string) => <span key={x}>{x}</span>)}
                </div>
              </div>
              <div style={css('display:flex;gap:16px;font-size:12px;color:#6B6B6B;margin-top:12px;padding:0 4px;flex-wrap:wrap')}>
                <div style={css('display:flex;align-items:center;gap:6px')}><div style={css('width:14px;height:3px;background:#00589B;border-radius:2px')} />Your numbers</div>
                <div style={css('display:flex;align-items:center;gap:6px')}><div style={css('width:14px;height:10px;background:#EAF2F9;border-radius:2px')} />Typical range for most users</div>
              </div>
            </div>

            <div>
              <div style={css('font-size:18px;font-weight:700')}>Your photos</div>
              <div style={css('font-size:14px;color:#6B6B6B;margin-top:3px')}>Compare the same angle over time. Small changes are easier to see side by side.</div>
              <div style={css('display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px')}>
                {v.compare.map((c: any) => (
                  <div key={c.ph}>
                    <div style={css('aspect-ratio:3/4;border-radius:14px;overflow:hidden;background:repeating-linear-gradient(135deg,#F4F7FA 0 10px,#EBF0F5 10px 20px);position:relative;display:flex;align-items:center;justify-content:center')}>
                      {c.has && <img src={c.url} style={css('position:absolute;inset:0;width:100%;height:100%;object-fit:cover')} />}
                      <div style={css('font-family:ui-monospace,monospace;font-size:11px;color:#7D8DA0;text-align:center;padding:0 10px')}>{c.ph}</div>
                    </div>
                    <div style={css('font-size:13px;font-weight:700;margin-top:6px')}>{c.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div style={css('font-size:18px;font-weight:700')}>How regularly you used it</div>
              <div style={css('font-size:14px;color:#6B6B6B;margin-top:3px')}>{v.pr.useLine}</div>
              <div style={css('display:flex;gap:8px;margin-top:14px;align-items:flex-end;height:70px')}>
                {v.useBars.map((u: any) => (
                  <div key={u.l} style={css('flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end')}>
                    <div style={{ ...css('width:100%;border-radius:6px 6px 3px 3px'), background: u.c, height: u.h }} />
                    <div style={css('font-size:11px;color:#6B6B6B')}>{u.l}</div>
                  </div>
                ))}
              </div>
            </div>

            <div style={css('background:#F3F2EB;border-radius:16px;padding:16px;font-size:14px;line-height:1.55;color:#4A4A4A')}><b>A realistic view:</b> {v.prod.metric.honest}</div>

            <div onClick={v.openExpert} style={css('display:flex;gap:12px;align-items:center;padding:14px;border:1px solid #E6E9EE;border-radius:16px;cursor:pointer')}>
              <div style={css('width:40px;height:40px;border-radius:10px;background:#EAF2F9;color:#00589B;display:flex;align-items:center;justify-content:center;flex-shrink:0')}><Msg /></div>
              <div style={css('flex:1;font-size:14px;line-height:1.4')}><b>Share this report with a doctor.</b> They will see your numbers and photos before the call.</div>
            </div>
          </div>
        )}

        {v.isSetup && (
          <div style={css('padding:56px 24px 24px;min-height:calc(100vh - 84px);display:flex;flex-direction:column;align-items:center;text-align:center')}>
            <img src={v.prod.img} style={css('width:120px;height:120px;border-radius:22px;object-fit:cover;animation:pulse 1.6s ease-in-out infinite')} />
            <div style={css('font-size:13px;font-weight:700;color:#00589B;letter-spacing:.5px;margin-top:28px')}>SETTING UP YOUR JOURNEY</div>
            <div style={css("font-family:'Source Serif 4',serif;font-weight:600;font-size:26px;line-height:1.22;color:#14325A;margin-top:10px;text-wrap:balance")}>We are building a plan around your answers.</div>
            <div style={css('font-size:15px;line-height:1.5;color:#6B6B6B;margin-top:8px')}>This only takes a moment.</div>
            <div style={css('width:100%;height:8px;border-radius:4px;background:#EAF2F9;overflow:hidden;margin-top:28px')}><div style={{ ...css('height:8px;background:#00589B;transition:width .6s ease'), width: (v.setupStep / SETUP_STEPS.length * 100) + '%' }} /></div>
            <div style={css('width:100%;display:flex;flex-direction:column;gap:10px;margin-top:20px;text-align:left')}>
              {SETUP_STEPS.map((label, i) => {
                const done = i < v.setupStep, active = i === v.setupStep;
                return (
                  <div key={label} style={{ ...css('display:flex;gap:12px;align-items:center;padding:14px;border-radius:12px;transition:border-color .3s,background .3s'), border: '1.5px solid ' + (done || active ? '#00589B' : '#E3E7EC'), background: done ? '#F2F7FC' : '#fff' }}>
                    <div style={{ ...css('width:22px;height:22px;border-radius:6px;flex-shrink:0;display:flex;align-items:center;justify-content:center;color:#fff;transition:background .3s'), border: '2px solid ' + (done || active ? '#00589B' : '#C4CBD4'), background: done ? '#00589B' : '#fff', animation: active ? 'pulse 1.2s ease-in-out infinite' : undefined }}><Check w={13} sw={4} /></div>
                    <div style={{ ...css('font-size:16px;font-weight:500;flex:1;line-height:1.35'), color: done || active ? '#1C1C1C' : '#8A8A8A' }}>{label}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {v.sheetOpen && (
          <>
            <div onClick={v.closeExpert} style={css('position:fixed;inset:0;background:rgba(10,20,35,.45);z-index:30')} />
            <div style={css('position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:100%;max-width:430px;background:#fff;border-radius:22px 22px 0 0;z-index:31;padding:10px 18px 28px')}>
              <div style={css('width:40px;height:4px;border-radius:2px;background:#DADDE2;margin:0 auto 16px')} />
              {v.sheetPick && (
                <>
                  <div style={css('display:flex;gap:14px;align-items:center')}>
                    <div style={css('position:relative')}><img src="/assets/doc.png" style={css('width:72px;height:72px;border-radius:14px;object-fit:cover;object-position:top')} /><div style={css('position:absolute;left:4px;top:4px;background:#1E8A5B;color:#fff;font-size:10px;font-weight:700;padding:2px 6px;border-radius:4px')}>Online</div></div>
                    <div style={css('flex:1')}><div style={css('font-size:13px;color:#00589B;font-weight:700')}>Be Bodywise Doctor</div><div style={css('font-size:18px;font-weight:700;margin-top:2px')}>Dr. Neha Suryawanshi</div><div style={css('font-size:13px;color:#6B6B6B;margin-top:2px')}>{v.prod.doctor} · 14 years of experience</div></div>
                  </div>
                  <div style={css('display:flex;gap:10px;align-items:flex-start;background:#EAF2F9;border-radius:12px;padding:12px 14px;margin-top:16px;font-size:14px;line-height:1.45;color:#26425F')}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00589B" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={css('flex-shrink:0;margin-top:2px')}><path d="M20 6 9 17l-5-5" /></svg>
                    <span>Your {v.histCi} check-ins, photos and product details will be shared, so you will not need to explain everything again.</span>
                  </div>
                  <button onClick={v.startCall} style={css('width:100%;margin-top:18px;height:54px;border:none;border-radius:12px;background:#00589B;color:#fff;font-size:17px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px')}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>Talk now @ ₹30/min</button>
                  <button onClick={v.startChat} style={css('width:100%;margin-top:10px;height:52px;border:1.5px solid #00589B;border-radius:12px;background:#fff;color:#00589B;font-size:17px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px')}><Msg />Send a free message</button>
                </>
              )}
              {v.sheetCall && (
                <div style={css('display:flex;flex-direction:column;align-items:center;text-align:center;padding:8px 0')}>
                  <img src="/assets/doc.png" style={css('width:96px;height:96px;border-radius:20px;object-fit:cover;object-position:top;animation:pulse 1.6s ease-in-out infinite')} />
                  <div style={css('font-size:19px;font-weight:700;margin-top:16px')}>{v.callTitle}</div>
                  <div style={css('font-size:14px;color:#6B6B6B;margin-top:6px;line-height:1.5;max-width:300px')}>{v.callSub}</div>
                  <button onClick={v.closeExpert} style={css('width:100%;margin-top:22px;height:52px;border:none;border-radius:12px;background:#F2F3F5;color:#1C1C1C;font-size:16px;font-weight:700;cursor:pointer')}>{v.callBtn}</button>
                </div>
              )}
            </div>
          </>
        )}

        <div style={css('position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:100%;max-width:430px;background:#fff;border-top:1px solid #ECECEC;display:grid;grid-template-columns:repeat(5,1fr);padding:8px 0 14px;z-index:10')}>
          <div style={css('display:flex;flex-direction:column;align-items:center;gap:3px;color:#7A7A7A;font-size:12px')}><img src="/assets/nav-foryou.png" style={css('width:26px;height:26px;object-fit:contain')} />For You</div>
          <div style={css('display:flex;flex-direction:column;align-items:center;gap:3px;color:#7A7A7A;font-size:12px')}><img src="/assets/nav-shop.png" style={css('width:26px;height:26px;object-fit:contain')} />Shop</div>
          <div onClick={v.goHomeTab} style={css('display:flex;flex-direction:column;align-items:center;gap:3px;color:#00589B;font-size:12px;font-weight:700;cursor:pointer')}><div style={css('width:26px;height:26px;border-radius:7px;background:#00589B;display:flex;align-items:center;justify-content:center;color:#fff')}><Trend w={16} sw={2.6} /></div>Journey</div>
          <div style={css('display:flex;flex-direction:column;align-items:center;gap:3px;color:#7A7A7A;font-size:12px')}><img src="/assets/nav-doctors.png" style={css('width:26px;height:26px;object-fit:contain')} />Doctors</div>
          <div style={css('display:flex;flex-direction:column;align-items:center;gap:3px;color:#7A7A7A;font-size:12px')}><img src="/assets/lotion.png" style={css('width:26px;height:26px;object-fit:cover;border-radius:4px')} />Urea Lotion</div>
        </div>
      </div>
    );
  }
}
