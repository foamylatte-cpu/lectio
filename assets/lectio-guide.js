/* 고전독회 Lectio — 읽기 가이드 엔진
   작품 페이지는 window.LECTIO_GUIDE(작품 id)와 window.LECTIO_DATA_URL(작품 JSON 주소)을 정하고
   <div class="wrap"><div id="guide"></div></div> 안에 이 파일로 가이드를 그린다.
   작품 내용은 JSON에만 있다. 형식은 docs/NEW-GUIDE.md 참고.
   localStorage 키는 작품 JSON의 prefix + plan/done/lens/quiz/bq/bqd/cl/sel/updated.
   〈일리아스〉는 prefix 'il-'이라 예전 키(il-done 등)와 그대로 같다. */
(function () {
  const root = document.getElementById('guide');
  const url = window.LECTIO_DATA_URL || 'guide.json';
  fetch(url, { cache: 'no-cache' })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(build)
    .catch(err => {
      console.error(err);
      root.innerHTML = '<p class="loading">가이드를 불러오지 못했습니다. 새로 고침 해 주세요.</p>';
    });

  function build(G) {
    const PFX = G.prefix;
    const K = s => PFX + s;
    const UNIT = G.unit || '권';
    const store = {
      get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
      set(k, v) {
        try { localStorage.setItem(k, JSON.stringify(v)); if (k !== K('sel')) localStorage.setItem(K('updated'), JSON.stringify(Date.now())); } catch (e) {}
        try { window.dispatchEvent(new CustomEvent('lectio:change', { detail: k })); } catch (e) {}
      }
    };
    const $ = id => document.getElementById(id);
    if (G.docTitle) document.title = G.docTitle;

    /* ---------- skeleton ---------- */
    const views = G.views;
    const has = t => views.some(v => v.type === t);
    const B = G.books || [];
    const L = G.lenses || [];
    const Q = G.quiz || [];
    const N = B.length;
    const parts = [];
    if (has('books')) parts.push(['r', '읽기']);
    if (has('lenses')) parts.push(['l', '질문']);
    if (has('quiz')) parts.push(['q', '퀴즈']);
    if (has('books')) parts.push(['b', `${UNIT}별 문제`]);

    let html = `<header class="hero" id="hero">
  <div class="label">${G.label || '고전독회 Lectio · 읽기 지도'}</div>
  <h1>${G.title}</h1>
  ${G.proem ? `<div class="proem"><span class="gr">${G.proem.gr}</span><span class="ko">${G.proem.ko}</span></div>` : ''}
  ${G.lede ? `<p class="lede">${G.lede}</p>` : ''}
</header>
<div class="stick">
<nav class="chips" aria-label="섹션">${views.map(v => `<a href="#${v.id}">${v.name}</a>`).join('')}</nav>
<div class="overall" aria-live="polite">
  <span class="pct" id="ovPct">0%</span>
  <div class="track" role="progressbar" aria-label="가이드 전체 진행률" aria-valuemin="0" aria-valuemax="100" id="ovTrack">${parts.map(([k]) => `<i class="t-${k}" id="ov${k}"></i>`).join('')}</div>
  <div class="parts">${parts.map(([k, t]) => `<span class="k-${k}" id="ov${k}t">${t}</span>`).join('')}</div>
</div>
</div>`;
    views.forEach(v => {
      html += `<section id="${v.id}">`;
      if (v.type === 'html') html += v.html;
      else {
        html += `<h2>${v.title}</h2>`;
        if (v.intro) html += `<p class="sec-intro">${v.intro}</p>`;
        if (v.type === 'facts') html += `<div class="facts deck" id="factDeck">${v.cards.map(c => `<div class="fact"><div class="k">${c.k}</div><div><h3>${c.h}</h3><p>${c.p}</p></div></div>`).join('')}</div>`;
        if (v.type === 'people') {
          html += `<div class="seg" role="group" aria-label="진영">${v.groups.map((g, i) => `<button type="button" data-f="${g.id}" aria-pressed="${i === 0}">${g.name}</button>`).join('')}</div>
<p class="sec-intro" id="groupNote" hidden></p><div class="people" id="peopleList"></div>`;
        }
        if (v.type === 'books') {
          html += `${(G.plans || []).length > 1 ? `<div class="seg plan2" role="group" aria-label="읽는 방식">${G.plans.map(p => `<button type="button" data-plan="${p.id}">${p.name}</button>`).join('')}</div>` : ''}
<div class="progress"><span id="progLabel"></span><button class="btn" type="button" id="resetProg">기록 지우기</button></div>
<div class="grid24" id="bookGrid"></div>
<div class="legend"><span><i class="lg-read"></i>읽을 ${UNIT}</span><span><i class="lg-sup"></i>일부만</span><span><i class="lg-skip"></i>요약으로</span><span><i class="lg-done"></i>읽음</span></div>
<div id="bookDetail"></div>`;
        }
        if (v.type === 'lenses') html += '<div class="q6" id="lensList"></div>';
        if (v.type === 'quiz') html += '<div class="quiz deck" id="quizList"></div><div class="score"><span id="scoreLabel">0 / 0</span><button class="btn" type="button" id="resetQuiz">다시 풀기</button></div>';
      }
      html += '</section>';
    });
    html += `<footer>
  <details class="move" id="moveBox">
    <summary>내 기록 옮기기</summary>
    <div class="move-in">
      <p>진도와 답은 이 기기의 브라우저에 저장됩니다. 로그인하면 계정에도 저장됩니다. 로그인하지 않고 다른 기기로 옮길 때 아래 코드를 쓰세요.</p>
      <div class="row"><button class="btn pri" type="button" id="mvCopy">기록 코드 복사</button><span id="mvMsg" class="mv-msg" aria-live="polite"></span></div>
      <textarea id="mvOut" readonly aria-label="내 기록 코드" hidden></textarea>
      <label for="mvIn" class="label" style="display:block;margin-top:14px">다른 기기에서 복사한 코드 붙여넣기</label>
      <textarea id="mvIn" placeholder="LECTIO1. 로 시작하는 코드"></textarea>
      <div class="row"><button class="btn" type="button" id="mvLoad">불러오기</button><button class="btn" type="button" id="mvSure" hidden>이 기기 기록을 덮어쓰고 불러오기</button></div>
    </div>
  </details>
  ${G.materials ? '<a class="matlink" href="materials.html">작품 자료: 번역본, 발제, 참고 자료 ›</a>' : ''}
  ${G.source ? `<p style="margin-top:14px">${G.source}</p>` : ''}
</footer>`;
    root.innerHTML = html;

    /* ---------- state ---------- */
    let lensSeen = store.get(K('lens'), {});
    let qAns = store.get(K('quiz'), {});
    let bqAns = store.get(K('bq'), {});
    let bqDraft = store.get(K('bqd'), {});
    let clAns = store.get(K('cl'), {});
    let plan = store.get(K('plan'), G.plans && G.plans[0] ? G.plans[0].id : 'core');
    if (G.plans && !G.plans.some(p => p.id === plan)) plan = G.plans[0].id;
    let done = store.get(K('done'), {});
    let selBook = store.get(K('sel'), N ? B[0].n : 1);
    if (N && !B.some(b => b.n === selBook)) selBook = B[0].n;
    let ovReady = false, bookT = 0, bookR = 0;
    const tabState = {}, deckIdx = {};
    const norm = x => String(x).toLowerCase().replace(/[\s.,'"·]/g, '');
    const planOf = () => (G.plans || []).find(p => p.id === plan) || { labels: {} };
    const modeOf = b => (b.modes && b.modes[plan]) || 'slow';
    const counts = m => m === 'slow' || m === 'sup' || m === 'fast';
    const bookBy = n => B.find(b => b.n === n);

    /* ---------- overall progress: every unit counts equally ---------- */
    function setPart(k, x, tot, label) {
      const bar = $('ov' + k), t = $('ov' + k + 't');
      if (!bar) return;
      bar.style.width = (tot ? x / tot * 100 : 0) + '%';
      t.textContent = label;
    }
    function updateOverall() {
      if (!ovReady) return;
      const lT = has('lenses') ? L.length : 0, lR = has('lenses') ? Object.keys(lensSeen).length : 0;
      const qT = has('quiz') ? Q.length : 0, qR = has('quiz') ? Object.keys(qAns).length : 0;
      let bT = 0, bR = 0;
      B.forEach(b => {
        if (!counts(modeOf(b))) return;
        (b.qs || []).forEach((q, k) => { bT++; if (bqAns[b.n + '-' + k]) bR++; });
        if (b.cloze) { bT++; if (clAns[b.n] && clAns[b.n].checked) bR++; }
      });
      const tot = bookT + lT + qT + bT;
      const pct = tot ? Math.round((bookR + lR + qR + bR) / tot * 100) : 0;
      $('ovPct').textContent = pct + '%';
      $('ovTrack').setAttribute('aria-valuenow', pct);
      setPart('r', bookR, tot, `읽기 ${bookR}/${bookT}${UNIT}`);
      setPart('l', lR, tot, `질문 ${lR}/${lT}`);
      setPart('q', qR, tot, `퀴즈 ${qR}/${qT}`);
      setPart('b', bR, tot, `${UNIT}별 문제 ${bR}/${bT}`);
    }

    /* ---------- card deck (swipe or arrows) ---------- */
    function makeDeck(deck, key, isOk) {
      const cards = [...deck.children]; if (!cards.length) return;
      const nav = document.createElement('div'); nav.className = 'dnav';
      nav.innerHTML = `<button type="button" aria-label="이전">‹</button><span class="dots">${cards.map((c, i) => `<i data-i="${i}" title="${i + 1}"></i>`).join('')}</span><button type="button" aria-label="다음">›</button>`;
      deck.appendChild(nav);
      const [prev, next] = nav.querySelectorAll('button'), dots = nav.querySelectorAll('i');
      const go = i => {
        i = Math.max(0, Math.min(cards.length - 1, i || 0)); deckIdx[key] = i;
        cards.forEach((c, j) => c.hidden = j !== i); prev.disabled = i === 0; next.disabled = i === cards.length - 1;
        dots.forEach((d, j) => { d.classList.toggle('on', j === i); d.classList.toggle('ok', !!(isOk && isOk(j))); });
      };
      prev.addEventListener('click', () => go(deckIdx[key] - 1)); next.addEventListener('click', () => go(deckIdx[key] + 1));
      dots.forEach(d => d.addEventListener('click', () => go(+d.dataset.i)));
      let x0 = null;
      deck.addEventListener('touchstart', e => { if (e.target.closest('input,textarea')) return; x0 = e.touches[0].clientX; }, { passive: true });
      deck.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) go(deckIdx[key] + (dx < 0 ? 1 : -1)); }, { passive: true });
      deck._refresh = () => go(deckIdx[key]);
      go(deckIdx[key] || 0);
    }

    /* ---------- people ---------- */
    const pv = views.find(v => v.type === 'people');
    if (pv) {
      const pl = $('peopleList'), gOf = id => pv.groups.find(g => g.id === id) || {};
      pv.list.forEach(p => {
        const g = gOf(p.g);
        const el = document.createElement('details'); el.className = 'person'; el.dataset.s = p.g;
        el.innerHTML = `<summary><span><span class="nm">${p.n}</span><span class="rom">${p.r || ''}</span>${p.e ? `<span class="ep">${p.e}</span>` : ''}</span><span class="side s-${g.color || 'dash'}">${g.tag || g.name || ''}</span></summary><div class="body"><p>${p.d}</p></div>`;
        pl.appendChild(el);
      });
      const pick = f => {
        document.querySelectorAll('#people .seg button').forEach(x => x.setAttribute('aria-pressed', x.dataset.f === f));
        pl.querySelectorAll('.person').forEach(p => { p.hidden = p.dataset.s !== f; });
        const note = gOf(f).note, nb = $('groupNote');
        nb.hidden = !note; nb.innerHTML = note || '';
      };
      document.querySelectorAll('#people .seg button').forEach(b => b.addEventListener('click', () => pick(b.dataset.f)));
      pick(pv.groups[0].id);
    }

    /* ---------- books ---------- */
    const TAG = { mc: '객관식', short: '단답', essay: '서술' };
    const phaseOf = n => { let ph = ''; Object.keys(G.phases || {}).forEach(k => { if (+k <= n) ph = G.phases[k]; }); return ph; };
    const modeCls = { slow: 'm-read', fast: 'm-read', sup: 'm-sup', opt: 'm-skip', skip: 'm-skip' };
    const lensFor = n => L.map((l, i) => (l.books || []).includes(n) ? i : -1).filter(i => i >= 0);

    function refreshCount(box, n) {
      if (box._refresh) box._refresh();
      const c = box.closest('.inner').querySelector('.qcount');
      const b = bookBy(n);
      if (c) c.textContent = `${b.qs.filter((q, k) => bqAns[n + '-' + k]).length}/${b.qs.length}`;
    }
    function renderBQ(box, n) {
      bookBy(n).qs.forEach((q, k) => {
        const key = n + '-' + k, id = `bq${n}-${k}`;
        const el = document.createElement('div'); el.className = 'bq';
        el.innerHTML = `<div class="bqh"><span class="tag">${TAG[q.t]}</span><b>${q.q}</b></div><div class="bqb"></div><div class="fb" hidden></div>`;
        const body = el.querySelector('.bqb'), fb = el.querySelector('.fb');
        const save = v => { bqAns[key] = v; store.set(K('bq'), bqAns); refreshCount(box, n); updateOverall(); };
        if (q.t === 'mc') {
          body.innerHTML = '<div class="opts"></div>'; const oc = body.firstChild;
          const show = j => {
            oc.querySelectorAll('button').forEach((x, i) => { x.disabled = true; if (i === q.a) x.classList.add('right'); else if (i === j) x.classList.add('wrong'); });
            fb.innerHTML = `<b>${j === q.a ? '맞았습니다.' : '정답은 \'' + q.o[q.a] + '\'입니다.'}</b> ${q.e}`; fb.hidden = false; if (j === q.a) el.classList.add('ans-ok');
          };
          q.o.forEach((o, j) => {
            const b = document.createElement('button'); b.type = 'button'; b.id = `${id}o${j}`; b.textContent = o;
            b.addEventListener('click', () => { if (bqAns[key]) return; save({ v: j }); show(j); }); oc.appendChild(b);
          });
          if (bqAns[key]) show(bqAns[key].v);
        } else if (q.t === 'short') {
          body.innerHTML = `<div class="row"><input type="text" id="${id}" autocomplete="off" placeholder="답을 적고 확인"><button class="btn pri" type="button">확인</button><button class="btn" type="button">정답 보기</button></div>`;
          const inp = body.querySelector('input'), [ok, giveup] = body.querySelectorAll('button');
          const show = (v, gave) => {
            const right = !gave && q.a.some(a => norm(v).includes(norm(a)));
            inp.value = v || ''; inp.disabled = true; ok.disabled = true; giveup.disabled = true;
            fb.innerHTML = `<b>${right ? '맞았습니다.' : (gave ? '' : '아쉽네요. ') + '정답: ' + q.a[0]}</b> ${q.e}`; fb.hidden = false; if (right) el.classList.add('ans-ok');
          };
          const check = () => { if (!inp.value.trim()) return; save({ v: inp.value.trim() }); show(inp.value.trim(), false); };
          ok.addEventListener('click', check); inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
          giveup.addEventListener('click', () => { save({ v: '', gave: 1 }); show('', true); });
          if (bqAns[key]) show(bqAns[key].v, bqAns[key].gave);
        } else {
          body.innerHTML = `<textarea id="${id}" placeholder="두세 문장이면 충분합니다"></textarea><div class="row"><button class="btn pri" type="button">예시 답과 비교</button></div>`;
          const ta = body.querySelector('textarea'), b = body.querySelector('button');
          ta.value = (bqAns[key] && bqAns[key].v) || bqDraft[key] || '';
          ta.addEventListener('input', () => { bqDraft[key] = ta.value; store.set(K('bqd'), bqDraft); });
          const show = () => { b.hidden = true; fb.innerHTML = `<b>생각해 볼 방향</b><span class="model">${q.a}</span>`; fb.hidden = false; };
          b.addEventListener('click', () => { save({ v: ta.value.trim() }); show(); });
          if (bqAns[key]) show();
        }
        box.appendChild(el);
      });
    }

    function renderBooks() {
      let target = 0, read = 0;
      const grid = $('bookGrid'); grid.innerHTML = '';
      B.forEach(bk => {
        const n = bk.n, m = modeOf(bk);
        if (counts(m)) { target++; if (done[n]) read++; }
        const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.id = 'g' + n;
        b.className = (done[n] ? 'done' : modeCls[m]); b.title = `${n}${UNIT} ${bk.t}`; b.setAttribute('aria-label', `${n}${UNIT} ${bk.t}`);
        if (n === selBook) b.setAttribute('aria-current', 'true');
        b.addEventListener('click', () => { selBook = n; store.set(K('sel'), n); renderBooks(); });
        grid.appendChild(b);
      });
      renderDetail();
      $('progLabel').textContent = `읽을 범위 ${target}${UNIT} 중 ${read}${UNIT} 읽음`;
      bookT = target; bookR = read; updateOverall();
    }

    const CLHINT = n => `빈칸 ${n}개. 조사는 신경 쓰지 말고 낱말만 적으세요.`;
    function renderSum(panel, n) {
      const parts = [], txt = bookBy(n).cloze; const re = /\[\[([^\]]+)\]\]/g; let m, last = 0;
      while ((m = re.exec(txt))) { parts.push(txt.slice(last, m.index)); parts.push(m[1].split('|')); last = re.lastIndex; }
      parts.push(txt.slice(last));
      const blanks = parts.filter(x => Array.isArray(x));
      const st = clAns[n] || { vals: [] };
      panel.innerHTML = `<div class="sumtxt"></div><div class="row clrow" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px"><button class="btn pri" type="button">채점</button><button class="btn" type="button">정답 보기</button><button class="btn" type="button">다시 하기</button></div><p class="clfb"></p>`;
      const tx = panel.querySelector('.sumtxt'), fb = panel.querySelector('.clfb');
      let k = 0;
      tx.innerHTML = parts.map(x => {
        if (!Array.isArray(x)) return x; const j = k++; const w = Math.max(3, x[0].length * 1.15 + 1.2);
        return `<input type="text" id="cl${n}-${j}" autocomplete="off" aria-label="빈칸 ${j + 1}" style="width:${w}em">`;
      }).join('');
      const inputs = [...tx.querySelectorAll('input')];
      const saveVals = () => { st.vals = inputs.map(i => i.value); clAns[n] = st; store.set(K('cl'), clAns); };
      inputs.forEach((inp, j) => {
        inp.value = (st.vals && st.vals[j]) || '';
        inp.addEventListener('input', () => { inp.classList.remove('ok', 'no', 'rev'); saveVals(); });
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); (inputs[j + 1] || inp).focus(); } });
      });
      const isOk = (j, val) => { const v = norm(val); return !!v && blanks[j].map(norm).some(a => v === a || v.includes(a)); };
      const grade = () => { let sc = 0; inputs.forEach((inp, j) => { if (inp.classList.contains('rev')) return; const ok = isOk(j, inp.value); inp.classList.toggle('ok', ok); inp.classList.toggle('no', !ok); if (ok) sc++; }); return sc; };
      const record = sc => { st.checked = 1; st.score = sc; clAns[n] = st; store.set(K('cl'), clAns); updateOverall(); };
      const [bChk, bRev, bClr] = panel.querySelectorAll('.clrow button');
      bChk.addEventListener('click', () => {
        const sc = grade(); record(sc);
        fb.textContent = `${blanks.length}칸 중 ${sc}칸 맞음.` + (sc < blanks.length ? ' 붉은 칸을 고쳐 다시 채점하거나 정답 보기를 누르세요.' : ' 모두 맞았습니다.');
      });
      bRev.addEventListener('click', () => {
        const sc = grade(); record(sc);
        inputs.forEach((inp, j) => { if (!inp.classList.contains('ok')) { inp.value = blanks[j][0]; inp.classList.remove('no'); inp.classList.add('rev'); } });
        saveVals(); fb.textContent = `${blanks.length}칸 중 ${sc}칸 맞음. 청동색 칸이 정답입니다.`;
      });
      bClr.addEventListener('click', () => {
        inputs.forEach(i => { i.value = ''; i.classList.remove('ok', 'no', 'rev'); }); st.vals = []; st.checked = 0; clAns[n] = st; store.set(K('cl'), clAns); updateOverall();
        fb.textContent = CLHINT(blanks.length); inputs[0].focus();
      });
      if (st.checked) { grade(); fb.textContent = `지난 채점: ${blanks.length}칸 중 ${st.score}칸 맞음.`; }
      else fb.textContent = CLHINT(blanks.length);
    }

    function renderDetail() {
      const box = $('bookDetail');
      const bk = bookBy(selBook), n = bk.n, i0 = B.indexOf(bk);
      const prevB = B[i0 - 1], nextB = B[i0 + 1];
      const m = modeOf(bk);
      const [cls, lab] = planOf().labels[m] || ['p-slow', ''];
      let how = '';
      if (bk.note) how += `<div><h4>${m === 'skip' ? '여유가 있다면' : '어디를 어떻게'}</h4><p>${bk.note}</p></div>`;
      if (bk.bridge && (m === 'skip' || m === 'opt' || m === 'sup')) how += `<div class="bridge"><h4>${m === 'sup' ? '나머지 부분 요약' : '건너뛸 때 알아둘 것'}</h4><p>${bk.bridge}</p></div>`;
      if (bk.lineNote) how += `<p style="font-size:.85rem;color:var(--muted)">${G.lineNote || '행 번호는 그리스어 원전 기준이라 번역본과 조금 어긋날 수 있습니다.'}</p>`;
      const qs = bk.qs || [];
      const got = qs.filter((q, k) => bqAns[n + '-' + k]).length;
      const lv = views.find(v => v.type === 'lenses');
      box.innerHTML = `<div class="bd-head"><span class="no">${n}</span><div><span class="ph">${phaseOf(n)}</span><b>${bk.t}</b><small>${bk.g || ''}</small></div>${lab ? `<span class="pill ${cls}">${lab}</span>` : '<span></span>'}</div>
   ${lv ? lensFor(n).map(i => `<details class="lensbar"><summary><span class="lb-k">이 ${UNIT}의 질문 ${i + 1}</span><span class="lb-q">${L[i].q}</span><span class="lb-more">생각할 거리</span></summary><div class="lb-a">${L[i].a}<a href="#${lv.id}">${lv.name} 모두 보기 ›</a></div></details>`).join('') : ''}
   <div class="bd-body inner" style="padding:0">
    <div class="tabs" role="tablist"><button type="button" role="tab" data-tab="pts">읽기 전</button>${bk.cloze ? '<button type="button" role="tab" data-tab="sum">줄거리</button>' : ''}${qs.length ? `<button type="button" role="tab" data-tab="qs">읽은 후 <span class="qcount">${got}/${qs.length}</span></button>` : ''}${how ? '<button type="button" role="tab" data-tab="how">읽는 범위</button>' : ''}</div>
    <div class="panel" data-p="pts"><div class="deck">${bk.rep ? `<div class="pt reppt"><span class="pn">반복되는 장면 · ${bk.rep.k}</span>${bk.rep.t} <a href="#${G.repView || 'howto'}">반복을 읽는 법 ›</a></div>` : ''}${(bk.pts || []).map((p, i) => `<div class="pt"><span class="pn">눈여겨볼 것 ${i + 1}</span>${p}</div>`).join('')}</div></div>
    ${bk.cloze ? '<div class="panel" data-p="sum" id="sumPanel"></div>' : ''}
    ${qs.length ? `<div class="panel" data-p="qs"><div class="deck bqs" data-n="${n}"></div></div>` : ''}
    ${how ? `<div class="panel" data-p="how">${how}</div>` : ''}
   </div>
   <div class="bd-foot"><button class="btn" type="button" data-go="-1" ${prevB ? '' : 'disabled'}>‹ ${prevB ? prevB.n + UNIT : ''}</button><label class="check"><input type="checkbox" id="b${n}" ${done[n] ? 'checked' : ''}> 읽었음</label><button class="btn" type="button" data-go="1" ${nextB ? '' : 'disabled'}>${nextB ? nextB.n + UNIT : ''} ›</button></div>`;
      if (bk.cloze) renderSum($('sumPanel'), n);
      const ptsDeck = box.querySelector('[data-p="pts"] .deck');
      makeDeck(ptsDeck, n + 'p', null);
      if (qs.length) { const bqs = box.querySelector('.bqs'); renderBQ(bqs, n); makeDeck(bqs, n + 'q', k => !!bqAns[n + '-' + k]); }
      const tabs = box.querySelectorAll('.tabs button'), panels = box.querySelectorAll('.panel');
      const setTab = tb => { tabState[n] = tb; tabs.forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tb)); panels.forEach(p => p.hidden = p.dataset.p !== tb); };
      tabs.forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
      setTab(tabState[n] && box.querySelector(`[data-tab="${tabState[n]}"]`) ? tabState[n] : 'pts');
      box.querySelector('input[type=checkbox]').addEventListener('change', e => {
        if (e.target.checked) done[n] = 1; else delete done[n]; store.set(K('done'), done); renderBooks();
      });
      box.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
        const t = B[i0 + (+b.dataset.go)]; if (!t) return;
        selBook = t.n; store.set(K('sel'), selBook); renderBooks();
        $('bookGrid').scrollIntoView({ block: 'nearest' });
      }));
    }

    if (has('books')) {
      document.querySelectorAll('.plan2 button').forEach(b => {
        b.setAttribute('aria-pressed', b.dataset.plan === plan);
        b.addEventListener('click', () => {
          plan = b.dataset.plan; store.set(K('plan'), plan);
          document.querySelectorAll('.plan2 button').forEach(x => x.setAttribute('aria-pressed', x === b)); renderBooks();
        });
      });
      $('resetProg').addEventListener('click', () => {
        done = {}; bqAns = {}; clAns = {};
        store.set(K('done'), done); store.set(K('bq'), bqAns); store.set(K('cl'), clAns); renderBooks();
      });
      renderBooks();
    }

    /* ---------- lenses ---------- */
    if (has('lenses')) {
      const ll = $('lensList');
      const bv = views.find(v => v.type === 'books');
      L.forEach((l, i) => {
        const d = document.createElement('details');
        d.innerHTML = `<summary><span class="n">${i + 1}</span><span class="qq">${l.q}<span class="where">${l.w}</span><span class="golinks">${bv ? (l.books || []).map(b => `<button class="btn" type="button" data-book="${b}">${b}${UNIT} 열기 ›</button>`).join('') : ''}</span></span></summary><div class="ans">${l.a}</div>`;
        d.querySelectorAll('[data-book]').forEach(b => b.addEventListener('click', e => {
          e.preventDefault(); e.stopPropagation();
          selBook = +b.dataset.book; store.set(K('sel'), selBook); tabState[selBook] = 'pts'; deckIdx[selBook + 'p'] = 0;
          renderBooks(); goView(bv.id);
        }));
        if (lensSeen[i]) d.classList.add('seen');
        d.addEventListener('toggle', () => { if (d.open && !lensSeen[i]) { lensSeen[i] = 1; store.set(K('lens'), lensSeen); d.classList.add('seen'); updateOverall(); } });
        ll.appendChild(d);
      });
    }

    /* ---------- quiz ---------- */
    if (has('quiz')) {
      const ql = $('quizList');
      const updScore = () => {
        if (ql._refresh) ql._refresh();
        const n = Object.keys(qAns).length, c = Object.entries(qAns).filter(([i, j]) => Q[i] && Q[i].a === j).length;
        $('scoreLabel').textContent = `${n}문제 중 ${c}개 맞힘`; updateOverall();
      };
      const renderQuiz = () => {
        ql.innerHTML = '';
        Q.forEach((qq, i) => {
          const box = document.createElement('div'); box.className = 'qz';
          box.innerHTML = `<div class="qn">${i + 1} · ${qq.w}</div><div class="qt">${qq.q}</div><div class="opts"></div><div class="expl" hidden></div>`;
          const oc = box.querySelector('.opts'), exEl = box.querySelector('.expl');
          const show = j => {
            oc.querySelectorAll('button').forEach((x, k) => { x.disabled = true; if (k === qq.a) x.classList.add('right'); else if (k === j) x.classList.add('wrong'); });
            exEl.innerHTML = `<b>${j === qq.a ? '맞았습니다.' : '정답은 \'' + qq.o[qq.a] + '\'입니다.'}</b> ${qq.e}`; exEl.hidden = false;
          };
          qq.o.forEach((o, j) => {
            const b = document.createElement('button'); b.type = 'button'; b.textContent = o; b.id = `q${i}o${j}`;
            b.addEventListener('click', () => { if (qAns[i] !== undefined) return; qAns[i] = j; store.set(K('quiz'), qAns); show(j); updScore(); });
            oc.appendChild(b);
          });
          if (qAns[i] !== undefined) show(qAns[i]);
          ql.appendChild(box);
        });
        makeDeck(ql, 'quiz', i => qAns[i] !== undefined); ql._refresh && ql._refresh();
        updScore();
      };
      $('resetQuiz').addEventListener('click', () => { qAns = {}; store.set(K('quiz'), qAns); renderQuiz(); });
      renderQuiz();
    }

    if ($('factDeck')) makeDeck($('factDeck'), 'facts', null);
    ovReady = true; updateOverall();

    /* ---------- export / import of this viewer's record (format LECTIO1. + base64 JSON, unchanged) ---------- */
    (function () {
      const KEYS = ['plan', 'done', 'lens', 'quiz', 'bq', 'bqd', 'cl', 'sel'].map(K);
      const msg = (t, err) => { const m = $('mvMsg'); m.textContent = t; m.classList.toggle('err', !!err); };
      const enc = o => 'LECTIO1.' + btoa(unescape(encodeURIComponent(JSON.stringify(o))));
      const dec = t => { t = t.trim(); if (!t.startsWith('LECTIO1.')) throw 0; const o = JSON.parse(decodeURIComponent(escape(atob(t.slice(8))))); if (!o || o.guide !== G.id || typeof o.data !== 'object') throw 0; return o; };
      $('mvCopy').addEventListener('click', () => {
        const data = {}; KEYS.forEach(k => { data[k] = store.get(k, null); });
        const code = enc({ v: 1, guide: G.id, at: new Date().toISOString(), data });
        const out = $('mvOut'); out.value = code;
        const fallback = () => { out.hidden = false; out.focus(); out.select(); msg('코드를 길게 눌러 복사하세요.'); };
        try { navigator.clipboard.writeText(code).then(() => { out.hidden = true; msg('복사했습니다. 메모나 카톡 나와의 채팅에 붙여 두세요.'); }, fallback); } catch (e) { fallback(); }
      });
      let pending = null;
      const apply = o => { KEYS.forEach(k => { if (o.data[k] !== undefined && o.data[k] !== null) store.set(k, o.data[k]); }); location.reload(); };
      $('mvLoad').addEventListener('click', () => {
        let o; try { o = dec($('mvIn').value); } catch (e) { msg('코드를 읽을 수 없습니다. LECTIO1. 부터 끝까지 빠짐없이 붙여넣었는지 확인하세요.', true); return; }
        const any = KEYS.some(k => { const v = store.get(k, null); return v && typeof v === 'object' && Object.keys(v).length; });
        if (any) { pending = o; $('mvSure').hidden = false; msg('이 기기에도 기록이 있습니다. 덮어쓰려면 아래 버튼을 누르세요.', true); }
        else apply(o);
      });
      $('mvSure').addEventListener('click', () => { if (pending) apply(pending); });
    })();

    /* ---------- one view at a time, routed by the menu ---------- */
    const secs = [...root.querySelectorAll('section[id]')], ids = secs.map(v => v.id);
    const names = {}; views.forEach(v => names[v.id] = v.name);
    secs.forEach((v, i) => {
      const pg = document.createElement('div'); pg.className = 'pager';
      pg.innerHTML = (i > 0 ? `<a href="#${ids[i - 1]}">‹ ${names[ids[i - 1]]}</a>` : '<span></span>') + (i < ids.length - 1 ? `<a href="#${ids[i + 1]}">${names[ids[i + 1]]} ›</a>` : '');
      v.appendChild(pg);
    });
    function showView(want) {
      let h = want || location.hash.slice(1); if (!ids.includes(h)) h = ids[0];
      secs.forEach(v => v.hidden = v.id !== h);
      $('hero').hidden = h !== ids[0];
      document.querySelectorAll('nav.chips a').forEach(a => {
        if (a.getAttribute('href') === '#' + h) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
      window.scrollTo(0, 0);
    }
    function goView(id) { showView(id); try { history.replaceState(null, '', '#' + id); } catch (e) {} }
    window.goView = goView;
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]'); if (!a) return;
      const id = a.getAttribute('href').slice(1); if (!ids.includes(id)) return;
      e.preventDefault(); goView(id);
    }, true);
    window.addEventListener('hashchange', () => showView());
    showView();
  }
})();
