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

function normalizeGlobalCfg(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const vp = r.valoresPadrao && typeof r.valoresPadrao === 'object' ? r.valoresPadrao : {};
  const m = r.metas && typeof r.metas === 'object' ? r.metas : {};
  const numOr = (v, def) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : def;
  };
  return {
    valoresPadrao: {
      inst_padrao: numOr(vp.inst_padrao, DEFAULT_GLOBAL_CFG.valoresPadrao.inst_padrao),
      troca_drop: numOr(vp.troca_drop, DEFAULT_GLOBAL_CFG.valoresPadrao.troca_drop),
      inst_1p: numOr(vp.inst_1p, DEFAULT_GLOBAL_CFG.valoresPadrao.inst_1p),
      sup_add: numOr(vp.sup_add, DEFAULT_GLOBAL_CFG.valoresPadrao.sup_add)
    },
    bonusHorarioEmValor: false,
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
    custosMensais: (function() {
      const cm = r.custosMensais && typeof r.custosMensais === 'object' ? r.custosMensais : {};
      const out = {};
      Object.keys(cm).filter(k => /^\d{4}-\d{2}$/.test(k)).sort().slice(-36).forEach(ym => {
        const c = cm[ym] && typeof cm[ym] === 'object' ? cm[ym] : {};
        out[ym] = {
          combustivel: numOr(c.combustivel, 0),
          frota: numOr(c.frota, 0),
          renda: numOr(c.renda, 0),
          outros: numOr(c.outros, 0),
          nota: String(c.nota || '').slice(0, 120)
        };
      });
      return out;
    })(),
    despesasEquipas: (function() {
      const de = r.despesasEquipas && typeof r.despesasEquipas === 'object' ? r.despesasEquipas : {};
      const out = {};
      Object.keys(de).filter(k => /^\d{4}-\d{2}$/.test(k)).sort().slice(-36).forEach(ym => {
        const byTeam = de[ym] && typeof de[ym] === 'object' ? de[ym] : {};
        out[ym] = {};
        Object.keys(byTeam).filter(nif => /^\d{9}$/.test(nif)).slice(0, 60).forEach(nif => {
          const d = byTeam[nif] && typeof byTeam[nif] === 'object' ? byTeam[nif] : {};
          const extras = Array.isArray(d.extras) ? d.extras.slice(0, 20).map(x => ({
            desc: String(x && x.desc || 'Despesa').trim().slice(0, 60),
            valor: numOr(x && x.valor, 0),
            descontaEquipa: Boolean(x && x.descontaEquipa)
          })).filter(x => x.valor > 0) : [];
          out[ym][nif] = {
            combustivel: numOr(d.combustivel, 0),
            segSocial: numOr(d.segSocial, 0),
            vales: numOr(d.vales, 0),
            extras,
            nota: String(d.nota || '').slice(0, 120)
          };
        });
      });
      return out;
    })()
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
  const aliasesRaw = Array.isArray(r.aliases) ? r.aliases : [];
  const aliases = Array.from(new Set(
    aliasesRaw.map(x => String(x || '').trim()).filter(Boolean)
  )).slice(0, 20);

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
    codigosRegras: (function() {
      const cr = r.codigosRegras && typeof r.codigosRegras === 'object' ? r.codigosRegras : {};
      const out = {};
      Object.keys(cr).slice(0, 45).forEach(k => {
        const key = String(k || '').trim().slice(0, 32);
        const val = cr[k];
        if (!key || !Array.isArray(val) || val.length < 2) return;
        const mode = val[0] === 'F' || val[0] === 'E' || val[0] === 'I' ? val[0] : 'F';
        const amount = Number(val[1]);
        out[key] = [mode, Number.isFinite(amount) ? Math.round(amount * 100) / 100 : 0];
      });
      return out;
    })(),
    despesasPct: (function() {
      const arr = Array.isArray(r.despesasPct) ? r.despesasPct : [];
      return arr.slice(0, 15).map(x => ({
        desc: String(x && x.desc || 'Encargo %').trim().slice(0, 50),
        pct: Math.min(100, numOr(x && x.pct, 0)),
        base: (x && x.base === 'empreiteira') ? 'empreiteira' : 'equipa',
        impact: (x && x.impact === 'equipa') ? 'equipa' : 'empresa'
      })).filter(x => x.pct > 0);
    })()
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
    for (let i = 0; i < str.length && chunks.length < 50; i += 1900) {
      chunks.push({ text: { content: str.slice(i, i + 1900) } });
    }
    return { rich_text: chunks };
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
    const pages = await queryAll(DB_USERS, { property: 'NIF', rich_text: { contains: '|' } });
    const map = {};
    pages.forEach(p => {
      const key = getTxt(p.properties.NIF);
      if (key && !key.startsWith('AJUSTE|') && getChk(p.properties.Ativo)) map[key] = true;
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
        { property: 'NIF', rich_text: { equals: key } },
        { property: 'Ativo', checkbox: { equals: true } }
      ]
    });
    return pages.length > 0;
  }

  async function getUserByNif(nif) {
    if (!/^\d{9}$/.test(String(nif || ''))) return null;
    const pages = await queryAll(DB_USERS, { property: 'NIF', rich_text: { equals: String(nif) } });
    if (!pages.length) return null;
    const p = pages[0];
    const pr = p.properties;
    const rawSalt = getTxt(pr.Salt);
    const parsed = parseSaltAndCfg(rawSalt);
    return {
      pageId: p.id,
      nome: getTitle(pr.Nome),
      nif: getTxt(pr.NIF),
      papel: getSel(pr.Perfil) || 'tecnico',
      empreiteira: getSel(pr.Empreiteira),
      zona: getTxt(pr.Zona),
      ativo: getChk(pr.Ativo),
      rawSalt,
      salt: parsed.saltHex,
      teamCfg: parsed.cfg,
      hash: getTxt(pr.Hash)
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
      if (!u || !u.ativo) {
        recordFailedAttempt(rlKey);
        return res.status(401).json({ error: 'NIF ou palavra-passe inválidos.' });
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

    /* ---------- 3. AÇÕES AUTENTICADAS ---------- */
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
        const perfilVal = getSel(pr.Perfil);
        if (nifVal === 'CFG-GLOBAL') {
          const parsedG = parseSaltAndCfg(getTxt(pr.Salt));
          if (parsedG.cfg) globalCfg = normalizeGlobalCfg(parsedG.cfg);
          return;
        }
        if (nifVal.startsWith('FINANCEIRO|')) {
          if (isAdmin) {
            const ymFin = nifVal.split('|')[1] || '';
            if (/^\d{4}-\d{2}$/.test(ymFin)) {
              const parsedF = parseSaltAndCfg(getTxt(pr.Salt));
              if (parsedF.cfg && Array.isArray(parsedF.cfg.items)) {
                finEmpresa[ymFin] = parsedF.cfg.items;
              }
            }
          }
          return;
        }
        if (nifVal.startsWith('AJUSTE|')) {
          const parts = nifVal.split('|');
          if (parts.length >= 3) {
            const ym = parts[1];
            const teamNif = parts[2];
            if (isAdmin || teamNif === currentUser.nif) {
              const parsedA = parseSaltAndCfg(getTxt(pr.Salt));
              if (parsedA.cfg) autoAjustes[`${ym}|${teamNif}`] = parsedA.cfg;
            }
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
              papel: getSel(pr.Perfil) || 'tecnico',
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

    if (action === 'saveAutoAjustes') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem guardar bonificações e penalizações.' });
      const ym = String(body.ym || '').trim();
      const items = Array.isArray(body.items) ? body.items : [];
      if (!/^\d{4}-\d{2}$/.test(ym) || !items.length) {
        return res.status(400).json({ error: 'Mês ou lista de ajustes inválidos.' });
      }

      const existingPages = await queryAll(DB_USERS, { property: 'NIF', rich_text: { starts_with: 'AJUSTE|' } });
      const keyToPageId = new Map();
      existingPages.forEach(p => {
        const k = getTxt(p.properties.NIF);
        if (k && k.startsWith('AJUSTE|')) keyToPageId.set(k, p.id);
      });

      const cleanList = (arr) => (Array.isArray(arr) ? arr : []).slice(0, 25).map(x => ({
        desc: String(x.desc || 'Ajuste').slice(0, 60),
        valorOrig: Math.round(Number(x.valorOrig || x.valor || 0) * 100) / 100,
        valor: Math.round(Number(x.valor || 0) * 100) / 100
      })).filter(x => x.valor !== 0 || x.valorOrig !== 0);

      let savedCount = 0;
      const savedMap = {};

      const cleanServ = (arr) => (Array.isArray(arr) ? arr : []).slice(0, 40).map(x => ({
        cod: String(x.cod || '').slice(0, 24),
        desc: String(x.desc || 'Serviço').slice(0, 80),
        qtd: Number(x.qtd || 0),
        unit: Math.round(Number(x.unit || 0) * 100) / 100,
        total: Math.round(Number(x.total || 0) * 100) / 100,
        empTotal: Math.round(Number(x.empTotal || 0) * 100) / 100,
        wos: Array.isArray(x.wos) ? x.wos.slice(0, 250).map(w => String(w || '').slice(0, 24)).filter(Boolean) : []
      })).filter(x => x.qtd > 0);

      for (const it of items) {
        const nif = String(it.nif || '').replace(/\D/g, '');
        if (!/^\d{9}$/.test(nif)) continue;
        const key = `AJUSTE|${ym}|${nif}`;
        const servicosDet = cleanServ(it.servicosDet);
        const bonificacoes = cleanList(it.bonificacoes);
        const penalizacoes = cleanList(it.penalizacoes);
        const totalServicos = Math.round(servicosDet.reduce((s, x) => s + Number(x.total || 0), 0) * 100) / 100;
        const totalBonif = Math.round(bonificacoes.reduce((s, x) => s + Math.abs(x.valor), 0) * 100) / 100;
        const totalPenal = Math.round(penalizacoes.reduce((s, x) => s + Math.abs(x.valor), 0) * 100) / 100;
        const totalEmp = Math.round(Number(it.totalEmp || 0) * 100) / 100;
        const wosUnicas = Number(it.wosUnicas || 0);
        const salarioBaseMes = it.salarioBaseMes != null ? Math.round(Number(it.salarioBaseMes || 0) * 100) / 100 : null;

        const payload = {
          empreiteira: String(it.empreiteira || '').slice(0, 40),
          wosUnicas,
          totalEmp,
          salarioBaseMes,
          servicosDet,
          bonificacoes,
          penalizacoes,
          totalServicos,
          totalBonif,
          totalPenal,
          updatedAt: new Date().toISOString().slice(0, 16)
        };

        const packed = packSaltAndCfg('', payload);
        const pageId = keyToPageId.get(key);

        if (pageId) {
          const r = await notionFetch(`https://api.notion.com/v1/pages/${pageId}`, {
            method: 'PATCH',
            headers,
            body: JSON.stringify({ properties: { Salt: txt(packed), Ativo: chk(false) } })
          });
          const j = await r.json();
          if (!r.ok) throw new Error(j.message);
        } else {
          const r = await notionFetch('https://api.notion.com/v1/pages', {
            method: 'POST',
            headers,
            body: JSON.stringify({
              parent: { database_id: DB_USERS },
              properties: {
                Nome: title(`Ajustes Auto ${ym} ${nif}`),
                NIF: txt(key),
                Perfil: sel('escritorio'),
                Ativo: chk(false),
                Salt: txt(packed),
                Hash: txt('')
              }
            })
          });
          const j = await r.json();
          if (!r.ok) throw new Error(j.message);
          keyToPageId.set(key, j.id);
        }
        savedMap[`${ym}|${nif}`] = payload;
        savedCount++;
      }

      return res.status(200).json({ ok: true, savedCount, savedMap });
    }

    if (action === 'saveGlobalConfig') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem alterar parâmetros globais.' });
      const cleanGlobal = normalizeGlobalCfg(body.globalCfg);
      const packed = packSaltAndCfg('', cleanGlobal);
      const existing = await queryAll(DB_USERS, { property: 'NIF', rich_text: { equals: 'CFG-GLOBAL' } });
      if (existing.length) {
        const r = await notionFetch(`https://api.notion.com/v1/pages/${existing[0].id}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify({ properties: { Salt: txt(packed), Ativo: chk(false) } })
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.message);
      } else {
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
        if (!r.ok) throw new Error(j.message);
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

      const r = await notionFetch(`https://api.notion.com/v1/pages/${page.id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ properties: props })
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message);

      return res.status(200).json({ ok: true, teamCfg: cleanTeam });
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
        property: 'NIF', rich_text: { equals: key }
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
              Perfil: sel('escritorio'),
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
            AnexoNome: txt('')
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
                Pendencia: chk(false)
              }
            : {
                Validada: chk(false),
                Validados: num(0)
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


    if (action === 'saveFinEmpresa') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem gerir encargos da empresa.' });
      const ym = String(body.ym || '').trim();
      if (!/^\d{4}-\d{2}$/.test(ym)) return res.status(400).json({ error: 'Mês inválido.' });
      const rawItems = Array.isArray(body.items) ? body.items : [];
      const cleanItems = rawItems.slice(0, 80).map(x => ({
        id: String(x.id || ('F' + Date.now() + Math.random().toString(36).slice(2, 6))).slice(0, 28),
        data: /^\d{4}-\d{2}-\d{2}$/.test(String(x.data || '')) ? String(x.data) : `${ym}-01`,
        categoria: String(x.categoria || 'Despesas Aleatórias').trim().slice(0, 40),
        desc: String(x.desc || 'Despesa Empresa').trim().slice(0, 80),
        valor: Math.round(Math.max(0, Number(x.valor || 0)) * 100) / 100,
        recorrente: Boolean(x.recorrente)
      })).filter(x => x.valor > 0);

      const key = `FINANCEIRO|${ym}`;
      const packed = packSaltAndCfg('', { items: cleanItems, updatedAt: new Date().toISOString().slice(0, 16) });
      const existing = await queryAll(DB_USERS, { property: 'NIF', rich_text: { equals: key } });
      if (existing.length) {
        const r = await notionFetch(`https://api.notion.com/v1/pages/${existing[0].id}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify({ properties: { Salt: txt(packed), Ativo: chk(false) } })
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.message);
      } else {
        const r = await notionFetch('https://api.notion.com/v1/pages', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            parent: { database_id: DB_USERS },
            properties: {
              Nome: title(`Financeiro Empresa ${ym}`),
              NIF: txt(key),
              Perfil: sel('escritorio'),
              Ativo: chk(false),
              Salt: txt(packed),
              Hash: txt('')
            }
          })
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.message);
      }
      return res.status(200).json({ ok: true, ym, items: cleanItems });
    }

    if (action === 'dedupeWos') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem limpar duplicidades de WOs.' });
      const ymFilter = /^\d{4}-\d{2}$/.test(String(body.ym || '')) ? String(body.ym) : '';
      const allWos = await queryAll(DB_WOS);
      const coreKey = s => String(s || '').trim().toUpperCase().replace(/^(WO|OT|OS|ID)[-_]?/, '');
      const groups = new Map();

      allWos.forEach(p => {
        const pr = p.properties;
        const wid = getTitle(pr.ID).trim().toUpperCase();
        const dataStr = getTxt(pr.Data);
        if (ymFilter && !dataStr.startsWith(ymFilter)) return;
        const ck = coreKey(wid);
        if (!ck) return;
        if (!groups.has(ck)) groups.set(ck, []);
        groups.get(ck).push({
          pageId: p.id,
          id: wid,
          validada: getChk(pr.Validada),
          estado: getSel(pr.Estado),
          usouEquip: getChk(pr.UsouEquip),
          createdTime: p.created_time || ''
        });
      });

      const toArchive = [];
      groups.forEach(arr => {
        if (arr.length <= 1) return;
        arr.sort((a, b) => {
          const score = x => (x.validada ? 100 : 0) + (x.estado === 'concluida' ? 20 : 0) + (x.usouEquip ? 10 : 0) + (x.id.startsWith('WO-') ? 2 : 0);
          const diff = score(b) - score(a);
          if (diff !== 0) return diff;
          return (b.createdTime || '').localeCompare(a.createdTime || '');
        });
        // Manter arr[0] e arquivar os restantes duplicados
        arr.slice(1).forEach(dup => toArchive.push(dup));
      });

      const batch = toArchive.slice(0, 35);
      let archivedCount = 0;
      const archivedPageIds = [];
      const CONC = 3;
      for (let i = 0; i < batch.length; i += CONC) {
        if (i > 0) await sleep(220);
        const slice = batch.slice(i, i + CONC);
        await Promise.all(slice.map(async dup => {
          const r = await notionFetch(`https://api.notion.com/v1/pages/${dup.pageId}`, {
            method: 'PATCH',
            headers,
            body: JSON.stringify({ archived: true })
          });
          if (r.ok) {
            archivedCount++;
            archivedPageIds.push(dup.pageId);
          }
        }));
      }

      return res.status(200).json({
        ok: true,
        archivedCount,
        archivedPageIds,
        remainingDuplicates: Math.max(0, toArchive.length - batch.length)
      });
    }

    if (action === 'purgeOldWos') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem arquivar WOs antigas.' });
      const monthsKeep = Math.max(1, Math.min(24, Number(body.months || 5)));
      const now = new Date();
      const cutoffDate = new Date(now.getFullYear(), now.getMonth() - monthsKeep, 1);
      const cutoffYm = `${cutoffDate.getFullYear()}-${String(cutoffDate.getMonth() + 1).padStart(2, '0')}`;

      const allWos = await queryAll(DB_WOS);
      const oldWos = allWos.filter(p => {
        const d = getTxt(p.properties.Data);
        return /^\d{4}-\d{2}/.test(d) && d.slice(0, 7) < cutoffYm;
      });

      const batch = oldWos.slice(0, 35);
      let archivedCount = 0;
      const archivedPageIds = [];
      const CONC = 3;
      for (let i = 0; i < batch.length; i += CONC) {
        if (i > 0) await sleep(220);
        const slice = batch.slice(i, i + CONC);
        await Promise.all(slice.map(async p => {
          const r = await notionFetch(`https://api.notion.com/v1/pages/${p.id}`, {
            method: 'PATCH',
            headers,
            body: JSON.stringify({ archived: true })
          });
          if (r.ok) {
            archivedCount++;
            archivedPageIds.push(p.id);
          }
        }));
      }

      return res.status(200).json({
        ok: true,
        cutoffYm,
        archivedCount,
        archivedPageIds,
        remainingOldCount: Math.max(0, oldWos.length - batch.length)
      });
    }


    if (action === 'clearTeamMonth') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem excluir registos de um mês.' });
      const ym = String(body.ym || '').trim();
      const nif = String(body.nif || '').replace(/\D/g, '');
      const clearWos = body.clearWos !== false;
      const clearAjuste = body.clearAjuste !== false;
      if (!/^\d{4}-\d{2}$/.test(ym) || !/^\d{9}$/.test(nif)) {
        return res.status(400).json({ error: 'Mês ou NIF inválido.' });
      }

      const emp = String(body.empreiteira || '').trim();
      if (emp && await isAutoClosed(ym, emp)) {
        return res.status(403).json({ error: `O auto de ${ym} (${emp}) está fechado. Reabra o auto antes de excluir.` });
      }

      let archivedWos = 0;
      const archivedPageIds = [];
      let remainingWos = 0;

      if (clearWos) {
        const teamWos = await queryAll(DB_WOS, { property: 'EquipaNIF', rich_text: { equals: nif } });
        const monthWos = teamWos.filter(p => getTxt(p.properties.Data).startsWith(ym));
        const batch = monthWos.slice(0, 35);
        remainingWos = Math.max(0, monthWos.length - batch.length);
        const CONC = 3;
        for (let i = 0; i < batch.length; i += CONC) {
          if (i > 0) await sleep(220);
          const slice = batch.slice(i, i + CONC);
          await Promise.all(slice.map(async p => {
            const r = await notionFetch(`https://api.notion.com/v1/pages/${p.id}`, {
              method: 'PATCH',
              headers,
              body: JSON.stringify({ archived: true })
            });
            if (r.ok) {
              archivedWos++;
              archivedPageIds.push(p.id);
            }
          }));
        }
      }

      let clearedAjuste = false;
      if (clearAjuste) {
        const ajKey = `AJUSTE|${ym}|${nif}`;
        const ajPages = await queryAll(DB_USERS, { property: 'NIF', rich_text: { equals: ajKey } });
        for (const p of ajPages) {
          const r = await notionFetch(`https://api.notion.com/v1/pages/${p.id}`, {
            method: 'PATCH',
            headers,
            body: JSON.stringify({ archived: true })
          });
          if (r.ok) clearedAjuste = true;
        }
      }

      return res.status(200).json({ ok: true, archivedWos, archivedPageIds, remainingWos, clearedAjuste });
    }

    return res.status(400).json({ error: 'Ação inválida.' });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Erro interno no servidor Notion.' });
  }
};
