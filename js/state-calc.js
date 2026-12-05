(function () {
  'use strict';
  window.ImpApp = window.ImpApp || {};

  const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  const EMPREITEIRAS_BASE = ['Wondercom', 'CME'];

  const TIPOS = {
    inst_padrao: { nome: 'Instalação Padrão', pts: 5.0, desc: 'Ligação padrão' },
    troca_drop:  { nome: 'Troca de Drop',     pts: 3.5, desc: 'Cabo de acesso' },
    inst_1p:     { nome: 'Instalação 1P',     pts: 3.2, desc: 'Serviço 1P' },
    sup_add:     { nome: 'Suporte / Adicional', pts: 1.5, desc: 'Avaria ou extra' }
  };

  const ESTADOS = {
    agendada: { nome: 'Agendada', cls: 'mut' }, curso: { nome: 'Em curso', cls: 'info' },
    concluida: { nome: 'Concluída', cls: 'ok' }, insucesso: { nome: 'Insucesso', cls: 'bad' }
  };
  const LEITURAS = { auto: ['ok', 'Automática'], confirmada: ['warn', 'Confirmada pelo técnico'], manual: ['warn', 'Escrita à mão'] };
  const TIPOS_EQ = ['ONT', 'Router', 'Box TV', 'Repetidor Wi-Fi', 'Outro'];
  const MOTIVOS = ['Cliente ausente', 'Acesso não autorizado', 'Fibra danificada / sem sinal', 'Equipamento em falta', 'Morada incorreta'];
  const SERIAL_RE = /^[A-Z0-9-]{6,24}$/;
  const LOCAL_KEY = 'wo-imperio-notion-cfg';
  const TOKEN_KEY = 'wo-imperio-auth-token';
  const REGRAS_CACHE_KEY = 'wo-imperio-codigos-regras';

  function getCachedRegras(nif) {
    try {
      const all = JSON.parse(localStorage.getItem(REGRAS_CACHE_KEY) || '{}');
      return (all && all[nif] && typeof all[nif] === 'object') ? all[nif] : {};
    } catch (e) { return {}; }
  }
  function setCachedRegras(nif, regrasObj) {
    try {
      const all = JSON.parse(localStorage.getItem(REGRAS_CACHE_KEY) || '{}');
      all[nif] = regrasObj || {};
      localStorage.setItem(REGRAS_CACHE_KEY, JSON.stringify(all));
    } catch (e) {}
  }

  function getAuthToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; }
  }
  function setAuthToken(tok) {
    try {
      if (tok) localStorage.setItem(TOKEN_KEY, tok);
      else localStorage.removeItem(TOKEN_KEY);
    } catch (e) {}
  }

  async function apiCall(action, payload) {
    const isGet = !payload;
    const url = isGet ? `/api/notion?action=${encodeURIComponent(action)}` : '/api/notion';
    const hdrs = {};
    const tok = getAuthToken();
    if (tok) hdrs['Authorization'] = 'Bearer ' + tok;
    if (!isGet) hdrs['Content-Type'] = 'application/json';

    const opts = isGet
      ? { method: 'GET', headers: hdrs }
      : { method: 'POST', headers: hdrs, body: JSON.stringify(Object.assign({ action }, payload)) };
    const r = await fetch(url, opts);
    let j = {};
    const rawText = await r.text();
    try { j = rawText ? JSON.parse(rawText) : {}; }
    catch (parseErr) { j = { error: rawText || ('Erro HTTP ' + r.status) }; }
    if (r.status === 401 && action !== 'login' && action !== 'firstAccess') {
      if (action === 'bootstrap') {
        throw new Error((j.error || 'Sessão inválida ou expirada.') + ' [HTTP 401]');
      }
      sair();
      throw new Error((j.error || 'Sessão expirada. Inicie sessão novamente.') + ' [HTTP 401]');
    }
    if (!r.ok || !j.ok) {
      const baseMsg = j.error || ('Erro de comunicação com o servidor (HTTP ' + r.status + ').');
      const err = new Error(j.error ? (baseMsg + ' [HTTP ' + r.status + ']') : baseMsg);
      err.code = j.code;
      err.status = r.status;
      throw err;
    }
    return j;
  }

  function nifValido(n) {
    if (!/^\d{9}$/.test(n)) return false;
    const d = n.split('').map(Number); let s = 0;
    for (let i = 0; i < 8; i++) s += d[i] * (9 - i);
    let c = 11 - (s % 11); if (c >= 10) c = 0;
    return c === d[8];
  }

  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ratio = (a, b) => (b ? a / b : null);
  const fmtPts = n => Number(n || 0).toLocaleString('pt-PT', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  const fmtPct = v => (v == null ? '—' : (v * 100).toLocaleString('pt-PT', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' %');
  const fmtData = d => d.slice(8, 10) + '/' + d.slice(5, 7);
  const mesLabel = ym => MESES[Number(ym.slice(5, 7)) - 1] + ' ' + ym.slice(0, 4);

  const equipasAtivas = () => S.users.filter(u => u.papel === 'tecnico');
  const getEquipaByNif = nif => S.users.find(u => u.nif === nif);
  const eqNome = nif => {
    const u = getEquipaByNif(nif);
    if (!u) return nif || '–';
    return u.nome + (u.zona ? ' · ' + u.zona : '') + (u.empreiteira ? ' (' + u.empreiteira + ')' : '');
  };
  const eqCurto = nif => { const u = getEquipaByNif(nif); return u ? u.nome : (nif || '–'); };
  const eqEmp = nif => { const u = getEquipaByNif(nif); return (u && u.empreiteira) ? u.empreiteira : 'Wondercom'; };

  const pill = (cls, txt) => '<span class="pill ' + cls + '">' + esc(txt) + '</span>';
  const pad = (n, l) => String(n).padStart(l, '0');
  const round2 = n => Math.round(n * 100) / 100;

  function formatarLocalTs(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2) + 'T' + pad(d.getHours(), 2) + ':' + pad(d.getMinutes(), 2);
  }
  function agoraTs() { return formatarLocalTs(new Date()); }

  const OFFLINE_QUEUE_KEY = 'wo-imperio-offline-queue';
  function getOfflineQueue() {
    try { return JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]'); } catch (e) { return []; }
  }
  function setOfflineQueue(q) {
    try { localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(q)); } catch (e) {}
  }
  async function flushOfflineQueue() {
    if (!navigator.onLine || !getAuthToken()) return 0;
    const q = getOfflineQueue();
    if (!q.length) return 0;
    const rest = [];
    let sent = 0;
    for (const item of q) {
      try {
        await apiCall('saveWo', { wo: item });
        sent++;
      } catch (err) {
        if (err.message && (err.message.includes('Failed to fetch') || err.message.includes('NetworkError'))) {
          rest.push(item);
        }
      }
    }
    setOfflineQueue(rest);
    return sent;
  }

  function analisarRegrasHorario(tsIso) {
    const s = (tsIso && tsIso.length >= 16) ? tsIso : agoraTs();
    const [dataPart, horaPart] = s.split('T');
    const [y, m, d] = dataPart.split('-').map(Number);
    const [hh] = horaPart.split(':').map(Number);

    const dt = new Date(y, m - 1, d);
    const isSabado = dt.getDay() === 6;
    const isPosHorario = hh >= 18;

    let bonusPct = 0;
    const etiquetas = [];
    if (isSabado) { bonusPct += 50; etiquetas.push('Sábado +50%'); }
    if (isPosHorario) { bonusPct += 25; etiquetas.push('Pós-Horário ≥18h +25%'); }

    const mult = round2(1 + bonusPct / 100);
    return { isSabado, isPosHorario, bonusPct, mult, etiqueta: etiquetas.length ? etiquetas.join(' + ') : 'Horário normal' };
  }

  function calcularPontosWo(tipoKey, tsIso) {
    const base = (TIPOS[tipoKey] && TIPOS[tipoKey].pts) || 0;
    const regra = analisarRegrasHorario(tsIso);
    const total = round2(base * regra.mult);
    return { base, mult: regra.mult, bonusPct: regra.bonusPct, total, etiqueta: regra.etiqueta };
  }

  const DEFAULT_GLOBAL_CFG = {
    valoresPadrao: { inst_padrao: 45.0, troca_drop: 30.0, inst_1p: 28.0, sup_add: 15.0 },
    bonusHorarioEmValor: false,
    metas: {
      adminPontosMes: 1500, adminValorMes: 12000, taxaSucesso: 90,
      indPontosDia: 15, indPontosMes: 330, indValorDia: 135, indValorMes: 2970,
      dupPontosDia: 25, dupPontosMes: 550, dupValorDia: 225, dupValorMes: 4950
    },
    custosMensais: {},
    despesasEquipas: {}
  };

  function cloneObj(o) { return JSON.parse(JSON.stringify(o)); }
  const fmtEur = n => Number(n || 0).toLocaleString('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  const fmtUnid = (n, modo) => modo === 'valor' ? fmtEur(n) : (fmtPts(n) + ' pts');
  const fmtUnidCurto = (n, modo) => modo === 'valor' ? (Number(n || 0).toLocaleString('pt-PT', { minimumFractionDigits: 0, maximumFractionDigits: 1 }) + '€') : fmtPts(n);

  function sugerirRegraPorPerfilBrigada(rb, cfg) {
    const c = cfg || normalizeTeamCfgClient(null);
    const v = c.valores || DEFAULT_GLOBAL_CFG.valoresPadrao;
    const ap = c.autoParams || { incluirBonificacoes: true, incluirPenalizacoes: true, pctBonificacao: 100, pctPenalizacao: 100 };
    const cod = String(rb.cod || rb.rubKey || '').trim().toUpperCase();
    const rubKey = String(rb.rubKey || '').trim().toUpperCase();
    const descNorm = stripAccents(rb.desc || '');

    if (cod === 'PD0' || cod === 'PDN0' || cod === 'RC09' || rubKey.startsWith('ACERTO CONT.:NAO') || rubKey === 'ACERTO CONT.' || descNorm.includes('improdutiv')) {
      return ['I', 0];
    }
    if (cod === 'RC42' || rb.isVerba) {
      return ['E', 100];
    }
    if (rb.cat === 'penal') {
      return ap.incluirPenalizacoes ? ['E', ap.pctPenalizacao || 100] : ['I', 0];
    }
    if (rb.cat === 'bonif') {
      return ap.incluirBonificacoes ? ['E', ap.pctBonificacao || 100] : ['I', 0];
    }
    if (['RC07', 'RC13', 'RC14', 'RC18', 'RC31', 'RE07'].includes(cod)) {
      return ['E', 100];
    }
    if (['PF0', 'PF1', 'PFN4', 'RC01', 'RE01', 'RC28'].includes(cod)) return ['F', round2(v.inst_padrao)];
    if (['PF4', 'PW1', 'RC10'].includes(cod)) return ['F', round2(v.troca_drop)];
    if (cod === 'PW5') return ['F', round2(v.inst_1p)];
    if (['PF2', 'PO2', 'RC04', 'RE04', 'RC06', 'RC11', 'RC12', 'RC02', 'RC16'].includes(cod)) return ['F', round2(v.sup_add)];
    if (cod === 'PFN2') return ['F', round2(v.sup_add * 2)];

    const tipoFallback = mapearTipoServicoExcel(rb.desc || rb.cod, 'inst_padrao');
    return ['F', round2(v[tipoFallback] != null ? v[tipoFallback] : v.inst_padrao)];
  }

  function normalizeTeamCfgClient(raw) {
    const g = (S && S.globalCfg) ? S.globalCfg : DEFAULT_GLOBAL_CFG;
    const r = raw && typeof raw === 'object' ? raw : {};
    const v = r.valores && typeof r.valores === 'object' ? r.valores : {};
    const ap = r.autoParams && typeof r.autoParams === 'object' ? r.autoParams : {};
    const numOr = (val, def) => { const n = Number(val); return Number.isFinite(n) && n >= 0 ? round2(n) : def; };
    const aliases = Array.isArray(r.aliases)
      ? Array.from(new Set(r.aliases.map(x => String(x || '').trim()).filter(Boolean))).slice(0, 20)
      : [];
    const codigosRegras = {};
    if (r.codigosRegras && typeof r.codigosRegras === 'object') {
      Object.keys(r.codigosRegras).slice(0, 45).forEach(k => {
        const val = r.codigosRegras[k];
        if (Array.isArray(val) && val.length >= 2) {
          const mode = val[0] === 'F' || val[0] === 'E' || val[0] === 'I' ? val[0] : 'F';
          const amt = Number(val[1]);
          codigosRegras[k] = [mode, Number.isFinite(amt) ? round2(amt) : 0];
        }
      });
    }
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
      acrescimoHorario: Boolean(r.acrescimoHorario !== undefined ? r.acrescimoHorario : false),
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

  function getTeamCfg(nif) {
    const u = (S.user && S.user.nif === nif) ? S.user : getEquipaByNif(nif);
    const cfg = normalizeTeamCfgClient(u && u.teamCfg ? u.teamCfg : null);
    if (nif) {
      const cached = getCachedRegras(nif);
      if (Object.keys(cached).length) {
        cfg.codigosRegras = Object.assign({}, cached, cfg.codigosRegras || {});
      }
    }
    return cfg;
  }

  function getAutoAjusteEquipa(ym, nif) {
    const a = S.autoAjustes && S.autoAjustes[ym + '|' + nif];
    if (!a) return { wosUnicas: 0, totalEmp: 0, salarioBaseMes: null, servicosDet: [], bonificacoes: [], penalizacoes: [], totalServicos: 0, totalBonif: 0, totalPenal: 0 };
    const servicosDet = Array.isArray(a.servicosDet) ? a.servicosDet : [];
    const bonif = Array.isArray(a.bonificacoes) ? a.bonificacoes : [];
    const penal = Array.isArray(a.penalizacoes) ? a.penalizacoes : [];
    const totalServicos = a.totalServicos != null ? Number(a.totalServicos) : round2(servicosDet.reduce((s, x) => s + Number(x.total || 0), 0));
    const totalBonif = a.totalBonif != null ? Number(a.totalBonif) : round2(bonif.reduce((s, x) => s + Math.abs(Number(x.valor || 0)), 0));
    const totalPenal = a.totalPenal != null ? Number(a.totalPenal) : round2(penal.reduce((s, x) => s + Math.abs(Number(x.valor || 0)), 0));
    const totalEmp = a.totalEmp != null ? Number(a.totalEmp) : round2(servicosDet.reduce((s, x) => s + Number(x.empTotal || 0), 0));
    const wosUnicas = Number(a.wosUnicas || 0);
    const salarioBaseMes = a.salarioBaseMes != null && Number.isFinite(Number(a.salarioBaseMes)) ? round2(Number(a.salarioBaseMes)) : null;
    return { wosUnicas, totalEmp: round2(totalEmp), salarioBaseMes, servicosDet, bonificacoes: bonif, penalizacoes: penal, totalServicos: round2(totalServicos), totalBonif: round2(totalBonif), totalPenal: round2(totalPenal) };
  }

  function getDespesasEquipaMes(ym, nif) {
    const deAll = (S.globalCfg && S.globalCfg.despesasEquipas) ? S.globalCfg.despesasEquipas : {};
    const d = (deAll[ym] && deAll[ym][nif]) ? deAll[ym][nif] : {};
    const combustivel = round2(Number(d.combustivel || 0));
    const segSocial = round2(Number(d.segSocial || 0));
    const vales = round2(Number(d.vales || 0));
    const extras = Array.isArray(d.extras) ? d.extras.map(x => ({
      desc: String(x.desc || 'Despesa'),
      valor: round2(Number(x.valor || 0)),
      descontaEquipa: Boolean(x.descontaEquipa)
    })).filter(x => x.valor > 0) : [];
    const extrasEmpresa = round2(extras.filter(x => !x.descontaEquipa).reduce((s, x) => s + x.valor, 0));
    const extrasDesconto = round2(extras.filter(x => x.descontaEquipa).reduce((s, x) => s + x.valor, 0));
    const custoEmpresa = round2(combustivel + segSocial + extrasEmpresa);
    const descontoEquipa = round2(vales + extrasDesconto);
    const totalDespesas = round2(custoEmpresa + descontoEquipa);
    return { combustivel, segSocial, vales, extras, nota: d.nota || '', custoEmpresa, descontoEquipa, totalDespesas };
  }

  function contratoBadge(contrato) {
    if (contrato === 'valor') return pill('ok', 'Valor Fixo (€)');
    if (contrato === 'fixo') return pill('info', 'Salário Fixo');
    return pill('warn', 'Pontos');
  }

  function getMetaEquipa(nif) {
    const cfg = getTeamCfg(nif);
    const m = S.globalCfg.metas;
    const isInd = cfg.tipoEquipa === 'individual';
    const isVal = cfg.contrato === 'valor';
    let dia = isInd ? (isVal ? m.indValorDia : m.indPontosDia) : (isVal ? m.dupValorDia : m.dupPontosDia);
    let mes = isInd ? (isVal ? m.indValorMes : m.indPontosMes) : (isVal ? m.dupValorMes : m.dupPontosMes);
    if (cfg.metaCustom) {
      if (cfg.metaDia > 0 && cfg.metaMes > 0) { dia = cfg.metaDia; mes = cfg.metaMes; }
      else if (cfg.metaMes > 0) { mes = cfg.metaMes; dia = round2(mes / 22); }
      else if (cfg.metaDia > 0) { dia = cfg.metaDia; mes = round2(dia * 22); }
    }
    const sem = round2(mes / 4.33);
    return { modo: cfg.contrato, tipoEquipa: cfg.tipoEquipa, metaCustom: cfg.metaCustom, dia: round2(dia), sem, mes: round2(mes) };
  }

  function calcWoValorEuro(w, cfgOverride) {
    if (!w || w.estado !== 'concluida') return { previsto: 0, validado: 0, efetivo: 0 };
    const cfg = cfgOverride || getTeamCfg(w.equipa);
    const base = (cfg.valores && cfg.valores[w.tipo] != null) ? Number(cfg.valores[w.tipo]) : (S.globalCfg.valoresPadrao[w.tipo] || 0);
    const multHorario = cfg.acrescimoHorario ? analisarRegrasHorario(w.enviadoEm || (w.data + 'T10:00')).mult : 1;
    const previsto = round2(base * multHorario);
    let validado = 0;
    if (faturavel(w)) {
      const fator = Number(w.pontos) > 0 ? (Number(w.validados || 0) / Number(w.pontos)) : 1;
      validado = round2(previsto * fator);
    }
    const efetivo = w.pendencia ? 0 : (w.validada ? validado : previsto);
    return { previsto, validado, efetivo };
  }

  function calcWoUnidadeEquipa(w, nifOverride) {
    const nif = nifOverride || (w ? w.equipa : '');
    const cfg = getTeamCfg(nif);
    if (!w || w.estado !== 'concluida') return { modo: cfg.contrato, previsto: 0, validado: 0, efetivo: 0 };
    if (cfg.contrato === 'valor') {
      const v = calcWoValorEuro(w, cfg);
      return { modo: 'valor', previsto: v.previsto, validado: v.validado, efetivo: v.efetivo };
    }
    const previsto = round2(Number(w.pontos || 0));
    const validado = faturavel(w) ? round2(Number(w.validados || 0)) : 0;
    const efetivo = w.pendencia ? 0 : (w.validada ? validado : previsto);
    return { modo: 'pontos', previsto, validado, efetivo };
  }

  function calcPremioPontos(pts) {
    if (pts >= 530) return { valor: 650, faixa: '≥ 530 pts (Escalão Máximo)' };
    if (pts >= 430) return { valor: 500, faixa: '430 a 529,9 pts' };
    if (pts >= 330) return { valor: 240, faixa: '330 a 429,9 pts' };
    return { valor: 0, faixa: 'Abaixo de 330 pts (faltam ' + fmtPts(Math.max(0, 330 - pts)) + ' pts p/ 240 €)' };
  }

  function svgRing(pctRaw, sizeSm) {
    const pct = Math.max(0, Number(pctRaw || 0));
    const clamped = Math.min(100, pct);
    const r = 44, c = 2 * Math.PI * r;
    const off = round2(c * (1 - clamped / 100));
    const cls = pct >= 100 ? 'ok' : pct >= 70 ? '' : 'warn';
    const pctTxt = Math.round(pct) + '%';
    return '<div class="ring-box">' +
      '<svg class="ring-svg' + (sizeSm ? ' sm' : '') + '" viewBox="0 0 100 100" aria-hidden="true">' +
      '<circle class="ring-bg" cx="50" cy="50" r="' + r + '"></circle>' +
      '<circle class="ring-fg ' + cls + '" cx="50" cy="50" r="' + r + '" stroke-dasharray="' + round2(c) + '" stroke-dashoffset="' + off + '"></circle>' +
      '</svg>' +
      '<div class="ring-lbl' + (sizeSm ? ' sm' : '') + '"><strong>' + pctTxt + '</strong><span>Meta</span></div></div>';
  }

  function statusSaudePill(pct) {
    if (pct >= 100) return pill('ok', 'Meta Saudável Atingida');
    if (pct >= 75) return pill('info', 'Ritmo Saudável');
    if (pct >= 45) return pill('warn', 'Em evolução');
    return pill('bad', 'Abaixo da Meta Saudável');
  }

  const S = {
    empreiteiras: EMPREITEIRAS_BASE.slice(),
    globalCfg: cloneObj(DEFAULT_GLOBAL_CFG),
    wos: [], users: [], fechados: {}, autoAjustes: {}, finEmpresa: {},
    mes: agoraTs().slice(0, 7), relMes: agoraTs().slice(0, 7),
    relPeriodo: 'diario', relDiaSel: agoraTs().slice(0, 10),
    incFechado: false, cfgOpenNif: null,
    autoTab: 'empreiteira', cfgTab: 'equipas',
    autoDetalheNif: null,
    meta: 90, user: null, sel: null, detMsg: null, limite: 40, copiaTxt: null, falhas: {}, nova: null,
    impEq: null, confRaw: null, confIgnoredTeams: {}, confManualAjustes: {}, confTempRegras: {},
    confDupDecision: {}, confSemRegDecision: {}, minPeriodo: 'mes', tecRankModo: 'valor',
    incMes: '', finChartModo: 'mensal', finChartPeriodo: 6, finDetalheNif: null,
    finOpenServ: null, autoOpenServ: null, tecOpenServ: null, minTipoFiltro: '',
    woSort: 'data', confTransfers: {}, confFixedOverride: {}, confOpenRub: null,
    despModal: null, kpiDrill: null, chartDrill: null, penPeriodo: 'mes', penEmp: '',
    prodPeriodo: 'diario', prodEmp: '', prodEq: '', prodDia: '', prodDonutModo: 'producao',
    prodSelNif: '', finHistMes: 'todos', finHistTipo: 'todos', cfgTempPct: {},
    confOpenTeam: null, conferencia: null, wizard: null
  };

  function saveLocalPrefs() {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify({ empreiteiras: S.empreiteiras, fechados: S.fechados })); } catch (e) {}
  }
  const THEME_KEY = 'wo-imperio-theme';
  function aplicarTema(mode) {
    const m = (mode === 'light' || mode === 'dark') ? mode : 'dark';
    document.documentElement.setAttribute('data-theme', m);
    try { localStorage.setItem(THEME_KEY, m); } catch (e) {}
  }
  function initTema() {
    let saved = '';
    try { saved = localStorage.getItem(THEME_KEY) || ''; } catch (e) {}
    if (saved === 'light' || saved === 'dark') aplicarTema(saved);
    else aplicarTema(window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  }
  function toggleTema() {
    const cur = document.documentElement.getAttribute('data-theme') || 'dark';
    aplicarTema(cur === 'dark' ? 'light' : 'dark');
  }
  function loadLocalPrefs() {
    initTema();
    try {
      const d = JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null');
      if (d) {
        if (Array.isArray(d.empreiteiras) && d.empreiteiras.length) S.empreiteiras = d.empreiteiras;
        if (d.fechados) S.fechados = d.fechados;
      }
    } catch (e) {}
  }

  function setSyncMsg(txt, cls) {
    const b = $('#sync-banner'), t = $('#sync-txt');
    if (!b || !t) return;
    b.hidden = false;
    t.textContent = txt;
    b.style.borderColor = cls === 'bad' ? 'var(--bad)' : cls === 'ok' ? 'var(--ok)' : 'var(--line)';
  }

  async function sincronizarNotion(silencioso) {
    const st = $('#boot-status');
    const tok = getAuthToken();
    if (!tok) { if (st) st.hidden = true; return; }
    if (!silencioso && st) { st.hidden = false; st.className = 'msg info'; st.textContent = 'A carregar dados da sessão…'; }
    setSyncMsg('A sincronizar com o Notion…');
    try {
      const flushed = await flushOfflineQueue();
      const res = await apiCall('bootstrap');
      S.users = res.users || [];
      S.wos = res.wos || [];
      if (res.fechados && typeof res.fechados === 'object') S.fechados = res.fechados;
      if (res.autoAjustes && typeof res.autoAjustes === 'object') S.autoAjustes = res.autoAjustes;
      if (res.finEmpresa && typeof res.finEmpresa === 'object') S.finEmpresa = res.finEmpresa;
      if (res.globalCfg && typeof res.globalCfg === 'object') {
        S.globalCfg = Object.assign(cloneObj(DEFAULT_GLOBAL_CFG), res.globalCfg);
        S.globalCfg.valoresPadrao = Object.assign({}, DEFAULT_GLOBAL_CFG.valoresPadrao, res.globalCfg.valoresPadrao || {});
        S.globalCfg.metas = Object.assign({}, DEFAULT_GLOBAL_CFG.metas, res.globalCfg.metas || {});
        S.meta = S.globalCfg.metas.taxaSucesso;
        const metaInp = $('#meta');
        if (metaInp) metaInp.value = S.meta;
      }
      S.empreiteiras = Array.from(new Set(
        EMPREITEIRAS_BASE.concat(S.empreiteiras, S.users.map(u => u.empreiteira), S.wos.map(w => w.empreiteira)).filter(Boolean)
      ));
      saveLocalPrefs();
      if (flushed > 0) setSyncMsg(flushed + ' WO(s) pendentes offline sincronizadas com o Notion!', 'ok');
      if (st) st.hidden = true;
      setSyncMsg('Sincronizado com o Notion (' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) + ').', 'ok');
      popularSelects();
      if (res.me && res.me.ativo) {
        if (!S.user) entrar(res.me);
        else { S.user = res.me; renderAll(); }
      } else { sair(); }
    } catch (err) {
      if (st) st.hidden = true;
      setSyncMsg('Erro de ligação ao Notion: ' + err.message, 'bad');
    }
  }

  const byId = id => S.wos.find(w => w.id === id);
  const woEmpreiteira = w => w.empreiteira || eqEmp(w.equipa);
  const chaveAuto = (ym, emp) => ym + '|' + emp;
  const bloqueada = w => !!S.fechados[chaveAuto(w.data.slice(0, 7), woEmpreiteira(w))];
  const wosMes = () => S.wos.filter(w => w.data.startsWith(S.mes));
  const aberta = w => w.estado === 'agendada' || w.estado === 'curso';
  const porValidar = w => !aberta(w) && w.validada === false && !w.pendencia;
  const faturavel = w => w.estado === 'concluida' && w.validada !== false && !w.pendencia;
  function findSerial(s, mov, excetoWo) {
    for (const w of S.wos) { if (w.id === excetoWo) continue; const e = w.equip.find(x => x.serial === s && x.mov === mov); if (e) return { w, e }; }
    return null;
  }

  function atualizarBadges() {
    const adminPend = S.wos.filter(w => w.pendencia).length;
    const bAdmin = $('#badge-admin-pend');
    if (bAdmin) { bAdmin.textContent = adminPend; bAdmin.hidden = adminPend === 0; }
    if (S.user && S.user.papel === 'tecnico') {
      const tecPend = S.wos.filter(w => (w.equipa === S.user.nif || w.registadoPor === S.user.nif) && w.pendencia).length;
      const bTec = $('#badge-tec-pend');
      if (bTec) { bTec.textContent = tecPend; bTec.hidden = tecPend === 0; }
    }
  }

  function renderBonusPenalBoxes(bonifArr, penalArr, totalBonif, totalPenal, emptyMsg) {
    const bList = Array.isArray(bonifArr) ? bonifArr : [];
    const pList = Array.isArray(penalArr) ? penalArr : [];
    const empTxt = emptyMsg || 'Nenhuma.';
    return '<div class="bp-grid">' +
      '<div class="bonus-box"><strong style="color:var(--ok)">Bonificações &amp; Adicionais (+ ' + fmtEur(totalBonif || 0) + ')</strong>' +
      (bList.length ? bList.map(b => '<div class="bp-row"><span>' + esc(b.desc) + '</span><strong style="color:var(--ok)">+' + fmtEur(b.valor) + '</strong></div>').join('') : '<span class="small muted">' + esc(empTxt) + '</span>') +
      '</div>' +
      '<div class="penal-box"><strong style="color:var(--bad)">Penalizações (- ' + fmtEur(totalPenal || 0) + ')</strong>' +
      (pList.length ? pList.map(p => '<div class="bp-row"><span>' + esc(p.desc) + '</span><strong style="color:var(--bad)">-' + fmtEur(p.valor) + '</strong></div>').join('') : '<span class="small muted">' + esc(empTxt) + '</span>') +
      '</div></div>';
  }

  Object.assign(window.ImpApp, {
    MESES, EMPREITEIRAS_BASE, TIPOS, ESTADOS, LEITURAS, TIPOS_EQ, MOTIVOS, SERIAL_RE,
    LOCAL_KEY, TOKEN_KEY, REGRAS_CACHE_KEY, OFFLINE_QUEUE_KEY, DEFAULT_GLOBAL_CFG, THEME_KEY,
    S, $, esc, ratio, fmtPts, fmtPct, fmtData, mesLabel, equipasAtivas, getEquipaByNif,
    eqNome, eqCurto, eqEmp, pill, pad, round2, cloneObj, fmtEur, fmtUnid, fmtUnidCurto,
    getCachedRegras, setCachedRegras, getAuthToken, setAuthToken, apiCall, nifValido,
    formatarLocalTs, agoraTs, getOfflineQueue, setOfflineQueue, flushOfflineQueue,
    analisarRegrasHorario, calcularPontosWo, sugerirRegraPorPerfilBrigada,
    normalizeTeamCfgClient, getTeamCfg, getAutoAjusteEquipa, getDespesasEquipaMes,
    contratoBadge, getMetaEquipa, calcWoValorEuro, calcWoUnidadeEquipa, calcPremioPontos,
    svgRing, statusSaudePill, saveLocalPrefs, aplicarTema, initTema, toggleTema,
    loadLocalPrefs, setSyncMsg, sincronizarNotion, byId, woEmpreiteira, chaveAuto,
    bloqueada, wosMes, aberta, porValidar, faturavel, findSerial, atualizarBadges,
    renderBonusPenalBoxes
  });
})();
