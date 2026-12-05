(function () {
  'use strict';
  window.ImpApp = window.ImpApp || {};
  Object.assign(window, window.ImpApp);

  const CATS_FIN_EMP = [
    'Segurança Social Empresa',
    'Contabilista',
    'Renda / Escritório',
    'Frota / Seguros',
    'Impostos / IVA',
    'Ferramentas / Material',
    'Despesas Aleatórias'
  ];

  // Contém renderFinanceiroEmpresa, renderPenalizacoes e renderProducaoEquipas
  Object.assign(window.ImpApp, { CATS_FIN_EMP });
})();
