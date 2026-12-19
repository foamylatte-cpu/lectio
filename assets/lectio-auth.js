/* 고전독회 Lectio — 카카오 로그인과 기록 동기화
   window.LECTIO_GUIDE: 가이드 이름(예: 'iliad'), window.LECTIO_PREFIX: 그 가이드의 localStorage 키 앞머리(예: 'il-')
   window.LECTIO_KEYS: 저장할 키 목록(생략하면 앞머리 + 가이드 엔진의 표준 키) */
(function () {
  const SUPABASE_URL = 'https://schnpycasryainszfsme.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_NFujdEUW_W54hTGs0PV9aA_r1FuMD95';
  const GUIDE = window.LECTIO_GUIDE;
  const PFX = window.LECTIO_PREFIX || 'il-';
  const KEYS = window.LECTIO_KEYS || (GUIDE ? ['plan', 'done', 'lens', 'quiz', 'bq', 'bqd', 'cl', 'sel'].map(k => PFX + k) : []);
  const UPD = PFX + 'updated', SEL = PFX + 'sel';
  if (!window.supabase) return;
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  window.lectioSB = sb;

  const ls = {
    get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------- bar ---------- */
  const css = `
  .lx-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:8px 0 10px;border-bottom:1px solid var(--line,#ccc);font-size:.88rem;color:var(--muted,#666)}
  .lx-bar a.lx-home{color:var(--fg,#222);text-decoration:none;font-weight:600}
  .lx-right{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
  .lx-btn{font:inherit;font-size:.86rem;padding:5px 12px;border-radius:999px;border:1px solid var(--line,#ccc);background:var(--surface,#fff);color:var(--fg,#222);cursor:pointer}
  .lx-kakao{background:#FEE500;border-color:#FEE500;color:#191919;font-weight:600}
  .lx-name{display:flex;gap:6px;align-items:center;flex-wrap:wrap;width:100%;padding-top:6px}
  .lx-name input{font:inherit;font-size:.9rem;padding:5px 8px;border:1px solid var(--line,#ccc);border-radius:6px;background:var(--bg,#fff);color:var(--fg,#222);min-width:0;flex:1 1 10rem}
  .lx-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--ok,#2E6B45);margin-right:5px;vertical-align:1px}
  .lx-dot.busy{background:var(--bronze,#8E5F17)}.lx-dot.err{background:var(--wine,#7A2636)}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const bar = document.createElement('div'); bar.className = 'lx-bar';
  const wrap = document.querySelector('.wrap') || document.body;
  wrap.insertBefore(bar, wrap.firstChild);
  const BASE = window.LECTIO_BASE || './';
  const PAGE = window.LECTIO_PAGE || (GUIDE ? 'guide' : 'home');
  const home = PAGE === 'home' ? '<span></span>' : `<a class="lx-home" href="${BASE}">‹ 고전독회 Lectio</a>`;

  let user = null, profile = null, syncState = 'ok';
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function render() {
    if (!user) {
      bar.innerHTML = `${home}<div class="lx-right"><span>로그인하면 기록이 계정에 저장됩니다 · 카카오 공식 로그인 화면으로 이동하며, 비밀번호는 이 사이트에 전달되지 않습니다</span><button class="lx-btn lx-kakao" type="button" id="lxLogin">카카오로 로그인</button></div>`;
      bar.querySelector('#lxLogin').onclick = login;
      return;
    }
    const nm = profile && profile.display_name ? esc(profile.display_name) : '이름 미입력';
    const dot = GUIDE ? `<span title="저장 상태"><i class="lx-dot ${syncState === 'busy' ? 'busy' : syncState === 'err' ? 'err' : ''}"></i>${syncState === 'busy' ? '저장 중' : syncState === 'err' ? '저장 실패, 잠시 뒤 다시 시도합니다' : '저장됨'}</span>` : '';
    const admin = profile && profile.is_admin && PAGE !== 'admin' ? `<a class="lx-btn" href="${BASE}admin/" style="text-decoration:none">진도표</a>` : '';
    bar.innerHTML = `${home}<div class="lx-right">${dot}<b style="color:var(--fg,#222)">${nm}</b>${admin}<button class="lx-btn" type="button" id="lxOut">로그아웃</button></div>`;
    bar.querySelector('#lxOut').onclick = async () => { await sb.auth.signOut(); };
    if (!profile || !profile.display_name) {
      const meta = user.user_metadata || {};
      const guess = meta.name || meta.full_name || meta.preferred_username || meta.nickname || '';
      const f = document.createElement('div'); f.className = 'lx-name';
      f.innerHTML = `<span>독회에서 쓰는 이름을 적어 주세요</span><input id="lxNameIn" maxlength="40" value="${esc(guess)}"><button class="lx-btn" type="button">저장</button>`;
      bar.appendChild(f);
      f.querySelector('button').onclick = async () => {
        const v = f.querySelector('input').value.trim(); if (!v) return;
        const { error } = profile
          ? await sb.from('lectio_profiles').update({ display_name: v }).eq('user_id', user.id)
          : await sb.from('lectio_profiles').insert({ user_id: user.id, display_name: v });
        if (!error) { await loadProfile(); render(); }
      };
    }
  }

  async function login() {
    await sb.auth.signInWithOAuth({
      provider: 'kakao',
      options: { redirectTo: location.href.split('#')[0], scopes: 'profile_nickname profile_image' }
    });
  }

  async function loadProfile() {
    const { data } = await sb.from('lectio_profiles').select('display_name,is_admin').eq('user_id', user.id).maybeSingle();
    profile = data || null;
  }

  /* ---------- sync ---------- */
  function localSnapshot() { const d = {}; KEYS.forEach(k => { d[k] = ls.get(k); }); d[UPD] = ls.get(UPD) || 0; return d; }
  let timer = null, pulling = false;
  async function push() {
    if (!user || !GUIDE || pulling) return;
    syncState = 'busy'; render();
    const { error } = await sb.from('lectio_progress').upsert({ user_id: user.id, guide: GUIDE, data: localSnapshot() });
    syncState = error ? 'err' : 'ok'; render();
    if (error) { clearTimeout(timer); timer = setTimeout(push, 15000); }
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(push, 1500); }
  window.addEventListener('lectio:change', e => { if (e.detail !== SEL) schedule(); });

  async function reconcile() {
    if (!GUIDE) return;
    pulling = true;
    const { data, error } = await sb.from('lectio_progress').select('data').eq('user_id', user.id).eq('guide', GUIDE).maybeSingle();
    pulling = false;
    if (error) { syncState = 'err'; render(); return; }
    const localT = ls.get(UPD) || 0;
    const remoteT = (data && data.data && data.data[UPD]) || 0;
    if (data && remoteT > localT) {
      KEYS.forEach(k => { const v = data.data[k]; if (v === null || v === undefined) { try { localStorage.removeItem(k); } catch (e) {} } else ls.set(k, v); });
      ls.set(UPD, remoteT);
      try { sessionStorage.setItem('lx-pulled', '1'); } catch (e) {}
      location.reload();
      return;
    }
    if (!data || localT > remoteT) await push();
  }

  /* ---------- start ---------- */
  async function onUser(u) {
    const changed = (u && u.id) !== (user && user.id);
    user = u;
    if (!user) { profile = null; render(); return; }
    await loadProfile(); render();
    if (changed) await reconcile();
  }
  sb.auth.onAuthStateChange((_ev, session) => { setTimeout(() => onUser(session ? session.user : null), 0); });
  render();
})();
