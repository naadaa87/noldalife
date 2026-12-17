// 놀다 Worker — 방 게임(WebSocket), 우리끼리 퀴즈·주인공 퀴즈 API, 공간 페이지, 파트너·의견·통계, 관리자, 사이트맵
import { RoomDO } from './room-do.js';
import { upsertSpot, getSpot, saveCustomQuiz, loadCustomQuiz, saveStarSet, loadStarSet, purgeExpired } from './db.js';
import { cleanText } from './lib/filter.js';
import { LINEUP } from './games/index.js';
import { addEvent, addFeedback, addPartner, getPlace, sitePurge, adminSummary, adminList, adminSavePlace, adminDelete, adminPartnerStatus } from './site-db.js';
import { placeHtml } from './place-page.js';
import { PAGES, BUILT } from './generated/pages.js';
import { SITE } from '../site.config.mjs';
import { handleMembers, adminActor, handleAdmin } from './members/api.js';
import { memberPurge, memberSchema } from './members/db.js';
import { currentUser } from './members/auth.js';
import { onRoom } from './members/points.js';
import { addReservation, myReservations, checkReservation, recordHit, kpi, adminBook, indexNow, noldaPurge, noldaSchema } from './nolda.js';
import { ALL_ALTS, LANGS } from '../content/i18n-core.mjs';
import { GAME_META } from './generated/meta.js';

function sameKey(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}
const html = (body, status = 200) => new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
const text = (body, type) => new Response(body, { headers: { 'content-type': `${type}; charset=utf-8`, 'cache-control': 'public, max-age=3600' } });

export { RoomDO };

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const roomStub = (env, code) => env.ROOMS.get(env.ROOMS.idFromName(`room:${code}`));
const validCode = (c) => /^[1-9]\d{3}$/.test(c);
const validSpot = (s) => /^[A-Za-z0-9-]{3,24}$/.test(s);

// html_handling 이 auto-trailing-slash 라서 확장자 없이 요청해야 리다이렉트 없이 바로 받는다.
async function page(env, request, name) {
  const url = new URL(request.url);
  url.pathname = `/${name}`;
  url.search = '';
  const res = await env.ASSETS.fetch(new Request(url.toString(), { method: 'GET' }));
  const out = new Response(res.body, res);
  out.headers.set('cache-control', 'no-cache');
  return out;
}

async function createRoom(env, { spot = '', label = '', solo = false }) {
  for (let i = 0; i < 25; i++) {
    const code = String(1000 + Math.floor(Math.random() * 9000));
    const res = await roomStub(env, code).fetch('https://room/claim', {
      method: 'POST',
      body: JSON.stringify({ code, spot, label, solo }),
    });
    if (res.ok) return code;
  }
  return null;
}

export default {
  // 매일 한 번 보관 기간이 지난 기록을 지움 (wrangler.toml 의 crons)
  async scheduled(event, env, ctx) {
    if (!env.DB) return;
    ctx.waitUntil(Promise.allSettled([purgeExpired(env), sitePurge(env), memberPurge(env), noldaPurge(env)]));
  },

  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    try {
      // WebSocket: /ws/1234?role=tv|player
      let m = path.match(/^\/ws\/(\d{4})$/);
      if (m) {
        if (!validCode(m[1])) return new Response('bad code', { status: 400 });
        if (request.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
        return roomStub(env, m[1]).fetch(request);
      }

      // 회원·포인트·커뮤니티·소셜 로그인
      const mem = await handleMembers(request, env, ctx, url);
      if (mem) return mem;

      // 방 만들기
      if (path === '/api/rooms' && request.method === 'POST') {
        const body = await request.json().catch(() => ({}));
        const spot = validSpot(body.spot || '') ? body.spot.toUpperCase() : '';
        const label = cleanText(body.label, 30);
        const code = await createRoom(env, { spot, label, solo: !!body.solo });
        if (!code) return json({ error: '방을 만들지 못했어요. 잠시 뒤에 다시 시도해 주세요.' }, 503);
        if (spot) ctx.waitUntil(upsertSpot(env, spot, code, label).catch(() => {}));
        // 로그인한 회원이 방을 열면 '방장' 뱃지
        if (env.DB && (request.headers.get('cookie') || '').includes('pan_sid=')) {
          ctx.waitUntil(
            (async () => {
              await memberSchema(env);
              const u = await currentUser(env, request);
              if (u) await onRoom(env, u);
            })().catch(() => {}),
          );
        }
        return json({ code });
      }

      // 게임 라인업(홈페이지용)
      if (path === '/api/lineup') {
        return json({ lineup: LINEUP.map(({ opts, ...rest }) => rest) });
      }

      // 방 정보
      m = path.match(/^\/api\/rooms\/(\d{4})$/);
      if (m && request.method === 'GET') {
        if (!validCode(m[1])) return json({ ok: false }, 404);
        const res = await roomStub(env, m[1]).fetch('https://room/info');
        const info = await res.json();
        return json(info, info.ok ? 200 : 404);
      }

      // 우리끼리 퀴즈 저장·수정
      if (path === '/api/quiz' && request.method === 'POST') {
        const body = await request.json().catch(() => null);
        if (!body) return json({ error: '내용을 읽지 못했어요.' }, 400);
        const r = await saveCustomQuiz(env, body);
        return json(r, r.err ? 400 : 200);
      }

      // 우리끼리 퀴즈 불러오기(수정 키가 맞으면 전체, 아니면 제목·문항 수만)
      m = path.match(/^\/api\/quiz\/([A-Za-z0-9]{4,12})$/);
      if (m && request.method === 'GET') {
        const key = url.searchParams.get('key') || '';
        const q = await loadCustomQuiz(env, m[1], key);
        if (!q) return json({ error: '퀴즈를 찾지 못했어요. 코드가 맞는지, 기간(30일)이 지나지 않았는지 확인해 주세요.' }, 404);
        if (q.editable) return json(q);
        return json({ code: q.code, title: q.title, count: q.items.length, expires: q.expires });
      }

      // 주인공 퀴즈 사전 준비 저장·수정
      if (path === '/api/star' && request.method === 'POST') {
        const body = await request.json().catch(() => null);
        if (!body) return json({ error: '내용을 읽지 못했어요.' }, 400);
        const r = await saveStarSet(env, body);
        return json(r, r.err ? 400 : 200);
      }

      // 주인공 퀴즈 준비 불러오기(수정 키가 맞으면 전체, 아니면 제목·질문 수만 — 주인공이 미리 볼 수 없게)
      m = path.match(/^\/api\/star\/([A-Za-z0-9]{4,12})$/);
      if (m && request.method === 'GET') {
        const key = url.searchParams.get('key') || '';
        const q = await loadStarSet(env, m[1], key);
        if (!q) return json({ error: '준비한 질문을 찾지 못했어요. 코드가 맞는지, 기간(30일)이 지나지 않았는지 확인해 주세요.' }, 404);
        if (q.editable) return json(q);
        return json({ code: q.code, title: q.title, count: q.items.length, expires: q.expires });
      }

      // 폰 입장 페이지 /p/1234
      m = path.match(/^\/p\/(\d{4})\/?$/);
      if (m) return page(env, request, 'play');

      // 객실 고정 QR /s/S-0042-A → 지금 켜진 방으로 연결
      m = path.match(/^\/s\/([A-Za-z0-9-]{3,24})$/);
      if (m) {
        const spot = m[1].toUpperCase();
        const row = await getSpot(env, spot).catch(() => null);
        if (row && row.code) {
          const info = await (await roomStub(env, row.code).fetch('https://room/info')).json();
          if (info.ok && info.tvOn) return Response.redirect(`${url.origin}/p/${row.code}`, 302);
        }
        return Response.redirect(`${url.origin}/room?spot=${encodeURIComponent(spot)}&notv=1`, 302);
      }


      // ── 놀다: 방문 기록·예약 ──
      if (path === '/api/hit' && request.method === 'POST') {
        const body = await request.json().catch(() => null);
        ctx.waitUntil(recordHit(env, request, body).catch((e) => console.log('hit', String(e))));
        return new Response(null, { status: 204 });
      }
      if (path === '/api/book' && request.method === 'POST') {
        if (!env.DB) return json({ error: '저장소가 연결되지 않았어요.' }, 503);
        const r = await addReservation(env, request, await request.json().catch(() => null), ctx);
        return json(r.err ? { error: r.err } : r, r.err ? 400 : 200);
      }
      if (path === '/api/book/mine') return json(env.DB ? await myReservations(env, request) : { rows: [] });
      if (path === '/api/book/check') {
        const r = await checkReservation(env, request, url.searchParams.get('code'), url.searchParams.get('tail'));
        return json(r.err ? { error: r.err } : r, r.err ? 404 : 200);
      }

      // ── 놀다 사이트 ──
      if (path === '/api/event' && request.method === 'POST') {
        const body = await request.json().catch(() => ({}));
        ctx.waitUntil(addEvent(env, String(body.k || '')).catch(() => {}));
        return new Response(null, { status: 204 });
      }
      if (path === '/api/feedback' && request.method === 'POST') {
        const r = await addFeedback(env, await request.json().catch(() => null));
        return json(r.err ? { error: r.err } : r, r.err ? 400 : 200);
      }
      if (path === '/api/partner' && request.method === 'POST') {
        const r = await addPartner(env, (await request.json().catch(() => null)) || {});
        return json(r.err ? { error: r.err } : r, r.err ? 400 : 200);
      }
      m = path.match(/^\/place\/([a-z0-9-]{3,40})\/?$/);
      if (m) {
        const p = await getPlace(env, m[1]).catch(() => null);
        if (!p) return Response.redirect(`${url.origin}/`, 302);
        return html(placeHtml(p));
      }
      if (path === '/sitemap.xml') {
        const base = (SITE.url || url.origin).replace(/\/$/, '');
        const alts = {};
        for (const set of ALL_ALTS()) for (const p of Object.values(set)) alts[p] = set;
        const urlTag = (p) => {
          const a = alts[p];
          const gm = p.match(/^(?:\/(?:en|zh|ja))?\/games\/([\w-]+)$/);
          const img = gm && GAME_META[gm[1]] ? `<image:image><image:loc>${base}/img/nolda/g/${gm[1]}.webp</image:loc></image:image>` : '';
          const hl = a ? Object.entries(a).map(([l, h]) => `<xhtml:link rel="alternate" hreflang="${LANGS[l].html}" href="${base}${h}"/>`).join('') + `<xhtml:link rel="alternate" hreflang="x-default" href="${base}${a.ko}"/>` : '';
          return `<url><loc>${base}${p}</loc><lastmod>${BUILT}</lastmod>${p === '/' ? '<priority>1.0</priority>' : ''}${hl}${img}</url>`;
        };
        const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${PAGES.map(urlTag).join('\n')}\n</urlset>`;
        return text(body, 'application/xml');
      }
      if (path === '/robots.txt') {
        const base = (SITE.url || url.origin).replace(/\/$/, '');
        const dis = ['/api/', '/admin', '/auth/', '/p/', '/go/', '/me$', '/me/', '/login', '/join', '/reset', '/community/write', '/search?'].map((d) => `Disallow: ${d}`).join('\n');
        const ai = ['Googlebot', 'Yeti', 'Daumoa', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'Applebot'];
        return text(`# 놀다 NOLDA — 검색엔진과 AI 검색 모두 환영합니다. 게임 규칙 요약은 /llms.txt, 전체는 /llms-full.txt\n${ai.map((a) => `User-agent: ${a}`).join('\n')}\nAllow: /\n${dis}\n\nUser-agent: *\nAllow: /\n${dis}\n\nSitemap: ${base}/sitemap.xml\n`, 'text/plain');
      }
      if (path.startsWith('/api/admin/')) {
        if (!env.DB) return json({ error: 'D1 저장소가 연결되지 않았어요.' }, 503);
        // 로그인한 운영진의 쿠키를 다른 사이트가 몰래 쓰지 못하게
        if (request.method !== 'GET' && !request.headers.get('x-admin-key')) {
          const o = request.headers.get('origin');
          let same = true;
          try {
            same = !o || new URL(o).host === url.host;
          } catch {
            same = false;
          }
          if (!same) return json({ error: '잘못된 요청이에요.' }, 403);
        }
        const actor = await adminActor(env, request, sameKey);
        if (!actor) {
          if (!env.ADMIN_KEY && !request.headers.get('cookie')) return json({ error: '관리자 비밀번호(ADMIN_KEY)가 아직 설정되지 않았어요. Cloudflare 설정에서 먼저 넣어 주세요.' }, 503);
          return json({ error: request.headers.get('x-admin-key') ? '비밀번호가 맞지 않아요.' : '관리자 권한이 필요해요.' }, 401);
        }
        const sub = path.slice('/api/admin/'.length);
        const handled = await handleAdmin(request, env, url, actor, sub);
        if (handled) return handled;
        if (actor.role !== 'admin') return json({ error: '관리자만 볼 수 있어요.' }, 403);
        if (sub === 'kpi') return json(await kpi(env, url));
        if (sub === 'book' || sub.startsWith('book/')) {
          const r = await adminBook(request, env, url, actor, sub);
          if (r) return json(r.err ? { error: r.err } : r, r.err ? 400 : 200);
        }
        if (sub === 'seo') return json({ url: SITE.url || url.origin, fixed: !!SITE.url, verify: SITE.verify, pages: PAGES.length, built: BUILT, key: SITE.indexNowKey });
        if (sub === 'indexnow' && request.method === 'POST') {
          const r = await indexNow(env, url);
          return json(r.err ? { error: r.err } : r, r.err ? 400 : 200);
        }
        if (sub === 'summary') return json(await adminSummary(env));
        if (['places', 'partners', 'feedback'].includes(sub) && request.method === 'GET') return json({ rows: await adminList(env, sub) });
        if (sub === 'places' && request.method === 'POST') {
          const r = await adminSavePlace(env, (await request.json().catch(() => null)) || {});
          return json(r.err ? { error: r.err } : r, r.err ? 400 : 200);
        }
        const dm = sub.match(/^(places|partners|feedback)\/([A-Za-z0-9-]{1,40})$/);
        if (dm && request.method === 'DELETE') return json(await adminDelete(env, dm[1], dm[2]));
        if (dm && dm[1] === 'partners' && request.method === 'POST') {
          const b = (await request.json().catch(() => null)) || {};
          const r = await adminPartnerStatus(env, dm[2], b.status);
          return json(r.err ? { error: r.err } : r, r.err ? 400 : 200);
        }
        return json({ error: 'not found' }, 404);
      }
      if (path === '/make/') return page(env, request, 'make');
      if (path === '/star/') return page(env, request, 'star');
      if (path === '/tv/') return page(env, request, 'tv');
      if (path === '/admin/') return page(env, request, 'admin');
      if (/^\/community\/\d+\/?$/.test(path)) return page(env, request, 'community/post');

      if (path.startsWith('/api/')) return json({ error: 'not found' }, 404);
      const res = await env.ASSETS.fetch(request);
      if (res.status === 404 && request.method === 'GET') {
        const nf = await env.ASSETS.fetch(new Request(`${url.origin}/404`, { method: 'GET' }));
        return new Response(nf.body, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
      }
      return res;
    } catch (err) {
      console.log('error', path, String(err && err.stack ? err.stack : err));
      return json({ error: '잠시 문제가 생겼어요. 다시 시도해 주세요.' }, 500);
    }
  },
};
