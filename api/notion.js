const crypto = require('crypto');

const TIPOS_SERVER = {
  inst_padrao: 5.0,
  troca_drop: 3.5,
  inst_1p: 3.2,
  sup_add: 1.5
};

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

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_TTL_MS = 48 * 60 * 60 * 1000;
function novoCodigo() {
  let c = '';
  for (let i = 0; i < 8; i++) c += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
  return c;
}
function codigoHash(code) {
  return 'act:' + crypto.createHash('sha256').update(String(code).trim().toUpperCase().replace(/[^A-Z0-9]/g, '')).digest('hex');
}
function codigoValido(code, user) {
  if (!user || !user.hash || !user.hash.startsWith('act:')) return false;
  if (!(Number(user.salt) > Date.now())) return false;
  const a = Buffer.from(codigoHash(code));
  const b = Buffer.from(user.hash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
// Etiqueta ligada à palavra-passe atual: se a palavra-passe mudar, todas as sessões antigas deixam de valer
function sessionTag(hash) {
  return crypto.createHash('sha256').update(String(hash || '')).digest('hex').slice(0, 16);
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

function calcularPontosServidor(tipoKey, tsIso, tabelaPontos = TIPOS_SERVER) {
  const base = Number(tabelaPontos?.[tipoKey] ?? TIPOS_SERVER[tipoKey] ?? 0);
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
  const DB_SETTINGS = process.env.DB_SETTINGS_ID;
  const AUTH_SECRET = process.env.AUTH_SECRET;

  if (!TOKEN || !DB_USERS || !DB_WOS || !DB_EQUIP) {
    return res.status(500).json({ error: 'Variáveis de ambiente do Notion não configuradas na Vercel.' });
  }
  if (!AUTH_SECRET || AUTH_SECRET.length < 32 || AUTH_SECRET === TOKEN) {
    console.error('AUTH_SECRET em falta, curto (<32) ou igual ao NOTION_TOKEN');
    return res.status(500).json({ error: 'Servidor não configurado (AUTH_SECRET).' });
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

  const DEFAULT_SETTINGS = {
    services: { ...TIPOS_SERVER },
    technicianServices: {},
    goals: { default: 90, adminSuccess: 90, contractors: {}, technicians: {} }
  };

  async function readSettings() {
    if (!DB_SETTINGS) return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    const pages = await queryAll(DB_SETTINGS, { property: 'Chave', title: { equals: 'config-global' } });
    if (!pages.length) return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    try {
      const raw = getTxt(pages[0].properties.Valor);
      const parsed = JSON.parse(raw || '{}');
      return {
        services: { ...DEFAULT_SETTINGS.services, ...(parsed.services || {}) },
        technicianServices: parsed.technicianServices && typeof parsed.technicianServices === 'object' ? parsed.technicianServices : {},
        goals: {
          default: Number(parsed.goals?.default ?? 90),
          adminSuccess: Number(parsed.goals?.adminSuccess ?? 90),
          contractors: parsed.goals?.contractors && typeof parsed.goals.contractors === 'object' ? parsed.goals.contractors : {},
          technicians: parsed.goals?.technicians && typeof parsed.goals.technicians === 'object' ? parsed.goals.technicians : {}
        }
      };
    } catch (e) {
      console.error('Configuração de desempenho inválida no Notion:', e);
      return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    }
  }

  async function writeSettings(input) {
    if (!DB_SETTINGS) throw new Error('Falta configurar DB_SETTINGS_ID na Vercel. Crie a base de configurações no Notion antes de guardar.');
    const clean = {
      services: { ...DEFAULT_SETTINGS.services },
      technicianServices: {},
      goals: { default: 90, adminSuccess: 90, contractors: {}, technicians: {} }
    };
    for (const key of Object.keys(DEFAULT_SETTINGS.services)) {
      const v = Number(input?.services?.[key]);
      if (Number.isFinite(v) && v >= 0 && v <= 1000) clean.services[key] = Math.round(v * 100) / 100;
    }
    for (const [nif, values] of Object.entries(input?.technicianServices || {})) {
      if (!/^\d{9}$/.test(nif) || !values || typeof values !== 'object') continue;
      clean.technicianServices[nif] = {};
      for (const key of Object.keys(DEFAULT_SETTINGS.services)) {
        const v = Number(values[key]);
        if (Number.isFinite(v) && v >= 0 && v <= 1000) clean.technicianServices[nif][key] = Math.round(v * 100) / 100;
      }
    }
    const adminGoal = Number(input?.goals?.adminSuccess);
    if (Number.isFinite(adminGoal)) clean.goals.adminSuccess = Math.min(100, Math.max(0, adminGoal));
    const goal = Number(input?.goals?.default);
    if (Number.isFinite(goal)) clean.goals.default = Math.min(100000, Math.max(0, goal));
    for (const [key, val] of Object.entries(input?.goals?.contractors || {})) {
      const n = Number(val); if (key && Number.isFinite(n)) clean.goals.contractors[key] = Math.min(100000, Math.max(0, n));
    }
    for (const [key, val] of Object.entries(input?.goals?.technicians || {})) {
      if (!/^\d{9}$/.test(key)) continue;
      const n = Number(val); if (Number.isFinite(n)) clean.goals.technicians[key] = Math.min(100000, Math.max(0, n));
    }
    const existing = await queryAll(DB_SETTINGS, { property: 'Chave', title: { equals: 'config-global' } });
    const settingsJson = JSON.stringify(clean);
    const properties = {
      Chave: title('config-global'),
      Valor: { rich_text: settingsJson.match(/.{1,1800}/gs)?.map(part => ({ text: { content: part } })) || [{ text: { content: '{}' } }] }
    };
    const r = existing.length
      ? await fetch(`https://api.notion.com/v1/pages/${existing[0].id}`, { method: 'PATCH', headers, body: JSON.stringify({ properties }) })
      : await fetch('https://api.notion.com/v1/pages', { method: 'POST', headers, body: JSON.stringify({ parent: { database_id: DB_SETTINGS }, properties }) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.message || 'Não foi possível guardar as configurações no Notion.');
    return clean;
  }

  async function queryAll(dbId, filter) {
    let results = [], cursor = undefined;
    do {
      const body = { page_size: 100 };
      if (filter) body.filter = filter;
      if (cursor) body.start_cursor = cursor;
      const r = await fetch(`https://api.notion.com/v1/databases/${dbId}/query`, {
        method: 'POST', headers, body: JSON.stringify(body)
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || 'Erro ao consultar Notion');
      results = results.concat(j.results || []);
      cursor = j.has_more ? j.next_cursor : undefined;
    } while (cursor);
    return results;
  }

  function sanitizeUser(u) {
    return {
      pageId: u.pageId,
      nome: u.nome,
      nif: u.nif,
      papel: u.papel,
      empreiteira: u.empreiteira,
      zona: u.zona,
      ativo: u.ativo,
      hasPassword: Boolean(u.hash && u.hash.startsWith('scrypt:'))
    };
  }

  /* ---------- Gestão de Autos Fechados (DB_FECHOS_ID) ---------- */
  async function getClosedAutosMap() {
    if (!DB_FECHOS) return {};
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

  async function isAutoClosed(ym, empreiteira) {
    if (!DB_FECHOS || !ym || !empreiteira) return false;
    const key = `${ym}|${empreiteira}`;
    const pages = await queryAll(DB_FECHOS, {
      and: [
        { property: 'ID', title: { equals: key } },
        { property: 'Fechado', checkbox: { equals: true } }
      ]
    });
    return pages.length > 0;
  }

  async function getUserByNif(nif) {
    const pages = await queryAll(DB_USERS, { property: 'NIF', rich_text: { equals: String(nif) } });
    if (!pages.length) return null;
    const p = pages[0];
    const pr = p.properties;
    return {
      pageId: p.id,
      nome: getTitle(pr.Nome),
      nif: getTxt(pr.NIF),
      papel: getSel(pr.Perfil) || 'tecnico',
      empreiteira: getSel(pr.Empreiteira),
      zona: getTxt(pr.Zona),
      ativo: getChk(pr.Ativo),
      salt: getTxt(pr.Salt),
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
        recordFailedAttempt(rlKey);
        return res.status(401).json({ error: 'NIF ou palavra-passe inválidos. Se ainda não ativou o acesso, use "Primeiro acesso" com o código do administrador.' });
      }

      if (!verifyPassword(senha, u.salt, u.hash)) {
        recordFailedAttempt(rlKey);
        return res.status(401).json({ error: 'NIF ou palavra-passe inválidos.' });
      }

      clearAttempts(rlKey);
      const token = signToken(
        { nif: u.nif, hv: sessionTag(u.hash), exp: Date.now() + 30 * 24 * 60 * 60 * 1000 },
        AUTH_SECRET
      );
      return res.status(200).json({ ok: true, token, user: sanitizeUser(u) });
    }

    if (action === 'firstAccess') {
      const nif = String(body.nif || '').replace(/\D/g, '');
      const senha = String(body.senha || '').trim();
      const codigo = String(body.codigo || '').trim();
      const ip = String(req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
      const rlKey = `pa:${ip}:${nif}`;
      const rlNif = `pa:${nif}`;

      const waitSec = Math.max(checkRateLimit(rlKey), checkRateLimit(rlNif));
      if (waitSec > 0) {
        return res.status(429).json({ error: `Demasiadas tentativas. Aguarde ${waitSec} segundos.` });
      }

      if (!/^\d{9}$/.test(nif) || senha.length < 8 || !/[A-Za-z]/.test(senha) || !/\d/.test(senha)) {
        return res.status(400).json({ error: 'NIF inválido ou palavra-passe fraca (mínimo 8 caracteres com letras e números).' });
      }

      const u = await getUserByNif(nif);
      // Resposta única para todos os falhanços: não revela se o NIF existe nem em que estado está
      if (!u || !u.ativo || !codigo || !codigoValido(codigo, u)) {
        recordFailedAttempt(rlKey);
        recordFailedAttempt(rlNif);
        return res.status(403).json({ error: 'Código de ativação inválido ou expirado. Peça um novo ao administrador.' });
      }

      const salt = crypto.randomBytes(16).toString('hex');
      const hash = hashPassword(senha, salt);

      const r = await fetch(`https://api.notion.com/v1/pages/${u.pageId}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ properties: { Salt: txt(salt), Hash: txt(hash) } })
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message);

      clearAttempts(rlKey);
      clearAttempts(rlNif);
      u.hash = hash;
      const token = signToken(
        { nif: u.nif, hv: sessionTag(hash), exp: Date.now() + 30 * 24 * 60 * 60 * 1000 },
        AUTH_SECRET
      );
      return res.status(200).json({ ok: true, token, user: sanitizeUser(u) });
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
    if (!session.hv || session.hv !== sessionTag(currentUser.hash)) {
      return res.status(401).json({ error: 'Sessão inválida ou expirada. Inicie sessão novamente.' });
    }

    const isAdmin = currentUser.papel === 'escritorio';

    /* ---------- 3. AÇÕES AUTENTICADAS ---------- */
    if (action === 'bootstrap') {
      const [uPages, wPages, ePages, fechados, settings] = await Promise.all([
        queryAll(DB_USERS),
        isAdmin ? queryAll(DB_WOS) : queryAll(DB_WOS, { property: 'EquipaNIF', rich_text: { equals: currentUser.nif } }),
        queryAll(DB_EQUIP),
        getClosedAutosMap(),
        readSettings()
      ]);

      const users = isAdmin
        ? uPages.map(p => {
            const pr = p.properties;
            return sanitizeUser({
              pageId: p.id,
              nome: getTitle(pr.Nome),
              nif: getTxt(pr.NIF),
              papel: getSel(pr.Perfil) || 'tecnico',
              empreiteira: getSel(pr.Empreiteira),
              zona: getTxt(pr.Zona),
              ativo: getChk(pr.Ativo),
              hash: getTxt(pr.Hash)
            });
          })
        : [sanitizeUser(currentUser)];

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

      return res.status(200).json({ ok: true, me: sanitizeUser(currentUser), users, wos, fechados, settings });
    }

    if (action === 'saveSettings') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem alterar as configurações.' });
      const settings = await writeSettings(body.settings || {});
      return res.status(200).json({ ok: true, settings });
    }

    if (action === 'toggleAutoClose') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem fechar ou reabrir autos.' });
      if (!DB_FECHOS) return res.status(500).json({ error: 'Variável DB_FECHOS_ID não configurada na Vercel.' });

      const ym = String(body.ym || '').trim();
      const emp = String(body.empreiteira || '').trim();
      const close = Boolean(body.close);
      if (!/^\d{4}-\d{2}$/.test(ym) || !emp) {
        return res.status(400).json({ error: 'Mês ou empreiteira inválidos.' });
      }
      const key = `${ym}|${emp}`;
      const existing = await queryAll(DB_FECHOS, { property: 'ID', title: { equals: key } });
      if (existing.length) {
        const r = await fetch(`https://api.notion.com/v1/pages/${existing[0].id}`, {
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
        const r = await fetch('https://api.notion.com/v1/pages', {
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

      let codigoAtivacao = '';
      if (u.resetPassword === true) {
        codigoAtivacao = novoCodigo();
        props.Salt = txt(String(Date.now() + CODE_TTL_MS));
        props.Hash = txt(codigoHash(codigoAtivacao));
      }

      const existing = await queryAll(DB_USERS, { property: 'NIF', rich_text: { equals: nif } });
      if (existing.length) {
        const r = await fetch(`https://api.notion.com/v1/pages/${existing[0].id}`, {
          method: 'PATCH', headers, body: JSON.stringify({ properties: props })
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.message);
        return res.status(200).json({ ok: true, pageId: j.id, codigo: codigoAtivacao || undefined });
      } else {
        codigoAtivacao = novoCodigo();
        props.Salt = txt(String(Date.now() + CODE_TTL_MS));
        props.Hash = txt(codigoHash(codigoAtivacao));
        const r = await fetch('https://api.notion.com/v1/pages', {
          method: 'POST', headers, body: JSON.stringify({ parent: { database_id: DB_USERS }, properties: props })
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.message);
        return res.status(200).json({ ok: true, pageId: j.id, codigo: codigoAtivacao });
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
        const r = await fetch(`https://api.notion.com/v1/pages/${page.id}`, {
          method: 'PATCH', headers, body: JSON.stringify({ archived: true })
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.message);
      }
      return res.status(200).json({ ok: true });
    }

    if (action === 'saveWo') {
      const w = body.wo || {};
      const settings = await readSettings();
      const woId = String(w.id || '').trim().toUpperCase();
      if (!/^[A-Z0-9-]{4,24}$/.test(woId)) {
        return res.status(400).json({ error: 'Número de WO inválido.' });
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
        // A hora vem sempre do servidor; qualquer hora enviada pelo cliente é ignorada
        const effectiveTs = serverTime.ts;
        const fonteHora = 'Servidor';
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

          const ymWo = getTxt(exPr.Data).slice(0, 7);
          const empWo = getSel(exPr.Empreiteira) || empTec;
          if (ymWo && ymWo !== ymCheck && await isAutoClosed(ymWo, empWo)) {
            return res.status(403).json({ error: `O auto de ${ymWo} (${empWo}) já está fechado no servidor.` });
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
            const pontosOriginais = Number(exPr.Pontos?.number || 0);
            const pontosCalc = estado === 'concluida' ? (pontosOriginais || calcularPontosServidor(tipo, effectiveTs, settings.technicianServices?.[currentUser.nif] || settings.services)) : 0;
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
              Pendencia: chk(false)
            };
          } else {
            return res.status(403).json({ error: 'Esta WO já foi submetida e não pode ser alterada pelo técnico.' });
          }
        } else {
          const tipo = TIPOS_SERVER[w.tipo] ? w.tipo : 'inst_padrao';
          const estado = w.estado === 'concluida' ? 'concluida' : 'insucesso';
          const pontosCalc = estado === 'concluida' ? calcularPontosServidor(tipo, effectiveTs, settings.technicianServices?.[currentUser.nif] || settings.services) : 0;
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
            Motivo: txt(estado === 'insucesso' ? w.motivo : ''),
            Pontos: num(pontosCalc),
            Validados: num(0),
            Validada: chk(false),
            UsouEquip: chk(Boolean(w.usouEquip)),
            Pendencia: chk(false),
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
        const pontosOriginais = existing.length ? Number(existing[0].properties.Pontos?.number || 0) : 0;
        const pontosCalc = w.estado === 'insucesso' ? 0 : (pontosOriginais || calcularPontosServidor(tipo, enviadoEm, settings.technicianServices?.[String(w.equipa || '').replace(/\D/g, '')] || settings.services));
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
        const r = await fetch(`https://api.notion.com/v1/pages/${existing[0].id}`, {
          method: 'PATCH', headers, body: JSON.stringify({ properties: props })
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.message);
        pageId = j.id;
      } else {
        const r = await fetch('https://api.notion.com/v1/pages', {
          method: 'POST', headers, body: JSON.stringify({ parent: { database_id: DB_WOS }, properties: props })
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.message);
        pageId = j.id;
      }

      if (Array.isArray(w.equip)) {
        const oldEq = await queryAll(DB_EQUIP, { property: 'WO', rich_text: { equals: woId } });
        const existingSerials = new Set(oldEq.map(p => getTitle(p.properties.Serial) + '|' + getSel(p.properties.Movimento)));
        const desejados = new Set();
        const falhas = [];
        for (const eq of w.equip) {
          const serial = String(eq.serial || '').trim().toUpperCase();
          const mov = eq.mov === 'recolhido' ? 'recolhido' : 'instalado';
          if (!/^[A-Z0-9-]{6,24}$/.test(serial)) continue;
          const key = serial + '|' + mov;
          desejados.add(key);
          if (existingSerials.has(key)) continue;
          const er = await fetch('https://api.notion.com/v1/pages', {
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
          if (!er.ok) falhas.push(serial);
        }
        // O técnico reenviou a WO sem alguns equipamentos: remove-os (arquiva) para o Notion refletir o envio
        if (!isAdmin) {
          for (const p of oldEq) {
            const key = getTitle(p.properties.Serial) + '|' + getSel(p.properties.Movimento);
            if (desejados.has(key)) continue;
            const dr = await fetch(`https://api.notion.com/v1/pages/${p.id}`, {
              method: 'PATCH', headers, body: JSON.stringify({ archived: true })
            });
            if (!dr.ok) falhas.push(getTitle(p.properties.Serial));
          }
        }
        if (falhas.length) {
          console.error('Falha ao gravar equipamentos', woId, falhas);
          return res.status(502).json({ error: `A WO foi gravada mas ${falhas.length} equipamento(s) falharam (${falhas.join(', ')}). Envie de novo para completar.` });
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

    if (action === 'batchValidateWos') {
      if (!isAdmin) return res.status(403).json({ error: 'Apenas administradores podem validar WOs.' });
      const closedMap = await getClosedAutosMap();
      const ids = Array.isArray(body.ids) ? body.ids.slice(0, 300) : [];
      const validadas = [], ignoradas = [];
      for (const rawId of ids) {
        const id = String(rawId || '').trim().toUpperCase();
        const existing = await queryAll(DB_WOS, { property: 'ID', title: { equals: id } });
        if (existing.length) {
          const pr = existing[0].properties;
          const ym = getTxt(pr.Data).slice(0, 7);
          const emp = getSel(pr.Empreiteira);
          if (closedMap[`${ym}|${emp}`]) { ignoradas.push({ id, motivo: 'auto fechado' }); continue; }
          if (getSel(pr.Estado) !== 'concluida') { ignoradas.push({ id, motivo: 'WO não concluída' }); continue; }
          const pts = getNum(pr.Pontos);
          const vr = await fetch(`https://api.notion.com/v1/pages/${existing[0].id}`, {
            method: 'PATCH', headers, body: JSON.stringify({
              properties: {
                Validada: chk(true),
                Validados: num(pts),
                Pendencia: chk(false)
              }
            })
          });
          if (vr.ok) validadas.push(id); else ignoradas.push({ id, motivo: 'erro do Notion' });
        } else {
          ignoradas.push({ id, motivo: 'WO não encontrada' });
        }
      }
      return res.status(200).json({ ok: true, validadas, ignoradas });
    }

    return res.status(400).json({ error: 'Ação inválida.' });
  } catch (err) {
    console.error('Erro /api/notion:', err);
    return res.status(500).json({ error: 'Erro interno no servidor. Tente novamente.' });
  }
};
