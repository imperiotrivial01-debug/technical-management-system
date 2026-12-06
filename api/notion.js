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
    sup_add: 15.0,
    improdutiva: 0
  },
  bonusHorarioEmValor: false,
  custosMensais: {},
  despesasEquipas: {},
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
  }
};

function normalizeGlobalCfg(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const vp = r.valoresPadrao && typeof r.valoresPadrao === 'object' ? r.valoresPadrao : {};
  const m = r.metas && typeof r.metas === 'object' ? r.metas : {};
  const numOr = (v, def) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : def;
  };
  const custosMensais = {};
  if (r.custosMensais && typeof r.custosMensais === 'object') {
    Object.keys(r.custosMensais).slice(0, 60).forEach(ym => {
      if (!/^\d{4}-\d{2}$/.test(ym)) return;
      const c = r.custosMensais[ym] || {};
      custosMensais[ym] = {
        combustivel: numOr(c.combustivel, 0),
        frota: numOr(c.frota, 0),
        renda: numOr(c.renda, 0),
        outros: numOr(c.outros, 0),
        nota: String(c.nota || '').slice(0, 140)
      };
    });
  }
  const despesasEquipas = {};
  if (r.despesasEquipas && typeof r.despesasEquipas === 'object') {
    Object.keys(r.despesasEquipas).slice(0, 60).forEach(ym => {
      if (!/^\d{4}-\d{2}$/.test(ym)) return;
      const byNif = r.despesasEquipas[ym];
      if (!byNif || typeof byNif !== 'object') return;
      despesasEquipas[ym] = {};
      Object.keys(byNif).slice(0, 80).forEach(nif => {
        const d = byNif[nif] || {};
        const extras = Array.isArray(d.extras)
          ? d.extras.slice(0, 25).map(ex => ({
              desc: String((ex && ex.desc) || 'Despesa').trim().slice(0, 60),
              valor: numOr(ex && ex.valor, 0),
              descontaEquipa: Boolean(ex && ex.descontaEquipa)
            })).filter(ex => ex.valor > 0)
          : [];
        despesasEquipas[ym][nif] = {
          combustivel: numOr(d.combustivel, 0),
          segSocial: numOr(d.segSocial, 0),
          vales: numOr(d.vales, 0),
          extras,
          nota: String(d.nota || '').slice(0, 140)
        };
      });
    });
  }
  return {
    valoresPadrao: {
      inst_padrao: numOr(vp.inst_padrao, DEFAULT_GLOBAL_CFG.valoresPadrao.inst_padrao),
      troca_drop: numOr(vp.troca_drop, DEFAULT_GLOBAL_CFG.valoresPadrao.troca_drop),
      inst_1p: numOr(vp.inst_1p, DEFAULT_GLOBAL_CFG.valoresPadrao.inst_1p),
      sup_add: numOr(vp.sup_add, DEFAULT_GLOBAL_CFG.valoresPadrao.sup_add),
      improdutiva: numOr(vp.improdutiva, 0)
    },
    bonusHorarioEmValor: Boolean(r.bonusHorarioEmValor),
    custosMensais,
    despesasEquipas,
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
    }
  };
}

function normalizeTeamCfg(raw, globalCfg) {
  const g = globalCfg || DEFAULT_GLOBAL_CFG;
  const r = raw && typeof raw === 'object' ? raw : {};
  const v = r.valores && typeof r.valores === 'object' ? r.valores : {};
  const ap = r.autoParams && typeof r.autoParams === 'object' ? r.autoParams : {};
  const numOr = (val, def) => {
    const n = Number(val);
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : def;
  };
  const aliases = Array.isArray(r.aliases)
    ? Array.from(new Set(r.aliases.map(x => String(x || '').trim()).filter(Boolean))).slice(0, 20)
    : [];
  const codigosRegras = {};
  if (r.codigosRegras && typeof r.codigosRegras === 'object') {
    Object.keys(r.codigosRegras).slice(0, 80).forEach(k => {
      const val = r.codigosRegras[k];
      if (Array.isArray(val) && val.length >= 2) {
        const mode = val[0] === 'F' || val[0] === 'E' || val[0] === 'I' ? val[0] : 'F';
        const amt = Number(val[1]);
        codigosRegras[k] = [mode, Number.isFinite(amt) ? Math.round(amt * 100) / 100 : 0];
      }
    });
  }
  const despesasPct = Array.isArray(r.despesasPct)
    ? r.despesasPct.slice(0, 15).map(x => ({
        desc: String((x && x.desc) || 'Encargo %').trim().slice(0, 50),
        pct: Math.min(100, numOr(x && x.pct, 0)),
        base: (x && x.base === 'empreiteira') ? 'empreiteira' : 'equipa',
        impact: (x && x.impact === 'equipa') ? 'equipa' : 'empresa'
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
      sup_add: numOr(v.sup_add, g.valoresPadrao.sup_add),
      improdutiva: numOr(v.improdutiva, (g.valoresPadrao && g.valoresPadrao.improdutiva) || 0)
    },
    acrescimoHorario: Boolean(r.acrescimoHorario !== undefined ? r.acrescimoHorario : false),
    pctAtivo: r.pctAtivo !== undefined ? Boolean(r.pctAtivo) : true,
    pontosAtivo: r.pontosAtivo !== undefined ? Boolean(r.pontosAtivo) : true,
    bonusValor: r.bonusValor !== undefined ? Boolean(r.bonusValor) : Boolean(g.bonusHorarioEmValor),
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

  const txt = s => {
    const str = String(s || '');
    if (!str) return { rich_text: [] };
    const chunks = [];
    for (let i = 0; i < str.length; i += 1800) {
      chunks.push({ text: { content: str.slice(i, i + 1800) } });
    }
    return { rich_text: chunks.slice(0, 95) };
  };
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

  async function queryAll(dbId, filter) {
    let results = [], cursor = undefined;
    do {
      const body = { page_size: 100 };
      if (filter) body.filter = filter;
      if (cursor) body.start_cursor = cursor;
      const r = await notionFetch(`https://api.notion.com/v1/databases/${dbId}/query`, {
        method: 'POST', headers, body: JSON.stringify(body)
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || 'Erro ao consultar Notion');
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

  /* ---------- Gestão de Autos Fechados (DB_FECHOS_ID ou fallback DB_USERS) ---------- */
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
    const key = `${ym}|${empreiteira}`;
    if (DB_FECHOS) {
      const pages = await queryAll(DB_FECHOS, {
        and: [
          { property: 'ID', title: { equals: key } },
          { property: 'Fechado', checkbox: { equals: true } }
        ]
      });
      return pages.length > 0;
    }
    const pages = await queryAll(DB_USERS, {
      and: [
        { property: 'Perfil', select: { equals: 'config_auto' } },
        { property: 'NIF', rich_text: { equals: key } },
        { property: 'Ativo', checkbox: { equals: true } }
      ]
    });
    return pages.length > 0;
  }

  async function getUserByNif(nif) {
    const cleanNif = String(nif || '').replace(/\D/g, '');
    if (!/^\d{9}$/.test(cleanNif)) return null;
    let pages = await queryAll(DB_USERS, { property: 'NIF', rich_text: { equals: cleanNif } });
    if (!pages.length) {
      pages = await queryAll(DB_USERS, { property: 'NIF', rich_text: { contains: cleanNif } });
    }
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

    /* ---------- 1. AÇÕES PÚBLICAS DE AUTENTICAÇÃO ---------- */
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

      const r = await notionFetch(`https://api.notion.com/v1/pages/${u.pageId}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ properties: { Salt: txt(packedSalt), Hash: txt(hash) } })
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message);

      clearAttempts(rlKey);
      u.hash = hash;
      u.salt = saltHex;
      const token = signToken(
        { nif: u.nif, papel: u.papel, exp: Date.now() + 30 * 24 * 60 * 60 * 1000 },
        AUTH_SECRET
      );
      return res.status(200).json({ ok: true, token, user: sanitizeUser(u, DEFAULT_GLOBAL_CFG) });
    }

    /* ---------- 2. VERIFICAÇÃO OBRIGATÓRIA DE SESSÃO (BEARER TOKEN) ---------- */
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

    /* ---------- Helpers Atómicos para CFG-GLOBAL (Nunca perde autos, libertações ou despesas) ---------- */
    function sanitizeAutoEntry(it) {
      const nif = String((it && it.nif) || '').replace(/\D/g, '');
      if (!nif) return null;
      const servicosDet = Array.isArray(it.servicosDet) ? it.servicosDet.map(sv => ({
        cod: String(sv.cod || ''),
        desc: String(sv.desc || ''),
        qtd: Number(sv.qtd || 0),
        unit: Number(sv.unit || 0),
        total: Number(sv.total || 0),
        empTotal: Number(sv.empTotal || 0),
        wos: Array.isArray(sv.wos) ? sv.wos.slice(0, 35) : []
      })) : [];
      const bonificacoes = Array.isArray(it.bonificacoes) ? it.bonificacoes.map(b => ({
        cod: String(b.cod || ''),
        desc: String(b.desc || ''),
        valorOrig: Number(b.valorOrig != null ? b.valorOrig : b.valor || 0),
        valor: Number(b.valor || 0)
      })) : [];
      const penalizacoes = Array.isArray(it.penalizacoes) ? it.penalizacoes.map(p => ({
        cod: String(p.cod || ''),
        desc: String(p.desc || ''),
        valorOrig: Number(p.valorOrig != null ? p.valorOrig : p.valor || 0),
        valor: Number(p.valor || 0)
      })) : [];
      const totalServicos = Math.round(servicosDet.reduce((s, x) => s + Number(x.total || 0), 0) * 100) / 100;
      const totalBonif = Math.round(bonificacoes.reduce((s, x) => s + Math.abs(Number(x.valor || 0)), 0) * 100) / 100;
      const totalPenal = Math.round(penalizacoes.reduce((s, x) => s + Math.abs(Number(x.valor || 0)), 0) * 100) / 100;
      const totalEmp = Number(it.totalEmp) > 0
        ? Math.round(Number(it.totalEmp) * 100) / 100
        : Math.round(servicosDet.reduce((s, x) => s + Number(x.empTotal || 0), 0) * 100) / 100;
      return {
        nif,
        empreiteira: String(it.empreiteira || ''),
        wosUnicas: Number(it.wosUnicas || 0),
        totalEmp,
        salarioBaseMes: it.salarioBaseMes != null && Number.isFinite(Number(it.salarioBaseMes))
          ? Math.round(Number(it.salarioBaseMes) * 100) / 100
          : null,
        servicosDet,
        bonificacoes,
        penalizacoes,
        totalServicos,
        totalBonif,
        totalPenal
      };
    }

    async function loadCfgGlobalStore() {
      const existing = await queryAll(DB_USERS, { property: 'NIF', rich_text: { equals: 'CFG-GLOBAL' } });
      if (!existing.length) return { pageId: null, rawCfg: {} };
      let chosen = existing[0];
      for (const p of existing) {
        const parsedP = parseSaltAndCfg(getTxt(p.properties.Salt));
        if (parsedP.cfg && Object.keys(parsedP.cfg).length) {
          chosen = p;
          break;
        }
      }
      const parsed = parseSaltAndCfg(getTxt(chosen.properties.Salt));
      return { pageId: chosen.id, rawCfg: (parsed.cfg && typeof parsed.cfg === 'object') ? parsed.cfg : {} };
    }

    async function saveCfgGlobalStore(pageId, baseGlobalCfg, extraInternal) {
      const cleanGlobal = normalizeGlobalCfg(baseGlobalCfg);
      const nextObj = Object.assign({}, cleanGlobal);
      if (extraInternal._autoAjustes && Object.keys(extraInternal._autoAjustes).length) {
        nextObj._autoAjustes = extraInternal._autoAjustes;
      }
      if (extraInternal._autosLiberados && Object.keys(extraInternal._autosLiberados).length) {
        nextObj._autosLiberados = extraInternal._autosLiberados;
      }
      if (extraInternal._finEmpresa && Object.keys(extraInternal._finEmpresa).length) {
        nextObj._finEmpresa = extraInternal._finEmpresa;
      }
      const packed = packSaltAndCfg('', nextObj);
      if (pageId) {
        const r = await notionFetch(`https://api.notion.com/v1/pages/${pageId}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify({ properties: { Salt: txt(packed), Ativo: chk(false) } })
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.message || 'Erro ao guardar CFG-GLOBAL no Notion.');
        return cleanGlobal;
      }
      const r = await notionFetch('https://api.notion.com/v1/pages', {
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
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || 'Erro ao criar CFG-GLOBAL no Notion.');
      return cleanGlobal;
    }

    /* ---------- 3. AÇÕES AUTENTICADAS ---------- */
    if (action === 'bootstrap') {
      const [uPages, wPages, ePages, fechados] = await Promise.all([
        queryAll(DB_USERS),
        isAdmin ? queryAll(DB_WOS) : queryAll(DB_WOS, { property: 'EquipaNIF', rich_text: { equals: currentUser.nif } }),
        queryAll(DB_EQUIP),
        getClosedAutosMap().catch(() => ({}))
      ]);

      let rawCfgObj = {};
      const realUserPages = [];
      uPages.forEach(p => {
        const pr = p.properties;
        const nifVal = getTxt(pr.NIF);
        const perfilVal = getSel(pr.Perfil);
        if (nifVal === 'CFG-GLOBAL') {
          const parsedG = parseSaltAndCfg(getTxt(pr.Salt));
          if (parsedG.cfg && typeof parsedG.cfg === 'object' && Object.keys(parsedG.cfg).length >= Object.keys(rawCfgObj).length) {
            rawCfgObj = parsedG.cfg;
          }
          return;
        }
        if (perfilVal === 'config_auto') return;
        if (!/^\d{9}$/.test(nifVal)) return;
        realUserPages.push(p);
      });

      const globalCfg = normalizeGlobalCfg(rawCfgObj);
      const rawAutoAjustes = (rawCfgObj._autoAjustes && typeof rawCfgObj._autoAjustes === 'object') ? rawCfgObj._autoAjustes : {};
      const rawAutosLiberados = (rawCfgObj._autosLiberados && typeof rawCfgObj._autosLiberados === 'object') ? rawCfgObj._autosLiberados : {};
      const rawFinEmpresa = (rawCfgObj._finEmpresa && typeof rawCfgObj._finEmpresa === 'object') ? rawCfgObj._finEmpresa : {};

      const sanitizeUserForRole = (u) => {
        const s = sanitizeUser(u, globalCfg);
        if (!isAdmin && s.teamCfg && Array.isArray(s.teamCfg.despesasPct)) {
          // Ocultar encargos internos da empresa/empreiteira do perfil enviado ao técnico
          s.teamCfg.despesasPct = s.teamCfg.despesasPct.filter(d => d.impact === 'equipa' && d.base === 'equipa');
        }
        return s;
      };

      const users = isAdmin
        ? realUserPages.map(p => {
            const pr = p.properties;
            const parsed = parseSaltAndCfg(getTxt(pr.Salt));
            return sanitizeUser({
              pageId: p.id,
              nome: getTitle(pr.Nome),
              nif: getTxt(pr.NIF),
              papel: getSel(pr.Perfil) || 'tecnico',
              empreiteira: getSel(pr.Empreiteira),
              zona: getTxt(pr.Zona),
              ativo: getChk(pr.Ativo),
              teamCfg: parsed.cfg,
              hash: getTxt(pr.Hash)
            }, globalCfg);
          })
        : [sanitizeUserForRole(currentUser)];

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

      let autoAjustesForClient = {};
      let autosLiberadosForClient = {};
      let globalCfgForClient = globalCfg;

      if (isAdmin) {
        autoAjustesForClient = rawAutoAjustes;
        autosLiberadosForClient = rawAutosLiberados;
      } else {
        Object.keys(rawAutosLiberados).forEach(k => {
          const [, nif] = k.split('|');
          if (nif === currentUser.nif && rawAutosLiberados[k]) {
            autosLiberadosForClient[k] = true;
          }
        });
        Object.keys(rawAutoAjustes).forEach(k => {
          const [, nif] = k.split('|');
          if (nif === currentUser.nif && rawAutosLiberados[k]) {
            const src = rawAutoAjustes[k] || {};
            autoAjustesForClient[k] = {
              nif: src.nif,
              wosUnicas: src.wosUnicas || 0,
              salarioBaseMes: src.salarioBaseMes != null ? src.salarioBaseMes : null,
              servicosDet: Array.isArray(src.servicosDet) ? src.servicosDet.map(sv => ({
                cod: sv.cod, desc: sv.desc, qtd: sv.qtd, unit: sv.unit, total: sv.total, wos: sv.wos || []
              })) : [],
              bonificacoes: Array.isArray(src.bonificacoes) ? src.bonificacoes.map(b => ({
                cod: b.cod, desc: b.desc, valor: b.valor
              })) : [],
              penalizacoes: Array.isArray(src.penalizacoes) ? src.penalizacoes.map(p => ({
                cod: p.cod, desc: p.desc, valor: p.valor
              })) : [],
              totalServicos: src.totalServicos || 0,
              totalBonif: src.totalBonif || 0,
              totalPenal: src.totalPenal || 0
            };
          }
        });
        // Enviar ao técnico apenas vales/adiantamentos da sua própria equipa nos meses já liberados (zero custos internos da empresa)
        const despTecOnly = {};
        if (globalCfg.despesasEquipas && typeof globalCfg.despesasEquipas === 'object') {
          Object.keys(globalCfg.despesasEquipas).forEach(ym => {
            if (!autosLiberadosForClient[`${ym}|${currentUser.nif}`]) return;
            const d = globalCfg.despesasEquipas[ym] && globalCfg.despesasEquipas[ym][currentUser.nif];
            if (d) {
              despTecOnly[ym] = {
                [currentUser.nif]: {
                  combustivel: 0,
                  segSocial: 0,
                  vales: Number(d.vales || 0),
                  extras: Array.isArray(d.extras) ? d.extras.filter(x => x.descontaEquipa) : [],
                  nota: ''
                }
              };
            }
          });
        }
        globalCfgForClient = Object.assign({}, globalCfg, {
          custosMensais: {},
          despesasEquipas: despTecOnly
        });
      }

      return res.status(200).json({
        ok: true,
        me: sanitizeUserForRole(currentUser),
        users,
        wos,
        fechados,
        autoAjustes: autoAjustesForClient,
        autosLiberados: autosLiberadosForClient,
        finEmpresa: isAdmin ? rawFinEmpresa : {},
        globalCfg: globalCfgForClient
      });
    }

    if (action === 'saveGlobalConfig') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem alterar parâmetros globais.' });
      const { pageId, rawCfg } = await loadCfgGlobalStore();
      const cleanGlobal = await saveCfgGlobalStore(pageId, body.globalCfg, {
        _autoAjustes: rawCfg._autoAjustes,
        _autosLiberados: rawCfg._autosLiberados,
        _finEmpresa: rawCfg._finEmpresa
      });
      return res.status(200).json({ ok: true, globalCfg: cleanGlobal });
    }

    if (action === 'saveAutoAjustes') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem guardar autos das equipas.' });
      const ym = String(body.ym || '').trim();
      const items = Array.isArray(body.items) ? body.items : [];
      if (!/^\d{4}-\d{2}$/.test(ym)) {
        return res.status(400).json({ error: 'Mês inválido.' });
      }
      const { pageId, rawCfg } = await loadCfgGlobalStore();
      const autoMap = (rawCfg._autoAjustes && typeof rawCfg._autoAjustes === 'object')
        ? Object.assign({}, rawCfg._autoAjustes)
        : {};
      const savedMap = {};
      items.forEach(it => {
        const entry = sanitizeAutoEntry(it);
        if (!entry) return;
        const k = `${ym}|${entry.nif}`;
        autoMap[k] = entry;
        savedMap[k] = entry;
      });
      await saveCfgGlobalStore(pageId, rawCfg, {
        _autoAjustes: autoMap,
        _autosLiberados: rawCfg._autosLiberados,
        _finEmpresa: rawCfg._finEmpresa
      });
      return res.status(200).json({ ok: true, savedMap });
    }

    if (action === 'toggleAutoRelease') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem libertar autos para as equipas.' });
      const ym = String(body.ym || '').trim();
      const nif = String(body.nif || '').replace(/\D/g, '');
      const released = Boolean(body.released);
      if (!/^\d{4}-\d{2}$/.test(ym) || !/^\d{9}$/.test(nif)) {
        return res.status(400).json({ error: 'Mês ou NIF inválidos.' });
      }
      const { pageId, rawCfg } = await loadCfgGlobalStore();
      const autoMap = (rawCfg._autoAjustes && typeof rawCfg._autoAjustes === 'object')
        ? Object.assign({}, rawCfg._autoAjustes)
        : {};
      const libMap = (rawCfg._autosLiberados && typeof rawCfg._autosLiberados === 'object')
        ? Object.assign({}, rawCfg._autosLiberados)
        : {};
      const key = `${ym}|${nif}`;
      let savedEntry = null;
      if (body.autoItem && typeof body.autoItem === 'object') {
        const entry = sanitizeAutoEntry(Object.assign({}, body.autoItem, { nif }));
        if (entry) {
          autoMap[key] = entry;
          savedEntry = entry;
        }
      }
      if (released) libMap[key] = true;
      else delete libMap[key];

      await saveCfgGlobalStore(pageId, rawCfg, {
        _autoAjustes: autoMap,
        _autosLiberados: libMap,
        _finEmpresa: rawCfg._finEmpresa
      });
      return res.status(200).json({ ok: true, key, released, autosLiberados: libMap, savedEntry });
    }

    if (action === 'saveFinEmpresa') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem gerir encargos da empresa.' });
      const ym = String(body.ym || '').trim();
      const items = Array.isArray(body.items) ? body.items : [];
      if (!/^\d{4}-\d{2}$/.test(ym)) return res.status(400).json({ error: 'Mês inválido.' });
      const { pageId, rawCfg } = await loadCfgGlobalStore();
      const finMap = (rawCfg._finEmpresa && typeof rawCfg._finEmpresa === 'object')
        ? Object.assign({}, rawCfg._finEmpresa)
        : {};
      finMap[ym] = items.map(it => ({
        id: String(it.id || ('F' + Date.now())),
        data: String(it.data || (ym + '-01')),
        categoria: String(it.categoria || 'Despesas Aleatórias'),
        desc: String(it.desc || ''),
        valor: Math.round(Number(it.valor || 0) * 100) / 100,
        recorrente: Boolean(it.recorrente)
      }));
      await saveCfgGlobalStore(pageId, rawCfg, {
        _autoAjustes: rawCfg._autoAjustes,
        _autosLiberados: rawCfg._autosLiberados,
        _finEmpresa: finMap
      });
      return res.status(200).json({ ok: true, items: finMap[ym] });
    }

    if (action === 'clearTeamMonth') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem excluir registos de equipas.' });
      const ym = String(body.ym || '').trim();
      const nif = String(body.nif || '').replace(/\D/g, '');
      const emp = String(body.empreiteira || '').trim();
      const clearAjuste = Boolean(body.clearAjuste);
      if (!/^\d{4}-\d{2}$/.test(ym) || !/^\d{9}$/.test(nif)) {
        return res.status(400).json({ error: 'Mês ou NIF inválidos.' });
      }
      if (emp && await isAutoClosed(ym, emp)) {
        return res.status(403).json({ error: `O auto de ${ym} (${emp}) está fechado.` });
      }

      let archivedWos = 0;
      const archivedPageIds = [];
      let remainingWos = false;
      if (body.clearWos !== false) {
        const wPages = await queryAll(DB_WOS, { property: 'EquipaNIF', rich_text: { equals: nif } });
        const targets = wPages.filter(p => getTxt(p.properties.Data).startsWith(ym));
        const batch = targets.slice(0, 12);
        remainingWos = targets.length > batch.length;
        for (const p of batch) {
          const r = await notionFetch(`https://api.notion.com/v1/pages/${p.id}`, {
            method: 'PATCH', headers, body: JSON.stringify({ archived: true })
          });
          if (r.ok) {
            archivedWos++;
            archivedPageIds.push(p.id);
          }
        }
      }

      let clearedAjuste = false;
      if (clearAjuste) {
        const { pageId, rawCfg } = await loadCfgGlobalStore();
        if (pageId) {
          const autoMap = Object.assign({}, rawCfg._autoAjustes || {});
          const libMap = Object.assign({}, rawCfg._autosLiberados || {});
          const k = `${ym}|${nif}`;
          delete autoMap[k];
          delete libMap[k];
          await saveCfgGlobalStore(pageId, rawCfg, {
            _autoAjustes: autoMap,
            _autosLiberados: libMap,
            _finEmpresa: rawCfg._finEmpresa
          });
          clearedAjuste = true;
        }
      }

      return res.status(200).json({ ok: true, archivedWos, archivedPageIds, remainingWos, clearedAjuste });
    }

    if (action === 'dedupeWos') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem limpar duplicadas.' });
      const ym = String(body.ym || '').trim();
      const allPages = await queryAll(DB_WOS);
      const byIdMap = new Map();
      allPages.forEach(p => {
        const dStr = getTxt(p.properties.Data);
        if (ym && !dStr.startsWith(ym)) return;
        const wid = getTitle(p.properties.ID).trim().toUpperCase();
        if (!wid) return;
        if (!byIdMap.has(wid)) byIdMap.set(wid, []);
        byIdMap.get(wid).push(p);
      });
      const toArchive = [];
      let remainingDuplicates = 0;
      byIdMap.forEach(list => {
        if (list.length <= 1) return;
        list.sort((a, b) => {
          const va = getChk(a.properties.Validada) ? 1 : 0;
          const vb = getChk(b.properties.Validada) ? 1 : 0;
          if (vb !== va) return vb - va;
          return (b.last_edited_time || '').localeCompare(a.last_edited_time || '');
        });
        list.slice(1).forEach(dupPage => {
          if (toArchive.length < 15) toArchive.push(dupPage);
          else remainingDuplicates++;
        });
      });
      const archivedPageIds = [];
      for (const p of toArchive) {
        const r = await notionFetch(`https://api.notion.com/v1/pages/${p.id}`, {
          method: 'PATCH', headers, body: JSON.stringify({ archived: true })
        });
        if (r.ok) archivedPageIds.push(p.id);
      }
      return res.status(200).json({ ok: true, archivedCount: archivedPageIds.length, archivedPageIds, remainingDuplicates });
    }

    if (action === 'purgeOldWos') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem arquivar WOs antigas.' });
      const months = Math.max(1, Math.min(24, Number(body.months || 5)));
      const nowLisbonYm = getLisbonTimestamp().ts.slice(0, 7);
      const [ny, nm] = nowLisbonYm.split('-').map(Number);
      const cutDt = new Date(Date.UTC(ny, nm - 1 - months, 1));
      const cutoffYm = `${cutDt.getUTCFullYear()}-${String(cutDt.getUTCMonth() + 1).padStart(2, '0')}`;
      const allPages = await queryAll(DB_WOS);
      const oldPages = allPages.filter(p => {
        const dStr = getTxt(p.properties.Data);
        return dStr && dStr.slice(0, 7) < cutoffYm;
      });
      const batch = oldPages.slice(0, 15);
      const archivedPageIds = [];
      for (const p of batch) {
        const r = await notionFetch(`https://api.notion.com/v1/pages/${p.id}`, {
          method: 'PATCH', headers, body: JSON.stringify({ archived: true })
        });
        if (r.ok) archivedPageIds.push(p.id);
      }
      const remainingOldCount = Math.max(0, oldPages.length - batch.length);
      return res.status(200).json({ ok: true, cutoffYm, archivedCount: archivedPageIds.length, archivedPageIds, remainingOldCount });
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

      const r = await notionFetch(`https://api.notion.com/v1/pages/${page.id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ properties: props })
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message);

      return res.status(200).json({ ok: true, teamCfg: cleanTeam, empreiteira: body.empreiteira !== undefined ? String(body.empreiteira || '') : undefined, zona: body.zona !== undefined ? String(body.zona || '') : undefined });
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
          const r = await notionFetch(`https://api.notion.com/v1/pages/${existing[0].id}`, {
            method: 'PATCH',
            headers,
            body: JSON.stringify({
              properties: {
                'Mês': txt(ym),
                Empreiteira: sel(emp),
                Fechado: chk(close)
              }
            })
          });
          const j = await r.json();
          if (!r.ok) throw new Error(j.message);
        } else if (close) {
          const r = await notionFetch('https://api.notion.com/v1/pages', {
            method: 'POST',
            headers,
            body: JSON.stringify({
              parent: { database_id: DB_FECHOS },
              properties: {
                ID: title(key),
                'Mês': txt(ym),
                Empreiteira: sel(emp),
                Fechado: chk(true)
              }
            })
          });
          const j = await r.json();
          if (!r.ok) throw new Error(j.message);
        }
        return res.status(200).json({ ok: true, closed: close });
      }

      const existing = await queryAll(DB_USERS, {
        and: [
          { property: 'Perfil', select: { equals: 'config_auto' } },
          { property: 'NIF', rich_text: { equals: key } }
        ]
      });
      if (existing.length) {
        await notionFetch(`https://api.notion.com/v1/pages/${existing[0].id}`, {
          method: 'PATCH', headers, body: JSON.stringify({ properties: { Ativo: chk(close) } })
        });
      } else if (close) {
        await notionFetch('https://api.notion.com/v1/pages', {
          method: 'POST', headers, body: JSON.stringify({
            parent: { database_id: DB_USERS },
            properties: {
              Nome: title(`Auto Fechado ${key}`),
              NIF: txt(key),
              Perfil: sel('config_auto'),
              Ativo: chk(true)
            }
          })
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
        const r = await notionFetch(`https://api.notion.com/v1/pages/${existing[0].id}`, {
          method: 'PATCH', headers, body: JSON.stringify({ properties: props })
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.message);
        return res.status(200).json({ ok: true, pageId: j.id, teamCfg: normalizeTeamCfg(finalCfg, DEFAULT_GLOBAL_CFG) });
      } else {
        const initCfg = u.papel === 'tecnico' ? normalizeTeamCfg(u.teamCfg || null, DEFAULT_GLOBAL_CFG) : null;
        props.Salt = txt(packSaltAndCfg('', initCfg));
        props.Hash = txt('');
        const r = await notionFetch('https://api.notion.com/v1/pages', {
          method: 'POST', headers, body: JSON.stringify({ parent: { database_id: DB_USERS }, properties: props })
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.message);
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
        const r = await notionFetch(`https://api.notion.com/v1/pages/${page.id}`, {
          method: 'PATCH', headers, body: JSON.stringify({ archived: true })
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.message);
      }
      return res.status(200).json({ ok: true });
    }

    if (action === 'saveWo') {
      const w = body.wo || {};
      const woId = String(w.id || '').trim().toUpperCase().replace(/[\s/]+/g, '-');
      if (!/^[A-Z0-9._-]{3,32}$/.test(woId)) {
        return res.status(400).json({ error: 'Número de WO inválido (use 3 a 32 letras/números).' });
      }

      const existing = await queryAll(DB_WOS, { property: 'ID', title: { equals: woId } });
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
            and: [
              { property: 'Serial', title: { equals: serial } },
              { property: 'Movimento', select: { equals: mov } }
            ]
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

        if (await isAutoClosed(ymCheck, empTec)) {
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
              Motivo: txt(estado === 'insucesso' ? w.motivo : ''),
              Pontos: num(pontosCalc),
              Validados: num(0),
              Validada: chk(false),
              UsouEquip: chk(Boolean(w.usouEquip)),
              Pendencia: chk(isOfflineQueued)
            };
            if (isOfflineQueued) {
              props.Motivo = txt((estado === 'insucesso' ? w.motivo + ' · ' : '') + 'Enviada em modo offline (rever hora do telemóvel)');
            }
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
              ? w.evidencias.map(x => String(x && x.name || 'Evidencia.jpg').trim()).filter(Boolean).join(', ')
              : '')
          };
        }
      } else {
        const tipo = TIPOS_SERVER[w.tipo] ? w.tipo : 'inst_padrao';
        const enviadoEm = w.enviadoEm || `${w.data || serverTime.ts.slice(0, 10)}T10:00`;
        const ymAdmin = (w.data || enviadoEm.slice(0, 10)).slice(0, 7);
        if (await isAutoClosed(ymAdmin, w.empreiteira)) {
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
        const r = await notionFetch(`https://api.notion.com/v1/pages/${existing[0].id}`, {
          method: 'PATCH', headers, body: JSON.stringify({ properties: props })
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.message);
        pageId = j.id;
      } else {
        const r = await notionFetch('https://api.notion.com/v1/pages', {
          method: 'POST', headers, body: JSON.stringify({ parent: { database_id: DB_WOS }, properties: props })
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.message);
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
            await notionFetch('https://api.notion.com/v1/pages', {
              method: 'POST', headers, body: JSON.stringify({
                parent: { database_id: DB_EQUIP },
                properties: {
                  Serial: title(serial),
                  WO: txt(woId),
                  Movimento: sel(mov),
                  Tipo: sel(eq.tipo || 'ONT'),
                  Leitura: sel(eq.leitura || 'manual'),
                  Timestamp: txt(tsEquip),
                  FotoOk: chk(Boolean(eq.fotoOk))
                }
              })
            });
          }
        }
      }

      if (pageId && Array.isArray(w.evidencias) && w.evidencias.length) {
        const nomesEvid = w.evidencias
          .map(x => String((x && x.name) || 'Evidencia.jpg').trim())
          .filter(Boolean)
          .slice(0, 12);
        if (nomesEvid.length) {
          try {
            await notionFetch(`https://api.notion.com/v1/blocks/${pageId}/children`, {
              method: 'PATCH',
              headers,
              body: JSON.stringify({
                children: [
                  {
                    object: 'block',
                    type: 'callout',
                    callout: {
                      rich_text: [
                        {
                          type: 'text',
                          text: {
                            content: `Evidências registadas (${nomesEvid.length}) em ${tsEquip}: ${nomesEvid.join(', ')}`
                          }
                        }
                      ],
                      icon: { type: 'emoji', emoji: '📷' }
                    }
                  }
                ]
              })
            });
          } catch {}
        }
      }

      if (pageId && typeof w.anexoDataUrl === 'string' && w.anexoDataUrl.startsWith('data:')) {
        const rawDataUrl = w.anexoDataUrl.slice(0, 75000);
        const chunks = [];
        for (let i = 0; i < rawDataUrl.length; i += 1900) {
          chunks.push({
            object: 'block',
            type: 'code',
            code: {
              language: 'plain text',
              rich_text: [{ type: 'text', text: { content: rawDataUrl.slice(i, i + 1900) } }]
            }
          });
        }
        try {
          await notionFetch(`https://api.notion.com/v1/blocks/${pageId}/children`, {
            method: 'PATCH',
            headers,
            body: JSON.stringify({ children: chunks.slice(0, 42) })
          });
        } catch {}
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
      if (!isAdmin) {
        return res.status(403).json({ error: 'Apenas administradores podem lançar autos anteriores em Excel.' });
      }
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

      // Carregar páginas existentes da DB_WOS numa única consulta para poupar pedidos à API do Notion
      const allWosPages = await queryAll(DB_WOS);
      const existingIdToPageId = new Map();
      allWosPages.forEach(p => {
        const wid = getTitle(p.properties.ID).trim().toUpperCase();
        if (wid && !existingIdToPageId.has(wid)) existingIdToPageId.set(wid, p.id);
      });

      // Processar de 2 em 2 com pequena pausa para respeitar o limite de pedidos/seg do Notion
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
            ? String(raw.enviadoEm).slice(0, 16)
            : `${dataStr}T${horaPart}`;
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
            ID: title(woId),
            Data: txt(dataStr),
            EnviadoEm: txt(enviadoEm),
            FonteHora: sel(fonteHora),
            Empreiteira: sel(empStr),
            EquipaNIF: txt(eqNif),
            Local: txt(localStr),
            Tipo: sel(tipo),
            Estado: sel(estado),
            Motivo: txt(motivoStr),
            Pontos: num(pontosCalc),
            Validados: num(validadosCalc),
            Validada: chk(isVal),
            UsouEquip: chk(false),
            Pendencia: chk(false)
          };

          let targetPageId = raw.pageId || existingIdToPageId.get(woId) || '';

          if (targetPageId) {
            const r = await notionFetch(`https://api.notion.com/v1/pages/${targetPageId}`, {
              method: 'PATCH', headers, body: JSON.stringify({ properties: props })
            });
            const j = await r.json();
            if (!r.ok) throw new Error(j.message || `Erro ao atualizar WO ${woId}`);
            targetPageId = j.id;
          } else {
            props.Justificativa = txt('');
            props.AnexoNome = txt('');
            const r = await notionFetch('https://api.notion.com/v1/pages', {
              method: 'POST', headers, body: JSON.stringify({ parent: { database_id: DB_WOS }, properties: props })
            });
            const j = await r.json();
            if (!r.ok) throw new Error(j.message || `Erro ao criar WO ${woId}`);
            targetPageId = j.id;
            existingIdToPageId.set(woId, targetPageId);
          }

          return {
            pageId: targetPageId,
            id: woId,
            data: dataStr,
            enviadoEm,
            fonteHora,
            empreiteira: empStr,
            equipa: eqNif,
            registadoPor: eqNif,
            local: localStr,
            tipo,
            estado,
            motivo: motivoStr,
            pontos: pontosCalc,
            validados: validadosCalc,
            validada: isVal,
            usouEquip: false,
            pendencia: false,
            justificativa: '',
            anexoNome: '',
            equip: []
          };
        }));
        saved.push(...chunkRes);
      }

      return res.status(200).json({ ok: true, saved });
    }

    if (action === 'batchValidateWos') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem validar WOs.' });
      const closedMap = await getClosedAutosMap();

      // Suporta formato rico body.items = [{ id, pageId, validate, pontos, data, empreiteira, motivo, forceConcluida }] ou formato simples body.ids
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
            ? {
                Validada: chk(true),
                Validados: num(pts),
                Pendencia: chk(false),
                ...(it.tipo && TIPOS_SERVER[it.tipo] ? { Tipo: sel(it.tipo) } : {})
              }
            : {
                Validada: chk(false),
                Validados: num(0),
                ...(it.pendencia !== undefined ? { Pendencia: chk(Boolean(it.pendencia)) } : {})
              };

          if (shouldValidate && it.forceConcluida) {
            patchProps.Estado = sel('concluida');
            patchProps.Motivo = txt('');
          }
          if (!shouldValidate && typeof it.motivo === 'string') {
            patchProps.Motivo = txt(it.motivo);
          }

          const r = await notionFetch(`https://api.notion.com/v1/pages/${pageId}`, {
            method: 'PATCH', headers, body: JSON.stringify({ properties: patchProps })
          });
          if (r.ok) updatedCount++;
        }));
      }

      return res.status(200).json({ ok: true, updatedCount });
    }

    if (action === 'getWoAttachment') {
      const pageId = String(body.pageId || req.query.pageId || '').trim();
      if (!pageId) return res.status(400).json({ error: 'pageId em falta.' });
      const rBlk = await notionFetch(`https://api.notion.com/v1/blocks/${pageId}/children?page_size=100`, {
        method: 'GET',
        headers
      });
      const jBlk = await rBlk.json();
      if (!rBlk.ok) throw new Error(jBlk.message || 'Erro ao ler blocos do Notion');
      let assembled = '';
      (jBlk.results || []).forEach(b => {
        if (b.type === 'code' && b.code && Array.isArray(b.code.rich_text)) {
          const piece = b.code.rich_text.map(x => x.plain_text || '').join('');
          if (assembled || piece.startsWith('data:')) assembled += piece;
        }
      });
      return res.status(200).json({ ok: true, dataUrl: assembled || '' });
    }

    return res.status(400).json({ error: 'Ação inválida.' });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Erro interno no servidor Notion.' });
  }
};
