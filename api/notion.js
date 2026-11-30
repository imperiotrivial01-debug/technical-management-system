export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const TOKEN = process.env.NOTION_TOKEN;
  const DB_USERS = process.env.DB_USERS_ID;
  const DB_WOS = process.env.DB_WOS_ID;
  const DB_EQUIP = process.env.DB_EQUIP_ID;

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

  try {
    const body = req.method === 'POST' ? (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) : {};
    const action = req.query.action || body.action;

    if (action === 'ping') return res.status(200).json({ ok: true });

    /* ---------- Carregar dados iniciais ---------- */
    if (action === 'bootstrap') {
      const [uPages, wPages, ePages] = await Promise.all([
        queryAll(DB_USERS),
        queryAll(DB_WOS),
        queryAll(DB_EQUIP)
      ]);

      const users = uPages.map(p => {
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
      });

      const equipMap = {};
      ePages.forEach(p => {
        const pr = p.properties;
        const woId = getTxt(pr.WO);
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

      return res.status(200).json({ ok: true, users, wos });
    }

    /* ---------- Criar ou Atualizar Utilizador / Equipa ---------- */
    if (action === 'saveUser') {
      const u = body.user;
      const props = {
        Nome: title(u.nome),
        NIF: txt(u.nif),
        Perfil: sel(u.papel),
        Empreiteira: sel(u.empreiteira),
        Zona: txt(u.zona),
        Ativo: chk(u.ativo),
        Salt: txt(u.salt),
        Hash: txt(u.hash)
      };

      const existing = await queryAll(DB_USERS, { property: 'NIF', rich_text: { equals: u.nif } });
      if (existing.length) {
        const r = await fetch(`https://api.notion.com/v1/pages/${existing[0].id}`, {
          method: 'PATCH', headers, body: JSON.stringify({ properties: props })
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.message);
        return res.status(200).json({ ok: true, pageId: j.id });
      } else {
        const r = await fetch('https://api.notion.com/v1/pages', {
          method: 'POST', headers, body: JSON.stringify({ parent: { database_id: DB_USERS }, properties: props })
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.message);
        return res.status(200).json({ ok: true, pageId: j.id });
      }
    }

    /* ---------- Excluir Equipa / Utilizador (Arquivar página no Notion) ---------- */
    if (action === 'deleteUser') {
      const nif = body.nif;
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

    /* ---------- Criar ou Atualizar WO + Equipamentos ---------- */
    if (action === 'saveWo') {
      const w = body.wo;
      const props = {
        ID: title(w.id),
        Data: txt(w.data),
        EnviadoEm: txt(w.enviadoEm),
        FonteHora: sel(w.fonteHora),
        Empreiteira: sel(w.empreiteira),
        EquipaNIF: txt(w.equipa),
        Local: txt(w.local),
        Tipo: sel(w.tipo),
        Estado: sel(w.estado),
        Motivo: txt(w.motivo),
        Pontos: num(w.pontos),
        Validados: num(w.validados),
        Validada: chk(w.validada),
        UsouEquip: chk(w.usouEquip),
        Pendencia: chk(w.pendencia),
        Justificativa: txt(w.justificativa),
        AnexoNome: txt(w.anexoNome)
      };

      const existing = await queryAll(DB_WOS, { property: 'ID', title: { equals: w.id } });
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

      if (Array.isArray(w.equip) && w.equip.length) {
        const oldEq = await queryAll(DB_EQUIP, { property: 'WO', rich_text: { equals: w.id } });
        const existingSerials = new Set(oldEq.map(p => getTitle(p.properties.Serial) + '|' + getSel(p.properties.Movimento)));
        for (const eq of w.equip) {
          const key = eq.serial + '|' + eq.mov;
          if (!existingSerials.has(key)) {
            await fetch('https://api.notion.com/v1/pages', {
              method: 'POST', headers, body: JSON.stringify({
                parent: { database_id: DB_EQUIP },
                properties: {
                  Serial: title(eq.serial),
                  WO: txt(w.id),
                  Movimento: sel(eq.mov),
                  Tipo: sel(eq.tipo),
                  Leitura: sel(eq.leitura),
                  Timestamp: txt(eq.ts),
                  FotoOk: chk(eq.fotoOk)
                }
              })
            });
          }
        }
      }

      return res.status(200).json({ ok: true, pageId });
    }

    /* ---------- Validação automática em lote ---------- */
    if (action === 'batchValidateWos') {
      const ids = body.ids || [];
      for (const id of ids) {
        const existing = await queryAll(DB_WOS, { property: 'ID', title: { equals: id } });
        if (existing.length) {
          const pts = getNum(existing[0].properties.Pontos);
          await fetch(`https://api.notion.com/v1/pages/${existing[0].id}`, {
            method: 'PATCH', headers, body: JSON.stringify({
              properties: {
                Validada: chk(true),
                Validados: num(pts),
                Pendencia: chk(false)
              }
            })
          });
        }
      }
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ error: 'Ação inválida.' });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Erro interno no servidor Notion.' });
  }
}
