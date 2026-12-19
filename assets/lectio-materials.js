/* 고전독회 Lectio — 작품 자료 페이지
   작품 JSON(window.LECTIO_DATA_URL)의 materials를 탭 세 개(번역본, 회원 발제, 참고 자료)로 그린다.
   materials: { translations:{href,title,text}, presentations:[{title,by,date,href}], links:[{title,desc,href}] } */
(function () {
  const box = document.getElementById('mat');
  fetch(window.LECTIO_DATA_URL || 'guide.json', { cache: 'no-cache' }).then(r => r.json()).then(G => {
    const M = G.materials || {};
    document.title = G.title.replace(/[〈〉]/g, '') + ' 자료';
    document.getElementById('matTitle').textContent = G.title + ' 자료';
    const tr = M.translations, P = M.presentations || [], L = M.links || [];
    const item = (href, b, small, go) => `<a class="item" href="${href}"${/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : ''}><b>${b}</b><small>${small}</small><span class="go">${go}</span></a>`;
    box.innerHTML = `<div class="tabs" role="tablist"><button type="button" role="tab" data-t="tr">번역본</button><button type="button" role="tab" data-t="pr">회원 발제 ${P.length ? P.length : ''}</button><button type="button" role="tab" data-t="ln">참고 자료</button></div>
<div data-p="tr" class="list">${tr ? item(tr.href, tr.title, tr.text, '열기 ›') : '<p class="empty">아직 정리한 번역본 비교가 없습니다.</p>'}</div>
<div data-p="pr" class="list">${P.length ? P.map(p => item(p.href, p.title, [p.by, p.date].filter(Boolean).join(' · '), '열기 ›')).join('') : '<p class="empty">아직 올라온 발제가 없습니다.</p>'}</div>
<div data-p="ln" class="list">${L.length ? L.map(l => item(l.href, l.title, l.desc || '', '열기 ›')).join('') : '<p class="empty">아직 모은 참고 자료가 없습니다.</p>'}</div>`;
    const tabs = box.querySelectorAll('.tabs button'), panels = box.querySelectorAll('[data-p]');
    const set = t => { tabs.forEach(b => b.setAttribute('aria-selected', b.dataset.t === t)); panels.forEach(p => p.hidden = p.dataset.p !== t); };
    tabs.forEach(b => b.addEventListener('click', () => set(b.dataset.t))); set('tr');
  }).catch(() => { box.innerHTML = '<p class="muted">자료를 불러오지 못했습니다. 새로 고침 해 주세요.</p>'; });
})();
