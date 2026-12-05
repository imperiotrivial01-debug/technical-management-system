const crypto = require('crypto');

const TIPOS_SERVER = {
  inst_padrao: 5.0,
  troca_drop: 3.5,
  inst_1p: 3.2,
  sup_add: 1.5
};

const DEFAULT_GLOBAL_CFG = {
  valoresPadrao: {
    inst_padrao: 45.0,
    troca_drop: 30.0,
    inst_1p: 28.0,
    sup_add: 15.0
  },
  bonusHorarioEmValor: false,
  metas: {
    adminPontosMes: 1500,
    adminValorMes: 12000,
    taxaSucesso: 90,
    indPontosDia: 15,
    indPontosMes: 330,
    indValorDia: 135,
    indValorMes: 2970,
    dupPontosDia: 25,
    dupPontosMes: 550,
    dupValorDia: 225,
    dupValorMes: 4950
  },
  custosMensais: {},
  despesasEquipas: {}
};

function round2(n) {
  return Math.round(Number(n || 0) * 100) / 100;
}

function numOr(v, def) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? round2(n) : def;
}

function normalizeGlobalCfg(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const vp = r.valoresPadrao && typeof r.valoresPadrao === 'object' ? r.valoresPadrao : {};
  const m = r.metas && typeof r.metas === 'object' ? r.metas : {};
  return {
    valoresPadrao: {
      inst_padrao: numOr(vp.inst_padrao, DEFAULT_GLOBAL_CFG.valoresPadrao.inst_padrao),
      troca_drop: numOr(vp.troca_drop, DEFAULT_GLOBAL_CFG.valoresPadrao.troca_drop),
      inst_1p: numOr(vp.inst_1p, DEFAULT_GLOBAL_CFG.valoresPadrao.inst_1p),
      sup_add: numOr(vp.sup_add, DEFAULT_GLOBAL_CFG.valoresPadrao.sup_add)
    },
    bonusHorarioEmValor: Boolean(r.bonusHorarioEmValor),
    metas: {
      adminPontosMes: numOr(m.adminPontosMes, DEFAULT_GLOBAL_CFG.metas.adminPontosMes),
      adminValorMes: numOr(m.adminValorMes, DEFAULT_GLOBAL_CFG.metas.adminValorMes),
      taxaSucesso: Math.min(100, numOr(m.taxaSucesso, DEFAULT_GLOBAL_CFG.metas.taxaSucesso)),
      indPontosDia: numOr(m.indPontosDia, DEFAULT_GLOBAL_CFG.metas.indPontosDia),
      indPontosMes: numOr(m.indPontosMes, DEFAULT_GLOBAL_CFG.metas.indPontosMes),
      indValorDia: numOr(m.indValorDia, DEFAULT_GLOBAL_CFG.metas.indValorDia),
      indValorMes: numOr(m.indValorMes, DEFAULT_GLOBAL_CFG.metas.indValorMes),
      dupPontosDia: numOr(m.dupPontosDia, DEFAULT_GLOBAL_CFG.metas.dupPontosDia),
      dupPontosMes: numOr(m.dupPontosMes, DEFAULT_GLOBAL_CFG.metas.dupPontosMes),
      dupValorDia: numOr(m.dupValorDia, DEFAULT_GLOBAL_CFG.metas.dupValorDia),
      dupValorMes: numOr(m.dupValorMes, DEFAULT_GLOBAL_CFG.metas.dupValorMes)
    },
    custosMensais: r.custosMensais && typeof r.custosMensais === 'object' ? r.custosMensais : {},
    despesasEquipas: r.despesasEquipas && typeof r.despesasEquipas === 'object' ? r.despesasEquipas : {}
  };
}

function normalizeTeamCfg(raw, globalCfg) {
  const g = globalCfg || DEFAULT_GLOBAL_CFG;
  const r = raw && typeof raw === 'object' ? raw : {};
  const v = r.valores && typeof r.valores === 'object' ? r.valores : {};
  const ap = r.autoParams && typeof r.autoParams === 'object' ? r.autoParams : {};

  const aliases = Array.isArray(r.aliases)
    ? Array.from(new Set(r.aliases.map(x => String(x || '').trim()).filter(Boolean))).slice(0, 20)
    : [];

  const codigosRegras = {};
  if (r.codigosRegras && typeof r.codigosRegras === 'object') {
    Object.keys(r.codigosRegras).slice(0, 60).forEach(k => {
      const val = r.codigosRegras[k];
      if (Array.isArray(val) && val.length >= 2) {
        const mode = ['F', 'E', 'I'].includes(val[0]) ? val[0] : 'F';
        codigosRegras[k] = [mode, Number.isFinite(Number(val[1])) ? round2(val[1]) : 0];
      }
    });
  }

  const despesasPct = Array.isArray(r.despesasPct)
    ? r.despesasPct.slice(0, 15).map(x => ({
        desc: String((x && x.desc) || 'Encargo %').trim().slice(0, 50),
        pct: Math.min(100, numOr(x && x.pct, 0)),
        base: x && x.base === 'empreiteira' ? 'empreiteira' : 'equipa',
        impact: x && x.impact === 'equipa' ? 'equipa' : 'empresa'
      })).filter(x => x.pct > 0)
    : [];

  return {
    contrato: r.contrato === 'valor' ? 'valor' : r.contrato === 'fixo' ? 'fixo' : 'pontos',
    salarioFixo: numOr(r.salarioFixo, 0),
    encargosFixos: numOr(r.encargosFixos, 0),
    mostrarSalarioTec: r.mostrarSalarioTec !== undefined ? Boolean(r.mostrarSalarioTec) : true,
    tipoEquipa: r.tipoEquipa === 'individual' ? 'individual' : 'dupla',
    valores: {
      inst_padrao: numOr(v.inst_padrao, g.valoresPadrao.inst_padrao),
      troca_drop: numOr(v.troca_drop, g.valoresPadrao.troca_drop),
      inst_1p: numOr(v.inst_1p, g.valoresPadrao.inst_1p),
      sup_add: numOr(v.sup_add, g.valoresPadrao.sup_add)
    },
    acrescimoHorario: Boolean(r.acrescimoHorario),
    bonusValor: false,
    metaCustom: Boolean(r.metaCustom),
    metaDia: numOr(r.metaDia, 0),
    metaMes: numOr(r.metaMes, 0),
    aliases,
    autoParams: {
      incluirBonificacoes: ap.incluirBonificacoes !== undefined ? Boolean(ap.incluirBonificacoes) : true,
      incluirPenalizacoes: ap.incluirPenalizacoes !== undefined ? Boolean(ap.incluirPenalizacoes) : true,
      pctBonificacao: Math.min(200, numOr(ap.pctBonificacao, 100)),
      pctPenalizacao: Math.min(200, numOr(ap.pctPenalizacao, 100)),
      configurado: Boolean(ap.configurado)
    },
    codigosRegras,
    despesasPct
  };
}

function parseSaltAndCfg(rawSalt) {
  const str = String(rawSalt || '');
  const idx = str.indexOf('::');
  if (idx === -1) return { saltHex: str, cfg: null };
  const saltHex = str.slice(0, idx);
  let cfg = null;
  try { cfg = JSON.parse(str.slice(idx + 2)); } catch {}
  return { saltHex, cfg };
}

function packSaltAndCfg(saltHex, cfg) {
  const cleanSalt = String(saltHex || '');
  if (!cfg) return cleanSalt;
  return `${cleanSalt}::${JSON.stringify(cfg)}`;
}

const ALLOWED_ORIGINS = [
  'https://portal.imperiotrivial.com',
  'https://www.portal.imperiotrivial.com',
  'http://localhost:3000'
];

/* ---------- Criptografia & Tokens HMAC ---------- */
function hashPassword(password, saltHex) {
  const derived = crypto.scryptSync(String(password).trim(), saltHex, 64);
  return 'scrypt:' + derived.toString('hex');
}

function verifyPassword(password, saltHex, storedHash) {
  if (!storedHash || !saltHex || !storedHash.startsWith('scrypt:')) return false;
  const expected = Buffer.from(storedHash.slice(7), 'hex');
  const actual = crypto.scryptSync(String(password).trim(), saltHex, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

function signToken(payload, secret) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token, secret) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (data.exp && Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

/* ---------- Hora Oficial Europe/Lisbon & Cálculo de Pontos ---------- */
function getLisbonTimestamp() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Lisbon',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hour12: false
  }).formatToParts(now);

  const map = {};
  for (const p of parts) map[p.type] = p.value;
  const hh = map.hour === '24' ? '00' : map.hour;
  const ts = `${map.year}-${map.month}-${map.day}T${hh}:${map.minute}`;
  const isSabado = map.weekday === 'Sat';
  const isPosHorario = Number(hh) >= 18;
  return { ts, isSabado, isPosHorario };
}

function calcularPontosServidor(tipoKey, tsIso) {
  const base = TIPOS_SERVER[tipoKey] || 0;
  let bonusPct = 0;

  if (tsIso && tsIso.length >= 16) {
    const [dPart, hPart] = tsIso.split('T');
    const [y, m, d] = dPart.split('-').map(Number);
    const [hh] = hPart.split(':').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    if (dt.getUTCDay() === 6) bonusPct += 50;
    if (hh >= 18) bonusPct += 25;
  }

  const mult = Math.round((1 + bonusPct / 100) * 100) / 100;
  return Math.round(base * mult * 100) / 100;
}

/* ---------- Rate Limiting em Memória por IP/NIF ---------- */
const loginAttempts = new Map();
function checkRateLimit(key) {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (entry && entry.blockedUntil > now) {
    return Math.ceil((entry.blockedUntil - now) / 1000);
  }
  return 0;
}
function recordFailedAttempt(key) {
  const now = Date.now();
  const entry = loginAttempts.get(key) || { count: 0, blockedUntil: 0 };
  if (entry.blockedUntil && entry.blockedUntil <= now) {
    entry.count = 0;
    entry.blockedUntil = 0;
  }
  entry.count += 1;
  if (entry.count >= 5) {
    entry.blockedUntil = now + 60 * 1000;
    entry.count = 0;
  }
  loginAttempts.set(key, entry);
}
function clearAttempts(key) {
  loginAttempts.delete(key);
}

module.exports = async function handler(req, res) {
  const origin = req.headers.origin || '';
  if (ALLOWED_ORIGINS.includes(origin) || origin.endsWith('.vercel.app')) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else {
    res.setHeader('Access-Control-Allow-Origin', 'https://portal.imperiotrivial.com');
  }
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const TOKEN = process.env.NOTION_TOKEN;
  const DB_USERS = process.env.DB_USERS_ID;
  const DB_WOS = process.env.DB_WOS_ID;
  const DB_EQUIP = process.env.DB_EQUIP_ID;
  const DB_FECHOS = process.env.DB_FECHOS_ID;
  const AUTH_SECRET = process.env.AUTH_SECRET || process.env.NOTION_TOKEN;

  if (!TOKEN || !DB_USERS || !DB_WOS || !DB_EQUIP) {
    return res.status(500).json({ error: 'Variáveis de ambiente do Notion não configuradas na Vercel.' });
  }

  const headers = {
    'Authorization': `Bearer ${TOKEN}`,
    'Notion-Version': '2022-06-28',
    'Content-Type': 'application/json'
  };

  const txt = s => ({ rich_text: [{ text: { content: String(s || '').slice(0, 1900) } }] });
  const title = s => ({ title: [{ text: { content: String(s || '') } }] });
  const sel = s => (s ? { select: { name: String(s) } } : { select: null });
  const num = n => ({ number: Number(n || 0) });
  const chk = b => ({ checkbox: Boolean(b) });

  const getTxt = p => (p?.rich_text || []).map(x => x.plain_text).join('');
  const getTitle = p => (p?.title || []).map(x => x.plain_text).join('');
  const getSel = p => p?.select?.name || '';
  const getNum = p => p?.number ?? 0;
  const getChk = p => Boolean(p?.checkbox);

  const sleep = ms => new Promise(r => setTimeout(r, ms));

  async function notionFetch(url, opts, retries) {
    const maxRetries = retries == null ? 6 : retries;
    let attempt = 0;
    while (true) {
      const r = await fetch(url, opts);
      if (r.status === 429 || r.status >= 500) {
        if (attempt >= maxRetries) {
          let errMsg = 'Limite temporário de pedidos do Notion atingido. Aguarde alguns segundos e tente novamente.';
          try { const ej = await r.json(); if (ej && ej.message) errMsg = ej.message; } catch {}
          throw new Error(errMsg);
        }
        const retryAfterHeader = Number(r.headers.get('retry-after'));
        const waitMs = (Number.isFinite(retryAfterHeader) && retryAfterHeader > 0)
          ? Math.min(4000, retryAfterHeader * 1000)
          : Math.min(3500, 600 * Math.pow(1.65, attempt));
        attempt++;
        await sleep(waitMs);
        continue;
      }
      return r;
    }
  }

  async function notionJson(url, opts, fallbackErr) {
    const r = await notionFetch(url, opts);
    const j = await r.json();
    if (!r.ok) throw new Error(j.message || fallbackErr || 'Erro na API do Notion.');
    return j;
  }

  async function queryAll(dbId, filter) {
    let results = [], cursor = undefined;
    do {
      const body = { page_size: 100 };
      if (filter) body.filter = filter;
      if (cursor) body.start_cursor = cursor;
      const j = await notionJson(`https://api.notion.com/v1/databases/${dbId}/query`, {
        method: 'POST', headers, body: JSON.stringify(body)
      }, 'Erro ao consultar Notion');
      results = results.concat(j.results || []);
      cursor = j.has_more ? j.next_cursor : undefined;
    } while (cursor);
    return results;
  }

  function sanitizeUser(u, globalCfg) {
    return {
      pageId: u.pageId,
      nome: u.nome,
      nif: u.nif,
      papel: u.papel,
      empreiteira: u.empreiteira,
      zona: u.zona,
      ativo: u.ativo,
      hasPassword: Boolean(u.hash && u.hash.startsWith('scrypt:')),
      teamCfg: normalizeTeamCfg(u.teamCfg, globalCfg)
    };
  }

  async function getClosedAutosMap() {
    if (DB_FECHOS) {
      const pages = await queryAll(DB_FECHOS, { property: 'Fechado', checkbox: { equals: true } });
      const map = {};
      pages.forEach(p => {
        const pr = p.properties;
        const mes = getTxt(pr['Mês']) || getTxt(pr.Mes);
        const emp = getSel(pr.Empreiteira);
        const id = getTitle(pr.ID);
        if (mes && emp) map[`${mes}|${emp}`] = true;
        else if (id && id.includes('|')) map[id] = true;
      });
      return map;
    }
    const pages = await queryAll(DB_USERS, { property: 'Perfil', select: { equals: 'config_auto' } });
    const map = {};
    pages.forEach(p => {
      const key = getTxt(p.properties.NIF);
      if (key && getChk(p.properties.Ativo)) map[key] = true;
    });
    return map;
  }

  async function isAutoClosed(ym, empreiteira) {
    if (!ym || !empreiteira) return false;
    const closedMap = await getClosedAutosMap();
    return Boolean(closedMap[`${ym}|${empreiteira}`]);
  }

  async function getUserByNif(nif) {
    const cleanNif = String(nif || '').replace(/\D/g, '');
    if (!/^\d{9}$/.test(cleanNif)) return null;
    let pages = await queryAll(DB_USERS, { property: 'NIF', rich_text: { equals: cleanNif } });
    if (!pages.length) {
      const allUsers = await queryAll(DB_USERS);
      pages = allUsers.filter(pg => {
        const prNif = getTxt(pg.properties?.NIF) || getTitle(pg.properties?.Nome);
        return String(prNif).replace(/\D/g, '') === cleanNif;
      });
    }
    if (!pages.length) return null;
    const p = pages[0];
    const pr = p.properties;
    const rawSalt = getTxt(pr.Salt).trim();
    const parsed = parseSaltAndCfg(rawSalt);
    const rawHash = getTxt(pr.Hash).trim();
    return {
      pageId: p.id,
      nome: getTitle(pr.Nome),
      nif: cleanNif,
      papel: (getSel(pr.Perfil) || 'tecnico').toLowerCase(),
      empreiteira: getSel(pr.Empreiteira),
      zona: getTxt(pr.Zona),
      ativo: getChk(pr.Ativo),
      rawSalt,
      salt: (parsed.saltHex || '').trim(),
      teamCfg: parsed.cfg,
      hash: rawHash
    };
  }

  try {
    const body = req.method === 'POST' ? (typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}) : {};
    const action = req.query.action || body.action;

    if (action === 'ping') return res.status(200).json({ ok: true });

    if (action === 'login') {
      const nif = String(body.nif || '').replace(/\D/g, '');
      const senha = String(body.senha || '').trim();
      const ip = String(req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
      const rlKey = `${ip}:${nif}`;

      const waitSec = checkRateLimit(rlKey);
      if (waitSec > 0) {
        return res.status(429).json({ error: `Demasiadas tentativas. Aguarde ${waitSec} segundos.` });
      }
      if (!/^\d{9}$/.test(nif) || !senha) {
        recordFailedAttempt(rlKey);
        return res.status(401).json({ error: 'NIF ou palavra-passe inválidos.' });
      }
      const u = await getUserByNif(nif);
      if (!u) {
        recordFailedAttempt(rlKey);
        return res.status(401).json({ error: 'NIF não encontrado na base de utilizadores do Notion.' });
      }
      if (!u.ativo) {
        recordFailedAttempt(rlKey);
        return res.status(403).json({ error: 'Utilizador desativado no Notion (campo Ativo desmarcado).' });
      }
      if (!u.hash || !u.hash.startsWith('scrypt:')) {
        return res.status(403).json({
          code: 'NEEDS_PASSWORD',
          error: 'Acesso ainda não ativado ou palavra-passe expirada. Utilize "Primeiro acesso? Criar palavra-passe".'
        });
      }
      if (!verifyPassword(senha, u.salt, u.hash)) {
        recordFailedAttempt(rlKey);
        return res.status(401).json({ error: 'NIF ou palavra-passe inválidos.' });
      }
      clearAttempts(rlKey);
      const token = signToken(
        { nif: u.nif, papel: u.papel, exp: Date.now() + 30 * 24 * 60 * 60 * 1000 },
        AUTH_SECRET
      );
      return res.status(200).json({ ok: true, token, user: sanitizeUser(u, DEFAULT_GLOBAL_CFG) });
    }

    if (action === 'firstAccess') {
      const nif = String(body.nif || '').replace(/\D/g, '');
      const senha = String(body.senha || '').trim();
      const ip = String(req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
      const rlKey = `pa:${ip}:${nif}`;

      const waitSec = checkRateLimit(rlKey);
      if (waitSec > 0) {
        return res.status(429).json({ error: `Demasiadas tentativas. Aguarde ${waitSec} segundos.` });
      }
      if (!/^\d{9}$/.test(nif) || senha.length < 8 || !/[A-Za-z]/.test(senha) || !/\d/.test(senha)) {
        recordFailedAttempt(rlKey);
        return res.status(400).json({ error: 'NIF inválido ou palavra-passe fraca (mínimo 8 caracteres com letras e números).' });
      }
      const u = await getUserByNif(nif);
      if (!u || !u.ativo) {
        recordFailedAttempt(rlKey);
        return res.status(403).json({ error: 'Não foi possível ativar o acesso. Confirme o NIF com o administrador.' });
      }
      if (u.hash && u.hash.startsWith('scrypt:')) {
        return res.status(409).json({ error: 'Este NIF já tem palavra-passe ativa. Utilize "Entrar".' });
      }

      const saltHex = crypto.randomBytes(16).toString('hex');
      const hash = hashPassword(senha, saltHex);
      const packedSalt = packSaltAndCfg(saltHex, u.teamCfg);

      await notionJson(`https://api.notion.com/v1/pages/${u.pageId}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ properties: { Salt: txt(packedSalt), Hash: txt(hash) } })
      });

      clearAttempts(rlKey);
      u.hash = hash;
      u.salt = saltHex;
      const token = signToken(
        { nif: u.nif, papel: u.papel, exp: Date.now() + 30 * 24 * 60 * 60 * 1000 },
        AUTH_SECRET
      );
      return res.status(200).json({ ok: true, token, user: sanitizeUser(u, DEFAULT_GLOBAL_CFG) });
    }

    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const session = verifyToken(bearer, AUTH_SECRET);
    if (!session || !session.nif) {
      return res.status(401).json({ error: 'Sessão inválida ou expirada. Inicie sessão novamente.' });
    }

    const currentUser = await getUserByNif(session.nif);
    if (!currentUser || !currentUser.ativo) {
      return res.status(401).json({ error: 'Utilizador desativado ou não encontrado.' });
    }

    const isAdmin = currentUser.papel === 'escritorio';

    if (action === 'bootstrap') {
      const [uPages, wPages, ePages, fechados] = await Promise.all([
        queryAll(DB_USERS),
        isAdmin ? queryAll(DB_WOS) : queryAll(DB_WOS, { property: 'EquipaNIF', rich_text: { equals: currentUser.nif } }),
        queryAll(DB_EQUIP),
        getClosedAutosMap()
      ]);

      let globalCfg = normalizeGlobalCfg(null);
      const realUserPages = [];
      const autoAjustes = {};
      const finEmpresa = {};

      uPages.forEach(p => {
        const pr = p.properties;
        const nifVal = getTxt(pr.NIF);
        const perfilVal = (getSel(pr.Perfil) || '').toLowerCase();
        if (nifVal === 'CFG-GLOBAL') {
          const parsedG = parseSaltAndCfg(getTxt(pr.Salt));
          if (parsedG.cfg) globalCfg = normalizeGlobalCfg(parsedG.cfg);
          return;
        }
        if (perfilVal === 'config_auto') {
          const z = getTxt(pr.Zona);
          if (z.startsWith('AUTO_META_JSON:')) {
            try {
              const m = JSON.parse(z.slice('AUTO_META_JSON:'.length));
              if (m && m.kind === 'auto_ajuste' && m.ym && m.nif) autoAjustes[`${m.ym}|${m.nif}`] = m.data || {};
              else if (m && m.kind === 'fin_empresa' && m.ym) finEmpresa[m.ym] = Array.isArray(m.items) ? m.items : [];
            } catch {}
          }
          return;
        }
        if (!/^\d{9}$/.test(nifVal)) return;
        realUserPages.push(p);
      });

      const users = isAdmin
        ? realUserPages.map(p => {
            const pr = p.properties;
            const parsed = parseSaltAndCfg(getTxt(pr.Salt));
            return sanitizeUser({
              pageId: p.id,
              nome: getTitle(pr.Nome),
              nif: getTxt(pr.NIF),
              papel: (getSel(pr.Perfil) || 'tecnico').toLowerCase(),
              empreiteira: getSel(pr.Empreiteira),
              zona: getTxt(pr.Zona),
              ativo: getChk(pr.Ativo),
              teamCfg: parsed.cfg,
              hash: getTxt(pr.Hash)
            }, globalCfg);
          })
        : [sanitizeUser(currentUser, globalCfg)];

      const allowedWoIds = new Set(wPages.map(p => getTitle(p.properties.ID)));
      const equipMap = {};
      ePages.forEach(p => {
        const pr = p.properties;
        const woId = getTxt(pr.WO);
        if (!isAdmin && !allowedWoIds.has(woId)) return;
        if (!equipMap[woId]) equipMap[woId] = [];
        equipMap[woId].push({
          pageId: p.id,
          serial: getTitle(pr.Serial),
          mov: getSel(pr.Movimento) || 'instalado',
          tipo: getSel(pr.Tipo) || 'ONT',
          leitura: getSel(pr.Leitura) || 'auto',
          ts: getTxt(pr.Timestamp),
          fotoOk: getChk(pr.FotoOk)
        });
      });

      const wos = wPages.map(p => {
        const pr = p.properties;
        const id = getTitle(pr.ID);
        return {
          pageId: p.id,
          id,
          data: getTxt(pr.Data),
          enviadoEm: getTxt(pr.EnviadoEm),
          fonteHora: getSel(pr.FonteHora),
          empreiteira: getSel(pr.Empreiteira),
          equipa: getTxt(pr.EquipaNIF),
          registadoPor: getTxt(pr.EquipaNIF),
          local: getTxt(pr.Local),
          tipo: getSel(pr.Tipo) || 'inst_padrao',
          estado: getSel(pr.Estado) || 'agendada',
          motivo: getTxt(pr.Motivo),
          pontos: getNum(pr.Pontos),
          validados: getNum(pr.Validados),
          validada: getChk(pr.Validada),
          usouEquip: getChk(pr.UsouEquip),
          pendencia: getChk(pr.Pendencia),
          justificativa: getTxt(pr.Justificativa),
          anexoNome: getTxt(pr.AnexoNome),
          equip: equipMap[id] || []
        };
      });

      return res.status(200).json({
        ok: true,
        me: sanitizeUser(currentUser, globalCfg),
        users,
        wos,
        fechados,
        globalCfg,
        autoAjustes,
        finEmpresa
      });
    }

    if (action === 'saveGlobalConfig') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem alterar parâmetros globais.' });
      const cleanGlobal = normalizeGlobalCfg(body.globalCfg);
      const packed = packSaltAndCfg('', cleanGlobal);
      const existing = await queryAll(DB_USERS, { property: 'NIF', rich_text: { equals: 'CFG-GLOBAL' } });
      if (existing.length) {
        await notionJson(`https://api.notion.com/v1/pages/${existing[0].id}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify({ properties: { Salt: txt(packed), Ativo: chk(false) } })
        });
      } else {
        await notionJson('https://api.notion.com/v1/pages', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            parent: { database_id: DB_USERS },
            properties: {
              Nome: title('Configuracao Global Sistema'),
              NIF: txt('CFG-GLOBAL'),
              Perfil: sel('escritorio'),
              Ativo: chk(false),
              Salt: txt(packed),
              Hash: txt('')
            }
          })
        });
      }
      return res.status(200).json({ ok: true, globalCfg: cleanGlobal });
    }

    if (action === 'saveTeamConfig') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem configurar perfis de equipa.' });
      const nif = String(body.nif || '').replace(/\D/g, '');
      if (!/^\d{9}$/.test(nif)) return res.status(400).json({ error: 'NIF de equipa inválido.' });

      const existing = await queryAll(DB_USERS, { property: 'NIF', rich_text: { equals: nif } });
      if (!existing.length) return res.status(404).json({ error: 'Equipa não encontrada no Notion.' });

      const page = existing[0];
      const parsed = parseSaltAndCfg(getTxt(page.properties.Salt));
      const cleanTeam = normalizeTeamCfg(body.teamCfg, DEFAULT_GLOBAL_CFG);
      const packedSalt = packSaltAndCfg(parsed.saltHex, cleanTeam);

      const props = { Salt: txt(packedSalt) };
      if (body.empreiteira !== undefined && getSel(page.properties.Perfil) !== 'escritorio') {
        props.Empreiteira = sel(body.empreiteira);
      }
      if (body.zona !== undefined && getSel(page.properties.Perfil) !== 'escritorio') {
        props.Zona = txt(body.zona);
      }

      await notionJson(`https://api.notion.com/v1/pages/${page.id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ properties: props })
      });
      return res.status(200).json({ ok: true, teamCfg: cleanTeam });
    }

    if (action === 'saveAutoAjustes') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem guardar ajustes de auto.' });
      const ym = String(body.ym || '').trim();
      const items = Array.isArray(body.items) ? body.items : [];
      if (!/^\d{4}-\d{2}$/.test(ym)) return res.status(400).json({ error: 'Mês inválido.' });

      const existingPages = await queryAll(DB_USERS, { property: 'Perfil', select: { equals: 'config_auto' } });
      const byKey = new Map();
      existingPages.forEach(p => {
        const z = getTxt(p.properties.Zona);
        if (z.startsWith('AUTO_META_JSON:')) {
          try {
            const m = JSON.parse(z.slice('AUTO_META_JSON:'.length));
            if (m && m.kind === 'auto_ajuste' && m.ym && m.nif) byKey.set(`${m.ym}|${m.nif}`, p.id);
          } catch {}
        }
      });

      const savedMap = {};
      for (const it of items) {
        const nif = String(it.nif || '').replace(/\D/g, '');
        if (!/^\d{9}$/.test(nif)) continue;
        const chave = `${ym}|${nif}`;
        const servicosDet = Array.isArray(it.servicosDet) ? it.servicosDet : [];
        const bonificacoes = Array.isArray(it.bonificacoes) ? it.bonificacoes : [];
        const penalizacoes = Array.isArray(it.penalizacoes) ? it.penalizacoes : [];
        const totalServicos = round2(servicosDet.reduce((s, x) => s + Number(x.total || 0), 0));
        const totalBonif = round2(bonificacoes.reduce((s, x) => s + Math.abs(Number(x.valor || 0)), 0));
        const totalPenal = round2(penalizacoes.reduce((s, x) => s + Math.abs(Number(x.valor || 0)), 0));
        const totalEmp = it.totalEmp != null ? round2(Number(it.totalEmp)) : round2(servicosDet.reduce((s, x) => s + Number(x.empTotal || 0), 0));
        const dataObj = {
          wosUnicas: Number(it.wosUnicas || 0),
          totalEmp,
          salarioBaseMes: it.salarioBaseMes != null ? round2(Number(it.salarioBaseMes)) : null,
          servicosDet,
          bonificacoes,
          penalizacoes,
          totalServicos,
          totalBonif,
          totalPenal
        };
        savedMap[chave] = dataObj;
        const encoded = 'AUTO_META_JSON:' + JSON.stringify({ kind: 'auto_ajuste', ym, nif, data: dataObj }).slice(0, 1880);
        const pageProps = { Nome: title(`Auto Ajuste ${chave}`), NIF: txt(chave), Perfil: sel('config_auto'), Ativo: chk(false), Zona: txt(encoded) };
        const pid = byKey.get(chave);
        if (pid) {
          await notionJson(`https://api.notion.com/v1/pages/${pid}`, { method: 'PATCH', headers, body: JSON.stringify({ properties: pageProps }) });
        } else {
          await notionJson('https://api.notion.com/v1/pages', { method: 'POST', headers, body: JSON.stringify({ parent: { database_id: DB_USERS }, properties: pageProps }) });
        }
      }
      return res.status(200).json({ ok: true, savedMap });
    }

    if (action === 'saveFinEmpresa') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem gerir encargos da empresa.' });
      const ym = String(body.ym || '').trim();
      const items = Array.isArray(body.items) ? body.items : [];
      if (!/^\d{4}-\d{2}$/.test(ym)) return res.status(400).json({ error: 'Mês inválido.' });

      const cleanItems = items.slice(0, 60).map(x => ({
        data: /^\d{4}-\d{2}-\d{2}$/.test(String(x.data || '')) ? String(x.data) : `${ym}-01`,
        categoria: String(x.categoria || 'Despesas Aleatórias').slice(0, 50),
        desc: String(x.desc || '').slice(0, 120),
        valor: round2(Math.max(0, Number(x.valor || 0))),
        recorrente: Boolean(x.recorrente)
      })).filter(x => x.valor > 0);

      const existingPages = await queryAll(DB_USERS, { property: 'Perfil', select: { equals: 'config_auto' } });
      let targetPageId = '';
      existingPages.forEach(p => {
        const z = getTxt(p.properties.Zona);
        if (z.startsWith('AUTO_META_JSON:')) {
          try {
            const m = JSON.parse(z.slice('AUTO_META_JSON:'.length));
            if (m && m.kind === 'fin_empresa' && m.ym === ym) targetPageId = p.id;
          } catch {}
        }
      });

      const encoded = 'AUTO_META_JSON:' + JSON.stringify({ kind: 'fin_empresa', ym, items: cleanItems }).slice(0, 1880);
      const pageProps = { Nome: title(`Fin Empresa ${ym}`), NIF: txt(`FIN|${ym}`), Perfil: sel('config_auto'), Ativo: chk(false), Zona: txt(encoded) };
      if (targetPageId) {
        await notionJson(`https://api.notion.com/v1/pages/${targetPageId}`, { method: 'PATCH', headers, body: JSON.stringify({ properties: pageProps }) });
      } else {
        await notionJson('https://api.notion.com/v1/pages', { method: 'POST', headers, body: JSON.stringify({ parent: { database_id: DB_USERS }, properties: pageProps }) });
      }
      return res.status(200).json({ ok: true, ym, items: cleanItems });
    }

    if (action === 'dedupeWos') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem limpar WOs duplicadas.' });
      const ym = String(body.ym || '').trim();
      const pages = await queryAll(DB_WOS);
      const seen = new Map();
      const toArchive = [];
      pages.forEach(p => {
        const wid = getTitle(p.properties.ID).trim().toUpperCase();
        const dStr = getTxt(p.properties.Data).trim();
        if (!wid || (ym && !dStr.startsWith(ym))) return;
        const k = `${wid}|${dStr.slice(0, 7)}`;
        if (!seen.has(k)) seen.set(k, p.id);
        else toArchive.push(p.id);
      });
      for (let i = 0; i < toArchive.length; i += 3) {
        await Promise.all(toArchive.slice(i, i + 3).map(pid =>
          notionJson(`https://api.notion.com/v1/pages/${pid}`, { method: 'PATCH', headers, body: JSON.stringify({ archived: true }) })
        ));
      }
      return res.status(200).json({ ok: true, archivedCount: toArchive.length, archivedPageIds: toArchive });
    }

    if (action === 'purgeOldWos') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem arquivar WOs antigas.' });
      const months = Math.max(1, Number(body.months || 5));
      const now = new Date();
      const cutoffDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - months, 1));
      const cutoffYm = `${cutoffDate.getUTCFullYear()}-${String(cutoffDate.getUTCMonth() + 1).padStart(2, '0')}`;
      const pages = await queryAll(DB_WOS);
      const oldIds = pages.filter(p => {
        const d = getTxt(p.properties.Data).trim();
        return d && d.slice(0, 7) < cutoffYm;
      }).map(p => p.id);
      for (let i = 0; i < oldIds.length; i += 3) {
        await Promise.all(oldIds.slice(i, i + 3).map(pid =>
          notionJson(`https://api.notion.com/v1/pages/${pid}`, { method: 'PATCH', headers, body: JSON.stringify({ archived: true }) })
        ));
      }
      return res.status(200).json({ ok: true, cutoffYm, archivedCount: oldIds.length, archivedPageIds: oldIds });
    }

    if (action === 'clearTeamMonth') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem limpar dados mensais de equipa.' });
      const ym = String(body.ym || '').trim();
      const nif = String(body.nif || '').replace(/\D/g, '');
      const clearAjuste = Boolean(body.clearAjuste);
      if (!/^\d{4}-\d{2}$/.test(ym) || !/^\d{9}$/.test(nif)) {
        return res.status(400).json({ error: 'Mês ou NIF inválidos.' });
      }
      const wPages = await queryAll(DB_WOS, { property: 'EquipaNIF', rich_text: { equals: nif } });
      const toArch = wPages.filter(p => getTxt(p.properties.Data).startsWith(ym)).map(p => p.id);
      for (let i = 0; i < toArch.length; i += 3) {
        await Promise.all(toArch.slice(i, i + 3).map(pid =>
          notionJson(`https://api.notion.com/v1/pages/${pid}`, { method: 'PATCH', headers, body: JSON.stringify({ archived: true }) })
        ));
      }
      let clearedAjuste = false;
      if (clearAjuste) {
        const cfgPages = await queryAll(DB_USERS, { property: 'Perfil', select: { equals: 'config_auto' } });
        for (const p of cfgPages) {
          const z = getTxt(p.properties.Zona);
          if (z.startsWith('AUTO_META_JSON:')) {
            try {
              const m = JSON.parse(z.slice('AUTO_META_JSON:'.length));
              if (m && m.kind === 'auto_ajuste' && m.ym === ym && m.nif === nif) {
                await notionJson(`https://api.notion.com/v1/pages/${p.id}`, { method: 'PATCH', headers, body: JSON.stringify({ archived: true }) });
                clearedAjuste = true;
              }
            } catch {}
          }
        }
      }
      return res.status(200).json({ ok: true, archivedWos: toArch.length, archivedPageIds: toArch, clearedAjuste });
    }

    if (action === 'toggleAutoClose') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem fechar ou reabrir autos.' });
      const ym = String(body.ym || '').trim();
      const emp = String(body.empreiteira || '').trim();
      const close = Boolean(body.close);
      if (!/^\d{4}-\d{2}$/.test(ym) || !emp) {
        return res.status(400).json({ error: 'Mês ou empreiteira inválidos.' });
      }
      const key = `${ym}|${emp}`;

      if (DB_FECHOS) {
        const existing = await queryAll(DB_FECHOS, { property: 'ID', title: { equals: key } });
        if (existing.length) {
          await notionJson(`https://api.notion.com/v1/pages/${existing[0].id}`, {
            method: 'PATCH', headers, body: JSON.stringify({ properties: { 'Mês': txt(ym), Empreiteira: sel(emp), Fechado: chk(close) } })
          });
        } else if (close) {
          await notionJson('https://api.notion.com/v1/pages', {
            method: 'POST', headers, body: JSON.stringify({ parent: { database_id: DB_FECHOS }, properties: { ID: title(key), 'Mês': txt(ym), Empreiteira: sel(emp), Fechado: chk(true) } })
          });
        }
        return res.status(200).json({ ok: true, closed: close });
      }

      const existing = await queryAll(DB_USERS, {
        and: [{ property: 'Perfil', select: { equals: 'config_auto' } }, { property: 'NIF', rich_text: { equals: key } }]
      });
      if (existing.length) {
        await notionJson(`https://api.notion.com/v1/pages/${existing[0].id}`, {
          method: 'PATCH', headers, body: JSON.stringify({ properties: { Ativo: chk(close) } })
        });
      } else if (close) {
        await notionJson('https://api.notion.com/v1/pages', {
          method: 'POST', headers, body: JSON.stringify({ parent: { database_id: DB_USERS }, properties: { Nome: title(`Auto Fechado ${key}`), NIF: txt(key), Perfil: sel('config_auto'), Ativo: chk(true) } })
        });
      }
      return res.status(200).json({ ok: true, closed: close });
    }

    if (action === 'saveUser') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem gerir utilizadores.' });
      const u = body.user || {};
      const nif = String(u.nif || '').replace(/\D/g, '');
      if (!/^\d{9}$/.test(nif) || !u.nome) {
        return res.status(400).json({ error: 'Nome e NIF válido são obrigatórios.' });
      }

      const props = {
        Nome: title(u.nome),
        NIF: txt(nif),
        Perfil: sel(u.papel === 'escritorio' ? 'escritorio' : 'tecnico'),
        Empreiteira: sel(u.papel === 'tecnico' ? u.empreiteira : ''),
        Zona: txt(u.papel === 'tecnico' ? u.zona : ''),
        Ativo: chk(u.ativo !== false)
      };

      const existing = await queryAll(DB_USERS, { property: 'NIF', rich_text: { equals: nif } });
      if (existing.length) {
        const parsed = parseSaltAndCfg(getTxt(existing[0].properties.Salt));
        const finalCfg = u.teamCfg ? normalizeTeamCfg(u.teamCfg, DEFAULT_GLOBAL_CFG) : parsed.cfg;
        if (u.resetPassword === true) {
          props.Salt = txt(packSaltAndCfg('', finalCfg));
          props.Hash = txt('');
        } else if (u.teamCfg) {
          props.Salt = txt(packSaltAndCfg(parsed.saltHex, finalCfg));
        }
        const j = await notionJson(`https://api.notion.com/v1/pages/${existing[0].id}`, {
          method: 'PATCH', headers, body: JSON.stringify({ properties: props })
        });
        return res.status(200).json({ ok: true, pageId: j.id, teamCfg: normalizeTeamCfg(finalCfg, DEFAULT_GLOBAL_CFG) });
      } else {
        const initCfg = u.papel === 'tecnico' ? normalizeTeamCfg(u.teamCfg || null, DEFAULT_GLOBAL_CFG) : null;
        props.Salt = txt(packSaltAndCfg('', initCfg));
        props.Hash = txt('');
        const j = await notionJson('https://api.notion.com/v1/pages', {
          method: 'POST', headers, body: JSON.stringify({ parent: { database_id: DB_USERS }, properties: props })
        });
        return res.status(200).json({ ok: true, pageId: j.id, teamCfg: normalizeTeamCfg(initCfg, DEFAULT_GLOBAL_CFG) });
      }
    }

    if (action === 'deleteUser') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem excluir utilizadores.' });
      const nif = String(body.nif || '').replace(/\D/g, '');
      if (nif === currentUser.nif) {
        return res.status(400).json({ error: 'Não pode excluir o seu próprio utilizador.' });
      }
      const existing = await queryAll(DB_USERS, { property: 'NIF', rich_text: { equals: nif } });
      for (const page of existing) {
        await notionJson(`https://api.notion.com/v1/pages/${page.id}`, {
          method: 'PATCH', headers, body: JSON.stringify({ archived: true })
        });
      }
      return res.status(200).json({ ok: true });
    }

    if (action === 'saveWo') {
      const w = body.wo || {};
      const woId = String(w.id || '').trim().toUpperCase().replace(/[\s/]+/g, '-');
      if (!/^[A-Z0-9._-]{3,32}$/.test(woId)) {
        return res.status(400).json({ error: 'Número de WO inválido (use 3 a 32 letras/números).' });
      }

      const [existing, closedMap] = await Promise.all([
        queryAll(DB_WOS, { property: 'ID', title: { equals: woId } }),
        getClosedAutosMap()
      ]);
      const serverTime = getLisbonTimestamp();
      let props;
      let tsEquip = serverTime.ts;

      if (Array.isArray(w.equip) && w.equip.length) {
        for (const eq of w.equip) {
          const serial = String(eq.serial || '').trim().toUpperCase();
          const mov = eq.mov === 'recolhido' ? 'recolhido' : 'instalado';
          if (!/^[A-Z0-9-]{6,24}$/.test(serial)) {
            return res.status(400).json({ error: `Número de série inválido: ${serial}` });
          }
          const dupPages = await queryAll(DB_EQUIP, {
            and: [{ property: 'Serial', title: { equals: serial } }, { property: 'Movimento', select: { equals: mov } }]
          });
          const dupOtherWo = dupPages.find(p => getTxt(p.properties.WO) !== woId);
          if (dupOtherWo) {
            return res.status(409).json({
              error: `O equipamento ${serial} (${mov}) já está registado na WO ${getTxt(dupOtherWo.properties.WO)}.`
            });
          }
        }
      }

      if (!isAdmin) {
        const empTec = currentUser.empreiteira || 'Wondercom';
        const isOfflineQueued = Boolean(w.offlineQueued && typeof w.offlineTs === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(w.offlineTs));
        const effectiveTs = isOfflineQueued ? w.offlineTs : serverTime.ts;
        const fonteHora = isOfflineQueued ? 'Telemóvel' : 'Servidor';
        const ymCheck = effectiveTs.slice(0, 7);

        if (closedMap[`${ymCheck}|${empTec}`]) {
          return res.status(403).json({ error: `O auto de ${ymCheck} (${empTec}) já está fechado no servidor.` });
        }

        if (existing.length) {
          const exPr = existing[0].properties;
          const exOwner = getTxt(exPr.EquipaNIF);
          const exEstado = getSel(exPr.Estado);
          const exPendencia = getChk(exPr.Pendencia);

          if (exOwner !== currentUser.nif) {
            return res.status(403).json({ error: 'Esta WO pertence a outra equipa.' });
          }

          if (exPendencia) {
            props = {
              Justificativa: txt(w.justificativa),
              AnexoNome: txt(w.anexoNome),
              Pendencia: chk(true)
            };
          } else if (exEstado === 'agendada' || exEstado === 'curso') {
            const tipo = TIPOS_SERVER[w.tipo] ? w.tipo : 'inst_padrao';
            const estado = w.estado === 'concluida' ? 'concluida' : 'insucesso';
            const pontosCalc = estado === 'concluida' ? calcularPontosServidor(tipo, effectiveTs) : 0;
            tsEquip = effectiveTs;
            props = {
              Data: txt(effectiveTs.slice(0, 10)),
              EnviadoEm: txt(effectiveTs),
              FonteHora: sel(fonteHora),
              Empreiteira: sel(empTec),
              Tipo: sel(tipo),
              Estado: sel(estado),
              Motivo: txt(isOfflineQueued ? ((estado === 'insucesso' ? w.motivo + ' · ' : '') + 'Enviada em modo offline (rever hora do telemóvel)') : (estado === 'insucesso' ? w.motivo : '')),
              Pontos: num(pontosCalc),
              Validados: num(0),
              Validada: chk(false),
              UsouEquip: chk(Boolean(w.usouEquip)),
              Pendencia: chk(isOfflineQueued)
            };
          } else {
            return res.status(403).json({ error: 'Esta WO já foi submetida e não pode ser alterada pelo técnico.' });
          }
        } else {
          const tipo = TIPOS_SERVER[w.tipo] ? w.tipo : 'inst_padrao';
          const estado = w.estado === 'concluida' ? 'concluida' : 'insucesso';
          const pontosCalc = estado === 'concluida' ? calcularPontosServidor(tipo, effectiveTs) : 0;
          tsEquip = effectiveTs;
          props = {
            ID: title(woId),
            Data: txt(effectiveTs.slice(0, 10)),
            EnviadoEm: txt(effectiveTs),
            FonteHora: sel(fonteHora),
            Empreiteira: sel(empTec),
            EquipaNIF: txt(currentUser.nif),
            Local: txt(currentUser.zona || '—'),
            Tipo: sel(tipo),
            Estado: sel(estado),
            Motivo: txt(isOfflineQueued ? ((estado === 'insucesso' ? w.motivo + ' · ' : '') + 'Enviada em modo offline (rever hora do telemóvel)') : (estado === 'insucesso' ? w.motivo : '')),
            Pontos: num(pontosCalc),
            Validados: num(0),
            Validada: chk(false),
            UsouEquip: chk(Boolean(w.usouEquip)),
            Pendencia: chk(isOfflineQueued),
            Justificativa: txt(''),
            AnexoNome: txt(Array.isArray(w.evidencias) && w.evidencias.length
              ? w.evidencias.map(x => String((x && x.name) || 'Evidencia.jpg').trim()).filter(Boolean).join(', ')
              : '')
          };
        }
      } else {
        const tipo = TIPOS_SERVER[w.tipo] ? w.tipo : 'inst_padrao';
        const enviadoEm = w.enviadoEm || `${w.data || serverTime.ts.slice(0, 10)}T10:00`;
        const ymAdmin = (w.data || enviadoEm.slice(0, 10)).slice(0, 7);
        if (closedMap[`${ymAdmin}|${w.empreiteira}`]) {
          return res.status(403).json({ error: `O auto de ${ymAdmin} (${w.empreiteira}) está fechado. Reabra o auto antes de alterar.` });
        }
        const pontosCalc = w.estado === 'insucesso' ? 0 : calcularPontosServidor(tipo, enviadoEm);
        tsEquip = enviadoEm;
        props = {
          ID: title(woId),
          Data: txt(w.data || enviadoEm.slice(0, 10)),
          EnviadoEm: txt(enviadoEm),
          FonteHora: sel(w.fonteHora || 'Administrador'),
          Empreiteira: sel(w.empreiteira),
          EquipaNIF: txt(w.equipa),
          Local: txt(w.local),
          Tipo: sel(tipo),
          Estado: sel(w.estado),
          Motivo: txt(w.motivo),
          Pontos: num(pontosCalc),
          Validados: num(w.validados),
          Validada: chk(w.validada),
          UsouEquip: chk(w.usouEquip),
          Pendencia: chk(w.pendencia),
          Justificativa: txt(w.justificativa),
          AnexoNome: txt(w.anexoNome)
        };
      }

      let pageId;
      if (existing.length) {
        const j = await notionJson(`https://api.notion.com/v1/pages/${existing[0].id}`, {
          method: 'PATCH', headers, body: JSON.stringify({ properties: props })
        });
        pageId = j.id;
      } else {
        const j = await notionJson('https://api.notion.com/v1/pages', {
          method: 'POST', headers, body: JSON.stringify({ parent: { database_id: DB_WOS }, properties: props })
        });
        pageId = j.id;
      }

      if (Array.isArray(w.equip) && w.equip.length) {
        const oldEq = await queryAll(DB_EQUIP, { property: 'WO', rich_text: { equals: woId } });
        const existingSerials = new Set(oldEq.map(p => getTitle(p.properties.Serial) + '|' + getSel(p.properties.Movimento)));
        for (const eq of w.equip) {
          const serial = String(eq.serial || '').trim().toUpperCase();
          const mov = eq.mov === 'recolhido' ? 'recolhido' : 'instalado';
          if (!/^[A-Z0-9-]{6,24}$/.test(serial)) continue;
          const key = serial + '|' + mov;
          if (!existingSerials.has(key)) {
            await notionJson('https://api.notion.com/v1/pages', {
              method: 'POST', headers, body: JSON.stringify({
                parent: { database_id: DB_EQUIP },
                properties: {
                  Serial: title(serial), WO: txt(woId), Movimento: sel(mov),
                  Tipo: sel(eq.tipo || 'ONT'), Leitura: sel(eq.leitura || 'manual'),
                  Timestamp: txt(tsEquip), FotoOk: chk(Boolean(eq.fotoOk))
                }
              })
            });
          }
        }
      }

      if (pageId && Array.isArray(w.evidencias) && w.evidencias.length) {
        const nomesEvid = w.evidencias.map(x => String((x && x.name) || 'Evidencia.jpg').trim()).filter(Boolean).slice(0, 12);
        if (nomesEvid.length) {
          try {
            await notionFetch(`https://api.notion.com/v1/blocks/${pageId}/children`, {
              method: 'PATCH', headers,
              body: JSON.stringify({
                children: [{
                  object: 'block', type: 'callout',
                  callout: {
                    rich_text: [{ type: 'text', text: { content: `Evidências registadas (${nomesEvid.length}) em ${tsEquip}: ${nomesEvid.join(', ')}` } }],
                    icon: { type: 'emoji', emoji: '📷' }
                  }
                }]
              })
            });
          } catch {}
        }
      }

      return res.status(200).json({
        ok: true,
        pageId,
        serverTs: tsEquip,
        fonteHora: props.FonteHora ? props.FonteHora.select.name : 'Servidor',
        pontos: props.Pontos ? props.Pontos.number : undefined
      });
    }

    if (action === 'batchImportWos') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem lançar autos anteriores em Excel.' });
      const list = Array.isArray(body.wos) ? body.wos : [];
      if (!list.length) return res.status(400).json({ error: 'Nenhuma WO enviada no lote.' });
      if (list.length > 40) return res.status(400).json({ error: 'Envie no máximo 40 WOs por lote.' });

      const closedMap = await getClosedAutosMap();
      const serverTime = getLisbonTimestamp();
      const saved = [];

      for (const raw of list) {
        const dataStr = /^\d{4}-\d{2}-\d{2}$/.test(String(raw.data || '')) ? String(raw.data) : serverTime.ts.slice(0, 10);
        const empStr = String(raw.empreiteira || 'Wondercom').trim();
        const ym = dataStr.slice(0, 7);
        if (closedMap[`${ym}|${empStr}`]) {
          return res.status(403).json({ error: `O auto de ${ym} (${empStr}) está fechado. Reabra o auto antes de importar.` });
        }
      }

      const allWosPages = await queryAll(DB_WOS);
      const existingIdToPageId = new Map();
      allWosPages.forEach(p => {
        const wid = getTitle(p.properties.ID).trim().toUpperCase();
        if (wid && !existingIdToPageId.has(wid)) existingIdToPageId.set(wid, p.id);
      });

      const CONC = 2;
      for (let i = 0; i < list.length; i += CONC) {
        if (i > 0) await sleep(280);
        const slice = list.slice(i, i + CONC);
        const chunkRes = await Promise.all(slice.map(async (raw) => {
          const woId = String(raw.id || '').trim().toUpperCase().replace(/[\s/]+/g, '-');
          if (!/^[A-Z0-9._-]{3,32}$/.test(woId)) {
            throw new Error(`Número de WO inválido na importação: "${raw.id || ''}"`);
          }
          const tipo = TIPOS_SERVER[raw.tipo] ? raw.tipo : 'inst_padrao';
          const dataStr = /^\d{4}-\d{2}-\d{2}$/.test(String(raw.data || '')) ? String(raw.data) : serverTime.ts.slice(0, 10);
          const horaPart = /^\d{2}:\d{2}$/.test(String(raw.hora || '')) ? String(raw.hora) : '10:00';
          const enviadoEm = (raw.enviadoEm && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(String(raw.enviadoEm)))
            ? String(raw.enviadoEm).slice(0, 16) : `${dataStr}T${horaPart}`;
          const estado = raw.estado === 'insucesso' ? 'insucesso' : 'concluida';
          const pontosCalc = estado === 'insucesso' ? 0 : calcularPontosServidor(tipo, enviadoEm);
          const isVal = estado === 'concluida' ? Boolean(raw.validada) : true;
          const validadosCalc = (estado === 'concluida' && isVal) ? pontosCalc : 0;
          const empStr = String(raw.empreiteira || 'Wondercom').trim();
          const eqNif = String(raw.equipa || '').replace(/\D/g, '');
          const localStr = String(raw.local || '—').trim() || '—';
          const fonteHora = String(raw.fonteHora || 'Excel Admin');
          const motivoStr = String(raw.motivo || '');

          const props = {
            ID: title(woId), Data: txt(dataStr), EnviadoEm: txt(enviadoEm), FonteHora: sel(fonteHora),
            Empreiteira: sel(empStr), EquipaNIF: txt(eqNif), Local: txt(localStr), Tipo: sel(tipo),
            Estado: sel(estado), Motivo: txt(motivoStr), Pontos: num(pontosCalc), Validados: num(validadosCalc),
            Validada: chk(isVal), UsouEquip: chk(false), Pendencia: chk(false)
          };

          let targetPageId = raw.pageId || existingIdToPageId.get(woId) || '';
          if (targetPageId) {
            const j = await notionJson(`https://api.notion.com/v1/pages/${targetPageId}`, {
              method: 'PATCH', headers, body: JSON.stringify({ properties: props })
            });
            targetPageId = j.id;
          } else {
            props.Justificativa = txt('');
            props.AnexoNome = txt('');
            const j = await notionJson('https://api.notion.com/v1/pages', {
              method: 'POST', headers, body: JSON.stringify({ parent: { database_id: DB_WOS }, properties: props })
            });
            targetPageId = j.id;
            existingIdToPageId.set(woId, targetPageId);
          }

          return {
            pageId: targetPageId, id: woId, data: dataStr, enviadoEm, fonteHora, empreiteira: empStr,
            equipa: eqNif, registadoPor: eqNif, local: localStr, tipo, estado, motivo: motivoStr,
            pontos: pontosCalc, validados: validadosCalc, validada: isVal, usouEquip: false,
            pendencia: false, justificativa: '', anexoNome: '', equip: []
          };
        }));
        saved.push(...chunkRes);
      }

      return res.status(200).json({ ok: true, saved });
    }

    if (action === 'batchValidateWos') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem validar WOs.' });
      const closedMap = await getClosedAutosMap();

      let workItems = [];
      if (Array.isArray(body.items) && body.items.length) {
        workItems = body.items;
      } else if (Array.isArray(body.ids)) {
        workItems = body.ids.map(rawId => ({ id: String(rawId || '').trim().toUpperCase(), validate: true }));
      }

      const CONC = 4;
      let updatedCount = 0;
      for (let i = 0; i < workItems.length; i += CONC) {
        const slice = workItems.slice(i, i + CONC);
        await Promise.all(slice.map(async (it) => {
          const id = String(it.id || '').trim().toUpperCase();
          if (!id) return;
          let pageId = it.pageId || '';
          let ym = it.data ? String(it.data).slice(0, 7) : '';
          let emp = it.empreiteira || '';
          let pts = typeof it.pontos === 'number' ? it.pontos : null;

          if (!pageId || !ym || pts === null) {
            const existing = await queryAll(DB_WOS, { property: 'ID', title: { equals: id } });
            if (!existing.length) return;
            pageId = existing[0].id;
            const pr = existing[0].properties;
            ym = getTxt(pr.Data).slice(0, 7);
            emp = getSel(pr.Empreiteira);
            pts = getNum(pr.Pontos);
          }

          if (closedMap[`${ym}|${emp}`]) return;

          const shouldValidate = it.validate !== false;
          const patchProps = shouldValidate
            ? { Validada: chk(true), Validados: num(pts), Pendencia: chk(false) }
            : { Validada: chk(false), Validados: num(0) };

          if (shouldValidate && it.forceConcluida) {
            patchProps.Estado = sel('concluida');
            patchProps.Motivo = txt('');
          }
          if (!shouldValidate && typeof it.motivo === 'string') {
            patchProps.Motivo = txt(it.motivo);
          }

          await notionJson(`https://api.notion.com/v1/pages/${pageId}`, {
            method: 'PATCH', headers, body: JSON.stringify({ properties: patchProps })
          });
          updatedCount++;
        }));
      }

      return res.status(200).json({ ok: true, updatedCount });
    }

    return res.status(400).json({ error: 'Ação inválida.' });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Erro interno no servidor Notion.' });
  }
};
