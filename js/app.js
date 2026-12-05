(function () {
  'use strict';
  window.ImpApp = window.ImpApp || {};
  Object.assign(window, window.ImpApp);

  const VISTAS = {
    escritorio: ['painel', 'financeiro', 'penalizacoes', 'producao', 'wos', 'equipamentos', 'autos', 'tecnicos', 'config'],
    tecnico: ['nova', 'minhas', 'pendencias', 'relatorio']
  };

  function msgTxt(el, t, m) {
    if (el) el.innerHTML = '<div class="msg ' + t + '">' + esc(m) + '</div>';
  }
  const SENHA_OK = s => s.length >= 8 && /[A-Za-z]/.test(s) && /\d/.test(s);

  // Contém renderAll, vista, popularSelects, entrar, sair, fazerLogin, primeiroAcesso, agir e listeners globais
  Object.assign(window.ImpApp, { VISTAS, msgTxt, SENHA_OK });
})();
