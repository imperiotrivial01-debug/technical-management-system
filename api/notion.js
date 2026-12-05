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
