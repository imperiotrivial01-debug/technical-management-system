<!doctype html>
<html lang="pt-PT">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Gestão de WOs · Império Trivial</title>
<link rel="manifest" href="/manifest.json">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icon.svg">
<meta name="theme-color" content="#D2490A">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Império WOs">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Space+Grotesk:wght@600;700&display=swap">
<style>
  :root {
    --bg: #F5F4F2; --surface: #FFFFFF; --surface-2: #EEECE8; --line: #DAD6CF;
    --fg: #1C1A17; --muted: #66615A;
    --accent: #D2490A; --accent-ink: #B13D07; --accent-soft: #FCE8DC; --on-accent: #FFFFFF;
    --ok: #1B6E46; --ok-soft: #DCF0E5; --warn: #8A5A00; --warn-soft: #FAEDCB;
    --bad: #B0261B; --bad-soft: #FADFDB; --info: #1F5C99; --info-soft: #DDEAF7;
    --font-body: "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;
    --font-head: "Space Grotesk", "Inter", system-ui, sans-serif;
    --font-mono: "JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace;
    color-scheme: light;
    box-sizing: border-box;
    padding-top: env(safe-area-inset-top, 0px);
    padding-bottom: env(safe-area-inset-bottom, 0px);
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #121110; --surface: #1B1A18; --surface-2: #262421; --line: #373430;
      --fg: #F1EFEC; --muted: #A5A097;
      --accent: #FF7A3D; --accent-ink: #FF9A66; --accent-soft: #3A2417; --on-accent: #1A0D05;
      --ok: #5CCB92; --ok-soft: #153325; --warn: #E8B650; --warn-soft: #3A2F12;
      --bad: #FF8F84; --bad-soft: #3E1D19; --info: #7DB6F0; --info-soft: #17283A;
      color-scheme: dark;
    }
  }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }
  body {
    margin: 0;
    background: var(--bg); color: var(--fg);
    font: 400 14px/1.5 var(--font-body);
    padding-left: max(16px, env(safe-area-inset-left, 0px));
    padding-right: max(16px, env(safe-area-inset-right, 0px));
    padding-block: 16px 40px;
  }
  .wrap { max-width: 1180px; margin: 0 auto; display: grid; gap: 14px; }
  :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  h1, h2, h3 { font-family: var(--font-head); margin: 0; text-wrap: balance; }
  h2 { font-size: 17px; letter-spacing: -0.2px; }
  h3 { font-size: 14px; }
  .num, td.n, th.n { font-variant-numeric: tabular-nums; }
  .mono { font-family: var(--font-mono); font-size: 13px; }
  .muted { color: var(--muted); }
  .small { font-size: 12px; }

  .top { display: flex; flex-wrap: wrap; gap: 12px 20px; align-items: center; justify-content: space-between; }
  .brand { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .brand svg { width: 38px; height: 38px; flex-shrink: 0; }
  .brand .name { font: 700 20px/1.15 var(--font-head); letter-spacing: -0.3px; }
  .brand .sub { font-size: 12px; color: var(--muted); }
  .ctl { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  label { font-size: 12px; font-weight: 600; color: var(--muted); }
  input, select, textarea, button { font: inherit; }
  input, select, textarea {
    background: var(--surface); color: var(--fg); border: 1px solid var(--line);
    border-radius: 8px; padding: 8px 10px; min-height: 36px; min-width: 0;
  }
  input:focus, select:focus, textarea:focus { border-color: var(--accent); }

  .tabs { display: flex; gap: 4px; flex-wrap: wrap; border-bottom: 1px solid var(--line); }
  .tabs a { padding: 9px 14px; text-decoration: none; color: var(--muted); font-weight: 600; border-bottom: 2px solid transparent; margin-bottom: -1px; display: inline-flex; align-items: center; gap: 6px; }
  .tabs a:hover { color: var(--fg); }
  .tabs a[aria-current="page"] { color: var(--accent-ink); border-bottom-color: var(--accent); }
  .badge-cnt { background: var(--bad); color: #fff; font-size: 11px; font-weight: 700; padding: 1px 6px; border-radius: 999px; }

  .sync-bar {
    display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; justify-content: space-between;
    background: var(--surface-2); color: var(--fg); border: 1px solid var(--line); border-radius: 8px; padding: 8px 12px; font-size: 12.5px;
  }

  .panel { background: var(--surface); border: 1px solid var(--line); border-radius: 10px; padding: 16px; min-width: 0; }
  .panel-head { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; justify-content: space-between; margin-bottom: 12px; }
  .stack { display: grid; gap: 14px; }
  .cols { display: grid; gap: 14px; grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr); }
  @media (max-width: 860px) { .cols { grid-template-columns: minmax(0, 1fr); } }

  .kpis { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); }
  .kpi { background: var(--surface); border: 1px solid var(--line); border-radius: 10px; padding: 14px 16px; }
  .kpi .l { font-size: 12px; color: var(--muted); font-weight: 600; }
  .kpi .v { font: 700 28px/1.2 var(--font-head); letter-spacing: -0.5px; font-variant-numeric: tabular-nums; margin-top: 2px; }
  .kpi .s { font-size: 12px; color: var(--muted); margin-top: 2px; }

  .tw { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.6px; color: var(--muted); font-weight: 600; padding: 8px 10px; border-bottom: 1px solid var(--line); white-space: nowrap; }
  td { padding: 9px 10px; border-bottom: 1px solid var(--line); vertical-align: middle; }
  tr:last-child td { border-bottom: 0; }
  th.n, td.n { text-align: right; }
  tfoot td { font-weight: 700; border-top: 2px solid var(--line); border-bottom: 0; }
  td .linkbtn { background: none; border: 0; padding: 0; color: var(--accent-ink); font: 600 13px var(--font-mono); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
  tr.sel td { background: var(--accent-soft); }

  .pill { display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: 12px; font-weight: 600; white-space: nowrap; }
  .pill.ok { background: var(--ok-soft); color: var(--ok); }
  .pill.bad { background: var(--bad-soft); color: var(--bad); }
  .pill.warn { background: var(--warn-soft); color: var(--warn); }
  .pill.info { background: var(--info-soft); color: var(--info); }
  .pill.mut { background: var(--surface-2); color: var(--muted); }

  .bar { display: flex; align-items: center; gap: 8px; min-width: 130px; }
  .bar .track { flex: 1; height: 8px; background: var(--surface-2); border-radius: 4px; overflow: hidden; min-width: 60px; }
  .bar .fill { height: 100%; border-radius: 4px; background: var(--ok); }
  .bar .fill.bad { background: var(--bad); }
  .bar .fill.acc { background: var(--accent); }
  .bar .t { font-variant-numeric: tabular-nums; min-width: 52px; text-align: right; font-weight: 600; }

  .btn { background: var(--surface); color: var(--fg); border: 1px solid var(--line); border-radius: 8px; padding: 8px 14px; min-height: 36px; font-weight: 600; cursor: pointer; }
  .btn:hover { border-color: var(--accent); }
  .btn.pri { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
  .btn.pri:hover { filter: brightness(1.08); }
  .btn.danger { color: var(--bad); }
  .btn.danger:hover { border-color: var(--bad); background: var(--bad-soft); }
  .btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .btn.sm { padding: 4px 10px; min-height: 28px; font-size: 12.5px; }
  .btn.lg { min-height: 52px; font-size: 16px; padding: 12px 18px; }
  .btn.block { width: 100%; }

  .toolbar { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-end; }
  .field { display: grid; gap: 4px; }
  .grid-form { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); align-items: end; }

  .msg { padding: 10px 12px; border-radius: 8px; font-weight: 500; }
  .msg.ok { background: var(--ok-soft); color: var(--ok); }
  .msg.bad { background: var(--bad-soft); color: var(--bad); }
  .msg.warn { background: var(--warn-soft); color: var(--warn); }
  .msg.info { background: var(--info-soft); color: var(--info); }

  .facts { display: grid; gap: 10px 18px; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); margin: 10px 0 14px; }
  .facts dt { font-size: 11px; text-transform: uppercase; letter-spacing: 0.6px; color: var(--muted); font-weight: 600; }
  .facts dd { margin: 0; font-weight: 500; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .hr { border-top: 1px solid var(--line); margin: 14px 0; }
  .empty { color: var(--muted); padding: 14px 4px; }
  textarea.copy { width: 100%; min-height: 110px; font: 12px var(--font-mono); background: var(--surface-2); color: var(--fg); border: 1px solid var(--line); border-radius: 8px; padding: 8px; }

  .rules-box { background: var(--surface-2); border-radius: 8px; padding: 10px 12px; font-size: 12.5px; display: grid; gap: 4px; }

  /* Login */
  .login { max-width: 420px; margin: 24px auto 0; width: 100%; }
  .login form { display: grid; gap: 14px; }
  .login input { min-height: 48px; font-size: 18px; }
  .linkish { background: none; border: 0; color: var(--accent-ink); font-weight: 600; cursor: pointer; padding: 4px 0; text-decoration: underline; text-underline-offset: 3px; text-align: left; font-size: 12.5px; }

  /* Fluxo do técnico */
  .tech { max-width: 640px; margin: 0 auto; width: 100%; display: grid; gap: 14px; }
  .tech input[type="text"], .tech input[type="search"], .tech select, .tech textarea { min-height: 46px; font-size: 15px; }
  .opts { display: grid; gap: 10px; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); }
  .opt { display: block; cursor: pointer; }
  .opt input { position: absolute; opacity: 0; pointer-events: none; }
  .opt span { padding: 14px 12px; border: 2px solid var(--line); border-radius: 10px; font: 600 15px var(--font-body); color: var(--fg); background: var(--surface); text-align: center; min-height: 54px; display: flex; flex-direction: column; justify-content: center; }
  .opt small { display: block; font-weight: 400; font-size: 12px; color: var(--muted); margin-top: 2px; }
  .opt input:checked + span { border-color: var(--accent); background: var(--accent-soft); }
  .opt input:focus-visible + span { outline: 2px solid var(--accent); outline-offset: 2px; }
  .opt.good input:checked + span { border-color: var(--ok); background: var(--ok-soft); }
  .opt.badc input:checked + span { border-color: var(--bad); background: var(--bad-soft); }
  .steps { display: flex; gap: 6px; }
  .steps i { flex: 1; height: 5px; border-radius: 3px; background: var(--line); }
  .steps i.on { background: var(--accent); }
  .qlabel { font: 700 15px var(--font-head); margin-bottom: 8px; display: block; color: var(--fg); }
  .qlabel em { color: var(--bad); font-style: normal; }
  .eqitem { display: flex; gap: 10px; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--line); }
  .eqitem:last-child { border-bottom: 0; }
  .eqitem img, .thumb { width: 54px; height: 54px; object-fit: cover; border-radius: 8px; border: 1px solid var(--line); background: var(--surface-2); flex-shrink: 0; }
  .eqitem .info { flex: 1; min-width: 0; }
  .eqitem .mono { overflow-wrap: anywhere; }
  .capture { border: 2px dashed var(--line); border-radius: 12px; padding: 14px; display: grid; gap: 12px; background: var(--surface-2); }
  .preview { width: 100%; max-height: 260px; object-fit: contain; border-radius: 8px; background: #000; }
  .codes { display: flex; gap: 8px; flex-wrap: wrap; }
  .pend-card { border: 1px solid var(--bad); background: var(--surface); border-radius: 10px; padding: 14px; display: grid; gap: 10px; }
  @media (prefers-reduced-motion: reduce) { * { transition: none !important; scroll-behavior: auto !important; } }
</style>
<script src="https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js"></script>
</head>
<body>

<div class="wrap">
  <header class="top">
    <div class="brand">
      <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
        <circle cx="50" cy="50" r="24" stroke="#F26522" stroke-width="4"/>
        <path d="M50 26V10M50 74V90M26 50H10M74 50H90M33 33L21 21M67 67L79 79M67 33L79 21M33 67L21 79" stroke="#F26522" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="50" cy="10" r="3.5" fill="#F26522"/><circle cx="50" cy="90" r="3.5" fill="#F26522"/>
        <circle cx="10" cy="50" r="3.5" fill="#F26522"/><circle cx="90" cy="50" r="3.5" fill="#F26522"/>
      </svg>
      <div>
        <div class="name">Gestão de WOs</div>
        <div class="sub">Império Trivial · Ligado ao Notion</div>
      </div>
    </div>
    <div class="ctl" id="ctl-user" hidden>
      <span id="user-nome" class="small muted"></span>
      <span id="mes-wrap" class="row" style="gap:6px"><label for="mes">Mês</label><select id="mes"></select></span>
      <button type="button" class="btn sm" data-act="sync-notion" title="Atualizar dados do Notion">Atualizar</button>
      <button type="button" class="btn sm" data-act="sair">Sair</button>
    </div>
  </header>

  <!-- LOGIN -->
  <section id="login" class="login panel" aria-label="Acesso">
    <h2 style="margin-bottom:14px" id="login-titulo">Entrar</h2>
    <div id="boot-status" class="msg info" style="margin-bottom:12px" hidden>A verificar sessão…</div>
    <form id="login-form" autocomplete="on">
      <div class="field"><label for="l-nif">NIF</label><input id="l-nif" type="text" inputmode="numeric" maxlength="9" autocomplete="username" placeholder="9 dígitos"></div>
      <div class="field"><label for="l-senha">Palavra-passe</label><input id="l-senha" type="password" autocomplete="current-password"></div>
      <button type="submit" class="btn pri lg block" id="btn-entrar">Entrar</button>
      <div id="l-msg" role="status" aria-live="polite"></div>
      <button type="button" class="linkish" data-act="ver-primeiro">Primeiro acesso? Criar palavra-passe</button>
    </form>
    <form id="pa-form" autocomplete="off" hidden>
      <p class="muted" style="margin:0">O administrador tem de ter registado o seu NIF no Notion. Depois escolhe aqui a sua palavra-passe.</p>
      <div class="field"><label for="p-nif">NIF</label><input id="p-nif" type="text" inputmode="numeric" maxlength="9" placeholder="9 dígitos"></div>
      <div class="field"><label for="p-s1">Nova palavra-passe (mínimo 8 caracteres, com letras e números)</label><input id="p-s1" type="password" autocomplete="new-password"></div>
      <div class="field"><label for="p-s2">Repetir palavra-passe</label><input id="p-s2" type="password" autocomplete="new-password"></div>
      <button type="submit" class="btn pri lg block">Criar acesso</button>
      <div id="p-msg" role="status" aria-live="polite"></div>
      <button type="button" class="linkish" data-act="ver-login">Já tenho acesso</button>
    </form>
  </section>

  <div id="app" hidden>
    <nav class="tabs" aria-label="Secções" style="margin-bottom:14px">
      <a id="t-painel" data-papel="escritorio" href="#painel">Painel</a>
      <a id="t-wos" data-papel="escritorio" href="#wos">WOs <span id="badge-admin-pend" class="badge-cnt" hidden>0</span></a>
      <a id="t-equipamentos" data-papel="escritorio" href="#equipamentos">Equipamentos</a>
      <a id="t-autos" data-papel="escritorio" href="#autos">Autos &amp; Conferência</a>
      <a id="t-tecnicos" data-papel="escritorio" href="#tecnicos">Equipas &amp; Utilizadores</a>
      <a id="t-nova" data-papel="tecnico" href="#nova">Nova WO</a>
      <a id="t-minhas" data-papel="tecnico" href="#minhas">As minhas WOs</a>
      <a id="t-pendencias" data-papel="tecnico" href="#pendencias">Pendências / Correções <span id="badge-tec-pend" class="badge-cnt" hidden>0</span></a>
      <a id="t-relatorio" data-papel="tecnico" href="#relatorio">Relatório mensal</a>
    </nav>

    <div class="sync-bar" id="sync-banner" role="status" style="margin-bottom:14px" hidden>
      <span id="sync-txt">Sincronizado com o Notion.</span>
    </div>

    <main>
      <!-- PAINEL (COM FILTRO POR TÉCNICO / EQUIPA) -->
      <section id="v-painel" class="stack" aria-label="Painel" hidden>
        <div class="panel">
          <div class="toolbar">
            <div class="field" style="flex:1 1 240px">
              <label for="p-fil-tec">Visualizar Equipa / Técnico</label>
              <select id="p-fil-tec"></select>
            </div>
            <div class="field">
              <label for="meta">Meta de sucesso (%)</label>
              <input id="meta" type="number" min="0" max="100" step="1" value="90" style="width:90px">
            </div>
          </div>
        </div>
        <div id="painel-kpis" class="kpis"></div>
        <div class="cols">
          <div class="panel">
            <div class="panel-head">
              <h2>Taxa de sucesso e pontos por equipa</h2>
            </div>
            <div id="painel-equipas" class="tw"></div>
            <p class="small muted" style="margin:10px 0 0"><strong>Regra de Ouro:</strong> Contam apenas serviços validados no auto sem retorno ou retrabalho técnico.</p>
          </div>
          <div class="panel"><div class="panel-head"><h2>Motivos de insucesso</h2></div><div id="painel-motivos"></div></div>
        </div>
      </section>

      <!-- WOs -->
      <section id="v-wos" class="stack" aria-label="Ordens de trabalho" hidden>
        <div class="panel">
          <div class="toolbar">
            <div class="field" style="flex:1 1 200px"><label for="f-q">Pesquisar</label><input id="f-q" type="search" placeholder="Número da WO ou localidade" autocomplete="off"></div>
            <div class="field"><label for="f-emp">Empreiteira</label><select id="f-emp"></select></div>
            <div class="field"><label for="f-eq">Equipa (Técnico)</label><select id="f-eq"></select></div>
            <div class="field"><label for="f-es">Estado</label>
              <select id="f-es">
                <option value="">Todos</option>
                <option value="pendencia">Com pendência / justificada</option>
                <option value="validar">Por validar</option>
                <option value="agendada">Agendada</option>
                <option value="curso">Em curso</option>
                <option value="concluida">Concluída</option>
                <option value="insucesso">Insucesso</option>
              </select>
            </div>
            <button type="button" class="btn pri" data-act="nova">Nova WO</button>
          </div>
          <form id="nova-form" hidden style="margin-top:14px">
            <div class="hr" style="margin-top:0"></div>
            <div class="grid-form">
              <div class="field"><label for="nw-tipo">Tipo de Serviço</label><select id="nw-tipo"></select></div>
              <div class="field"><label for="nw-equipa">Equipa (Técnico)</label><select id="nw-equipa"></select></div>
              <div class="field"><label for="nw-data">Data</label><input id="nw-data" type="date" required></div>
              <div class="field"><label for="nw-hora">Hora prevista</label><input id="nw-hora" type="time" value="10:00" required></div>
              <div class="field"><label for="nw-local">Localidade</label><input id="nw-local" type="text" placeholder="Ex.: Maia" required></div>
              <div class="row"><button type="submit" class="btn pri">Criar WO</button><button type="button" class="btn" data-act="nova">Cancelar</button></div>
            </div>
            <div id="nova-msg" role="status" style="margin-top:10px"></div>
          </form>
        </div>
        <div id="wo-detalhe"></div>
        <div class="panel"><div id="wo-lista" class="tw"></div></div>
      </section>

      <!-- EQUIPAMENTOS (COM BUSCADOR) -->
      <section id="v-equipamentos" class="stack" aria-label="Equipamentos" hidden>
        <div id="eq-kpis" class="kpis"></div>
        <div class="panel">
          <div class="panel-head"><h2>Buscador de Equipamentos</h2></div>
          <div class="toolbar" style="margin-bottom:12px">
            <div class="field" style="flex:1 1 240px"><label for="e-q">Pesquisar por Nº de Série, WO, Tipo ou Equipa</label><input id="e-q" type="search" placeholder="Ex.: ONT8A9F..., WO-202611..." autocomplete="off"></div>
            <div class="field"><label for="e-mov">Movimento</label>
              <select id="e-mov"><option value="">Todos</option><option value="instalado">Instalados</option><option value="recolhido">Recolhidos</option></select></div>
            <div class="field"><label for="e-lei">Leitura</label>
              <select id="e-lei"><option value="">Todas</option><option value="auto">Automática</option><option value="confirmada">Confirmada pelo técnico</option><option value="manual">Escrita à mão</option></select></div>
          </div>
          <div id="eq-lista" class="tw"></div>
        </div>
      </section>

      <!-- AUTOS & CONFERÊNCIA AUTOMÁTICA EXCEL EMPREITEIRA -->
      <section id="v-autos" class="stack" aria-label="Autos mensais e conferência" hidden>
        <div class="panel">
          <div class="toolbar">
            <div class="field"><label for="a-emp">Empreiteira</label><select id="a-emp"></select></div>
            <div id="a-estado" style="padding-bottom:6px"></div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <h2>Conferência Automática com Auto da Empreiteira (Excel / CSV)</h2>
            <span class="small muted">As WOs com sucesso que coincidirem com o ficheiro da empreiteira são validadas automaticamente</span>
          </div>
          <div class="grid-form">
            <div class="field">
              <label for="excel-in">Carregar ficheiro CSV / Excel exportado</label>
              <input id="excel-in" type="file" accept=".csv,.txt,.tsv">
            </div>
            <div class="row">
              <button type="button" class="btn" data-act="toggle-colar">Colar lista de WOs do Excel</button>
              <button type="button" class="btn sm" data-act="limpar-conf" id="btn-limpar-conf" hidden>Limpar conferência</button>
            </div>
          </div>
          <div id="colar-box" hidden style="margin-top:12px">
            <label for="excel-txt">Cole aqui as linhas ou colunas copiadas do Excel (ex.: WO-202611-0001):</label>
            <textarea id="excel-txt" class="copy" placeholder="Exemplo:&#10;WO-202611-0001;Concluída&#10;WO-202611-0002;Concluída" style="margin-top:6px"></textarea>
            <div class="row" style="margin-top:8px">
              <button type="button" class="btn pri sm" data-act="processar-colar">Comparar e Validar Automaticamente</button>
            </div>
          </div>
          <div id="conf-resultado" style="margin-top:14px"></div>
        </div>

        <div id="auto-tab" class="stack"></div>
      </section>

      <!-- EQUIPAS & UTILIZADORES (COM EMPREITEIRA DISCRETA E EXCLUIR EQUIPA) -->
      <section id="v-tecnicos" class="stack" aria-label="Equipas e utilizadores" hidden>
        <div class="panel">
          <div class="panel-head">
            <h2>Autorizar NIF (Equipa / Utilizador)</h2>
            <button type="button" class="linkish" data-act="toggle-nova-emp">+ Nova empreiteira</button>
          </div>

          <form id="emp-form" class="row" style="margin-bottom:12px;align-items:flex-end" hidden>
            <div class="field" style="flex:0 1 240px"><label for="em-nome">Nome da nova empreiteira</label><input id="em-nome" type="text" placeholder="Ex.: Visabeira"></div>
            <button type="submit" class="btn sm pri">Adicionar</button>
            <button type="button" class="btn sm" data-act="toggle-nova-emp">Fechar</button>
            <span id="emp-msg" class="small"></span>
          </form>

          <form id="tec-form" class="grid-form">
            <div class="field"><label for="tc-papel">Perfil</label>
              <select id="tc-papel">
                <option value="tecnico">Equipa (Técnico)</option>
                <option value="escritorio">Administrador</option>
              </select>
            </div>
            <div class="field"><label for="tc-nome">Nome da Equipa / Técnico</label><input id="tc-nome" type="text" placeholder="Ex.: Equipa 05 · João" required></div>
            <div class="field"><label for="tc-nif">NIF</label><input id="tc-nif" type="text" inputmode="numeric" maxlength="9" placeholder="9 dígitos" required></div>
            <div class="field" id="tc-emp-wrap"><label for="tc-emp">Empreiteira</label><select id="tc-emp"></select></div>
            <div class="field" id="tc-zona-wrap"><label for="tc-zona">Zona</label><input id="tc-zona" type="text" placeholder="Ex.: Porto"></div>
            <div class="row"><button type="submit" class="btn pri" id="btn-auth-nif">Autorizar NIF</button></div>
          </form>
          <div id="tec-msg" role="status" style="margin-top:10px"></div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <h2>Equipas e Utilizadores Registados</h2>
            <div class="field">
              <label for="u-fil-emp">Filtrar por Empreiteira</label>
              <select id="u-fil-emp"></select>
            </div>
          </div>
          <div id="tec-lista" class="tw"></div>
        </div>
      </section>

      <!-- TÉCNICO: NOVA WO -->
      <section id="v-nova" aria-label="Nova WO" hidden>
        <div class="tech" id="nova-body"></div>
        <input type="file" id="foto-in" accept="image/*" capture="environment" hidden>
      </section>

      <!-- TÉCNICO: AS MINHAS WOs (TODAS VISÍVEIS + BUSCADOR) -->
      <section id="v-minhas" aria-label="As minhas WOs" hidden>
        <div class="tech">
          <div class="panel">
            <div class="panel-head">
              <h2>As minhas WOs</h2>
              <span class="small muted" id="min-total-txt"></span>
            </div>
            <div class="field" style="margin-bottom:12px">
              <label for="min-q">Buscar WO ou Número de Série de Equipamento</label>
              <input id="min-q" type="search" placeholder="Pesquisar por número da WO, serviço ou nº de série…" autocomplete="off">
            </div>
            <div id="min-lista"></div>
          </div>
        </div>
      </section>

      <!-- TÉCNICO: PENDÊNCIAS / CORREÇÕES -->
      <section id="v-pendencias" aria-label="Pendências e correções" hidden>
        <div class="tech">
          <div class="panel">
            <div class="panel-head">
              <h2>Pendências &amp; Correções</h2>
              <span class="small muted">WOs não validadas pelo administrador que precisam de justificativa ou comprovativo</span>
            </div>
            <div id="pend-lista" class="stack"></div>
          </div>
        </div>
      </section>

      <!-- TÉCNICO: RELATÓRIO MENSAL -->
      <section id="v-relatorio" aria-label="Relatório mensal do técnico" hidden>
        <div class="tech" id="rel-body"></div>
      </section>
    </main>
  </div>
</div>

<script>
(function () {
  'use strict';

  /* ---------- Tabela de Pontos Império Trivial ---------- */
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

  function getAuthToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; }
  }
  function setAuthToken(tok) {
    try {
      if (tok) localStorage.setItem(TOKEN_KEY, tok);
      else localStorage.removeItem(TOKEN_KEY);
    } catch (e) {}
  }

  /* ---------- API Client (Vercel -> Notion com Bearer Token) ---------- */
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
    const j = await r.json();
    if (r.status === 401 && action !== 'login' && action !== 'firstAccess') {
      sair();
      throw new Error(j.error || 'Sessão expirada. Inicie sessão novamente.');
    }
    if (!r.ok || !j.ok) {
      const err = new Error(j.error || 'Erro de comunicação com o servidor.');
      err.code = j.code;
      throw err;
    }
    return j;
  }

  /* ---------- NIF português (módulo 11) ---------- */
  function nifValido(n) {
    if (!/^\d{9}$/.test(n)) return false;
    const d = n.split('').map(Number); let s = 0;
    for (let i = 0; i < 8; i++) s += d[i] * (9 - i);
    let c = 11 - (s % 11); if (c >= 10) c = 0;
    return c === d[8];
  }

  /* ---------- Utilitários ---------- */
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

  /* ---------- Fila Offline para Técnicos sem Rede ---------- */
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
        // Se for erro de rede, mantém na fila; se for erro definitivo (ex. duplicado), descarta
        if (err.message && (err.message.includes('Failed to fetch') || err.message.includes('NetworkError'))) {
          rest.push(item);
        }
      }
    }
    setOfflineQueue(rest);
    return sent;
  }

  /* ---------- Cálculo de Pontos e Regras Extraordinárias ---------- */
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



  /* ---------- Estado ---------- */
  const S = {
    empreiteiras: EMPREITEIRAS_BASE.slice(),
    wos: [], users: [], fechados: {},
    mes: agoraTs().slice(0, 7), relMes: agoraTs().slice(0, 7),
    meta: 90, user: null, sel: null, detMsg: null, limite: 40, copiaTxt: null, falhas: {}, nova: null,
    conferencia: null
  };

  function saveLocalPrefs() {
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify({ empreiteiras: S.empreiteiras, fechados: S.fechados }));
    } catch (e) {}
  }
  function loadLocalPrefs() {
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
    if (!tok) {
      if (st) st.hidden = true;
      return;
    }
    if (!silencioso && st) { st.hidden = false; st.className = 'msg info'; st.textContent = 'A carregar dados da sessão…'; }
    setSyncMsg('A sincronizar com o Notion…');
    try {
      const flushed = await flushOfflineQueue();
      const res = await apiCall('bootstrap');
      S.users = res.users || [];
      S.wos = res.wos || [];
      if (res.fechados && typeof res.fechados === 'object') {
        S.fechados = res.fechados;
      }
      const empsNotion = Array.from(new Set(
        EMPREITEIRAS_BASE.concat(S.empreiteiras, S.users.map(u => u.empreiteira), S.wos.map(w => w.empreiteira)).filter(Boolean)
      ));
      S.empreiteiras = empsNotion;
      saveLocalPrefs();
      if (flushed > 0) {
        setSyncMsg(flushed + ' WO(s) pendentes offline sincronizadas com o Notion!', 'ok');
      }
      if (st) st.hidden = true;
      setSyncMsg('Sincronizado com o Notion (' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) + ').', 'ok');
      popularSelects();

      if (res.me && res.me.ativo) {
        if (!S.user) {
          entrar(res.me);
        } else {
          S.user = res.me;
          renderAll();
        }
      } else {
        sair();
      }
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

  /* ---------- Badges de Pendências ---------- */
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

  /* ---------- Painel (Admin - com filtro por Técnico/Equipa) ---------- */
  function estatEquipa(lista) {
    const c = lista.filter(w => w.estado === 'concluida').length, i = lista.filter(w => w.estado === 'insucesso').length;
    const fech = lista.filter(w => !aberta(w));
    return {
      total: lista.length, c, i, taxa: ratio(c, c + i),
      pv: round2(lista.reduce((a, w) => a + (faturavel(w) ? Number(w.validados || 0) : 0), 0)),
      pp: round2(fech.reduce((a, w) => a + Number(w.pontos || 0), 0)),
      eq: lista.reduce((a, w) => a + w.equip.length, 0),
      pvd: lista.filter(porValidar).length
    };
  }
  function renderPainel() {
    const filTec = $('#p-fil-tec').value;
    const listaBase = wosMes();
    const lista = filTec ? listaBase.filter(w => w.equipa === filTec) : listaBase;
    const t = estatEquipa(lista), meta = S.meta / 100;

    $('#painel-kpis').innerHTML =
      '<div class="kpi"><div class="l">WOs no mês' + (filTec ? ' (equipa selecionada)' : '') + '</div><div class="v">' + t.total + '</div><div class="s">' + lista.filter(aberta).length + ' abertas · ' + t.pvd + ' por validar</div></div>' +
      '<div class="kpi"><div class="l">Taxa de sucesso</div><div class="v">' + fmtPct(t.taxa) + '</div><div class="s">' + t.c + ' concluídas · ' + t.i + ' insucessos</div></div>' +
      '<div class="kpi"><div class="l">Pontos validados</div><div class="v">' + fmtPts(t.pv) + '</div><div class="s">de ' + fmtPts(t.pp) + ' previstos (' + fmtPct(ratio(t.pv, t.pp)) + ')</div></div>' +
      '<div class="kpi"><div class="l">Equipamentos registados</div><div class="v">' + t.eq + '</div><div class="s">instalados e recolhidos</div></div>';

    const eqsMostrar = filTec ? equipasAtivas().filter(e => e.nif === filTec) : equipasAtivas();
    const linhas = eqsMostrar.map(e => ({ e, s: estatEquipa(listaBase.filter(w => w.equipa === e.nif)) })).sort((a, b) => (b.s.pv - a.s.pv));

    $('#painel-equipas').innerHTML = '<table><thead><tr><th>Equipa</th><th>Empreiteira</th><th>Taxa de sucesso</th><th class="n">WOs</th><th class="n">Pontos validados</th><th>Meta</th></tr></thead><tbody>' +
      linhas.map(({ e, s }) => {
        const ok = s.taxa != null && s.taxa >= meta;
        return '<tr><td><strong>' + esc(e.nome) + '</strong><div class="small muted">' + esc(e.zona || e.nif) + '</div></td>' +
          '<td>' + pill('info', e.empreiteira || '–') + '</td>' +
          '<td><div class="bar"><div class="track"><div class="fill' + (ok ? '' : ' bad') + '" style="width:' + (s.taxa == null ? 0 : Math.round(s.taxa * 100)) + '%"></div></div><span class="t">' + fmtPct(s.taxa) + '</span></div></td>' +
          '<td class="n">' + s.total + '</td><td class="n"><strong>' + fmtPts(s.pv) + '</strong> / ' + fmtPts(s.pp) + '</td>' +
          '<td>' + (s.taxa == null ? pill('mut', 'Sem dados') : ok ? pill('ok', 'Na meta') : pill('bad', 'Abaixo da meta')) + '</td></tr>';
      }).join('') + '</tbody></table>';
    const cont = {}; lista.filter(w => w.estado === 'insucesso').forEach(w => { cont[w.motivo] = (cont[w.motivo] || 0) + 1; });
    const ord = Object.entries(cont).sort((a, b) => b[1] - a[1]), max = ord.length ? ord[0][1] : 1;
    $('#painel-motivos').innerHTML = ord.length ? ord.map(([m, n]) => '<div style="margin-bottom:12px"><div class="row" style="justify-content:space-between"><span>' + esc(m) + '</span><strong class="num">' + n + '</strong></div><div class="bar"><div class="track"><div class="fill acc" style="width:' + Math.round(n / max * 100) + '%"></div></div></div></div>').join('') : '<p class="empty">Sem insucessos neste mês.</p>';
  }

  /* ---------- WOs (administrador) ---------- */
  function filtrar() {
    const q = $('#f-q').value.trim().toLowerCase(), emp = $('#f-emp').value, eq = $('#f-eq').value, es = $('#f-es').value;
    return wosMes().filter(w => (!q || w.id.toLowerCase().includes(q) || w.local.toLowerCase().includes(q)) &&
      (!emp || woEmpreiteira(w) === emp) &&
      (!eq || w.equipa === eq) &&
      (!es || (es === 'pendencia' ? w.pendencia : es === 'validar' ? porValidar(w) : w.estado === es)))
      .sort((a, b) => (a.data === b.data ? (a.id < b.id ? 1 : -1) : a.data < b.data ? 1 : -1));
  }
  function estadoPill(w) {
    const e = ESTADOS[w.estado] || ESTADOS.agendada;
    let out = pill(e.cls, e.nome);
    if (w.pendencia) {
      out += ' ' + pill('bad', w.justificativa ? 'Pendência respondida' : 'Pendência / Não validada');
    } else if (porValidar(w)) {
      out += ' ' + pill('warn', 'Por validar');
    } else if (w.validada && w.estado === 'concluida') {
      out += ' ' + pill('ok', 'Validada');
    }
    if (bloqueada(w)) out += ' <span class="small muted">· bloqueada</span>';
    return out;
  }
  function renderLista() {
    const f = filtrar(), vis = f.slice(0, S.limite);
    if (!f.length) { $('#wo-lista').innerHTML = '<p class="empty">Nenhuma WO encontrada com estes filtros.</p>'; return; }
    $('#wo-lista').innerHTML = '<table><thead><tr><th>WO</th><th>Data / Hora</th><th>Empreiteira</th><th>Serviço</th><th>Equipa</th><th class="n">Pontos</th><th>Regra Horário</th><th>Estado</th></tr></thead><tbody>' +
      vis.map(w => {
        const tsRef = w.enviadoEm || (w.data + 'T10:00');
        const horaStr = tsRef.slice(11, 16);
        const regra = analisarRegrasHorario(tsRef);
        return '<tr class="' + (S.sel === w.id ? 'sel' : '') + '"><td><button type="button" class="linkbtn" data-act="abrir" data-id="' + esc(w.id) + '">' + esc(w.id) + '</button></td>' +
          '<td class="num">' + fmtData(w.data) + ' <span class="muted small">' + esc(horaStr) + '</span></td>' +
          '<td>' + esc(woEmpreiteira(w)) + '<div class="small muted">' + esc(w.local) + '</div></td>' +
          '<td>' + esc((TIPOS[w.tipo] || TIPOS.inst_padrao).nome) + '</td>' +
          '<td>' + esc(eqCurto(w.equipa)) + '</td>' +
          '<td class="n"><strong>' + (faturavel(w) ? fmtPts(w.validados) : '–') + '</strong> / ' + fmtPts(w.pontos) + '</td>' +
          '<td>' + (regra.bonusPct > 0 ? pill('info', regra.etiqueta) : '<span class="small muted">Normal</span>') + '</td>' +
          '<td>' + estadoPill(w) + '</td></tr>';
      }).join('') + '</tbody></table>' +
      '<div class="row" style="justify-content:space-between;margin-top:10px"><span class="small muted">A mostrar ' + vis.length + ' de ' + f.length + ' WOs</span>' + (f.length > vis.length ? '<button type="button" class="btn sm" data-act="mais">Mostrar mais</button>' : '') + '</div>';
  }
  function eqTabela(w) {
    if (!w.equip.length) return '<p class="empty" style="padding:6px 0">' + (w.usouEquip === false && !aberta(w) ? 'Esta WO não usou equipamento.' : 'Sem equipamentos registados.') + '</p>';
    return '<div class="tw"><table><thead><tr><th>Movimento</th><th>Número de série</th><th>Tipo</th><th>Leitura</th><th>Foto</th></tr></thead><tbody>' +
      w.equip.map(x => {
        const l = LEITURAS[x.leitura] || ['mut', '—'];
        return '<tr><td>' + pill(x.mov === 'instalado' ? 'ok' : 'info', x.mov === 'instalado' ? 'Instalado' : 'Recolhido') + '</td><td class="mono">' + esc(x.serial) + '</td><td>' + esc(x.tipo) + '</td><td>' + pill(l[0], l[1]) + '</td>' +
          '<td>' + (x.foto ? '<img class="thumb" style="width:40px;height:40px" alt="Foto da etiqueta" src="' + esc(x.foto) + '">' : x.fotoOk ? '<span class="small muted">Anexada</span>' : '–') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  function renderDetalhe() {
    const el = $('#wo-detalhe'), w = byId(S.sel);
    if (!w) { el.innerHTML = ''; return; }
    const lock = bloqueada(w), ab = aberta(w);
    const tsRef = w.enviadoEm || (w.data + 'T10:00');
    const calc = calcularPontosWo(w.tipo, tsRef);

    let h = '<div class="panel" id="det-panel"><div class="panel-head"><h2><span class="mono">' + esc(w.id) + '</span> ' + estadoPill(w) + '</h2><button type="button" class="btn sm" data-act="fechar-det">Fechar</button></div>' +
      '<dl class="facts"><div><dt>Empreiteira</dt><dd>' + esc(woEmpreiteira(w)) + '</dd></div><div><dt>Serviço</dt><dd>' + esc((TIPOS[w.tipo] || TIPOS.inst_padrao).nome) + ' (' + fmtPts(calc.base) + ' pts base)</dd></div><div><dt>Local</dt><dd>' + esc(w.local) + '</dd></div>' +
      '<div><dt>Data e Hora</dt><dd>' + esc(w.data.split('-').reverse().join('/')) + ' às ' + esc(tsRef.slice(11, 16)) + (w.fonteHora ? ' <span class="small muted">(' + esc(w.fonteHora) + ')</span>' : '') + '</dd></div>' +
      '<div><dt>Regra Aplicada</dt><dd>' + pill(calc.bonusPct > 0 ? 'info' : 'mut', calc.etiqueta) + '</dd></div>' +
      '<div><dt>Equipa (NIF)</dt><dd>' + esc(eqNome(w.equipa)) + '</dd></div>' +
      '<div><dt>Pontos</dt><dd><strong>' + (faturavel(w) ? fmtPts(w.validados) + ' validados de ' : '') + fmtPts(w.pontos) + '</strong></dd></div>' +
      (w.motivo ? '<div><dt>Motivo / Observação</dt><dd>' + esc(w.motivo) + '</dd></div>' : '') + '</dl>';

    if (w.pendencia || w.justificativa) {
      h += '<div class="msg warn" style="margin-bottom:12px"><strong>Pendência / Justificativa do Técnico:</strong><br>' +
        (w.motivo ? 'Motivo do Admin: ' + esc(w.motivo) + '<br>' : '') +
        (w.justificativa ? 'Resposta do Técnico: <strong>' + esc(w.justificativa) + '</strong><br>' : 'Aguardando resposta do técnico.<br>') +
        (w.anexoNome ? 'Comprovativo anexado: <span class="mono">' + esc(w.anexoNome) + '</span>' : '') + '</div>';
    }

    if (lock) h += '<div class="msg warn" style="margin-bottom:12px">O auto de ' + esc(mesLabel(w.data.slice(0, 7))) + ' (' + esc(woEmpreiteira(w)) + ') está fechado. Esta WO já não pode ser alterada.</div>';
    h += '<h3 style="margin-bottom:6px">Equipamentos (' + w.equip.length + ')</h3>' + eqTabela(w);

    if (!ab && !lock) {
      h += '<div class="hr"></div><h3 style="margin-bottom:8px">Ações Administrativas</h3><div class="grid-form">' +
        (w.estado === 'concluida' ? '<div class="field"><label for="d-val">Pontos a validar (previsto: ' + fmtPts(w.pontos) + ')</label><input id="d-val" type="number" step="0.05" min="0" max="50" value="' + w.pontos + '"></div>' : '') +
        '<div class="field"><label for="d-pend-mot">Motivo caso não valide (envia para Pendências do técnico)</label><input id="d-pend-mot" type="text" placeholder="Ex.: Falta auto assinado ou divergência" value="' + esc(w.motivo || '') + '"></div>' +
        '<div class="row">' +
        '<button type="button" class="btn pri" data-act="validar" data-id="' + esc(w.id) + '">Validar WO</button>' +
        '<button type="button" class="btn danger" data-act="marcar-pendencia" data-id="' + esc(w.id) + '">Não Validar (Enviar p/ Pendências)</button>' +
        '</div></div>';
    } else if (ab && !lock) {
      h += '<div class="row" style="margin-top:10px">' + (w.estado === 'agendada' ? '<button type="button" class="btn" data-act="iniciar" data-id="' + esc(w.id) + '">Iniciar trabalho</button>' : '') + '</div>' +
        '<div class="hr"></div><div class="grid-form">' +
        '<div class="field"><label for="d-hora">Hora de conclusão</label><input id="d-hora" type="time" value="' + esc(tsRef.slice(11, 16)) + '" data-wo-hora="' + esc(w.id) + '"></div>' +
        '<div class="field"><label for="d-val">Pontos calculados</label><input id="d-val" type="number" step="0.05" min="0" max="50" value="' + w.pontos + '"></div>' +
        '<div class="row"><button type="button" class="btn pri" data-act="concluir" data-id="' + esc(w.id) + '">Concluir WO</button></div>' +
        '<div class="field"><label for="d-mot">Motivo do insucesso</label><select id="d-mot">' + MOTIVOS.map(m => '<option>' + esc(m) + '</option>').join('') + '</select></div>' +
        '<div class="row"><button type="button" class="btn danger" data-act="insucesso" data-id="' + esc(w.id) + '">Registar insucesso</button></div></div>';
    }
    if (S.detMsg) h += '<div class="msg ' + S.detMsg.t + '" role="status" style="margin-top:12px">' + esc(S.detMsg.m) + '</div>';
    el.innerHTML = h + '</div>';
  }

  /* ---------- Equipamentos (Buscador Administrador) ---------- */
  function renderEquip() {
    const todos = []; wosMes().forEach(w => w.equip.forEach(e => todos.push({ w, e })));
    const ins = todos.filter(x => x.e.mov === 'instalado').length, rec = todos.length - ins;
    const man = todos.filter(x => x.e.leitura && x.e.leitura !== 'auto').length;
    $('#eq-kpis').innerHTML = '<div class="kpi"><div class="l">Instalados</div><div class="v">' + ins + '</div><div class="s">no mês</div></div>' +
      '<div class="kpi"><div class="l">Recolhidos</div><div class="v">' + rec + '</div><div class="s">no mês</div></div>' +
      '<div class="kpi"><div class="l">Leitura não automática</div><div class="v">' + fmtPct(ratio(man, todos.length)) + '</div><div class="s">' + man + ' de ' + todos.length + ' para rever</div></div>';

    const q = $('#e-q').value.trim().toUpperCase(), mv = $('#e-mov').value, le = $('#e-lei').value;
    const fonte = q ? S.wos : wosMes();
    const listaBusca = [];
    fonte.forEach(w => w.equip.forEach(e => listaBusca.push({ w, e })));

    const f = listaBusca.filter(x => {
      const eqName = eqCurto(x.w.equipa).toUpperCase();
      const matchQ = !q || x.e.serial.includes(q) || x.w.id.toUpperCase().includes(q) || x.e.tipo.toUpperCase().includes(q) || eqName.includes(q);
      return matchQ && (!mv || x.e.mov === mv) && (!le || x.e.leitura === le);
    }).sort((a, b) => (a.e.ts < b.e.ts ? 1 : a.e.ts > b.e.ts ? -1 : 0));

    $('#eq-lista').innerHTML = f.length ? '<table><thead><tr><th>Quando</th><th>Movimento</th><th>Número de série</th><th>Tipo</th><th>Leitura</th><th>WO</th><th>Equipa</th></tr></thead><tbody>' +
      f.slice(0, 80).map(({ w, e }) => {
        const l = LEITURAS[e.leitura] || ['mut', '—'];
        return '<tr><td class="num">' + esc(e.ts.replace('T', ' ')) + '</td><td>' + pill(e.mov === 'instalado' ? 'ok' : 'info', e.mov === 'instalado' ? 'Instalado' : 'Recolhido') + '</td><td class="mono"><strong>' + esc(e.serial) + '</strong></td><td>' + esc(e.tipo) + '</td><td>' + pill(l[0], l[1]) + '</td>' +
          '<td><button type="button" class="linkbtn" data-act="abrir-wo" data-id="' + esc(w.id) + '">' + esc(w.id) + '</button></td><td>' + esc(eqCurto(w.equipa)) + '</td></tr>';
      }).join('') + '</tbody></table>' +
      (f.length > 80 ? '<p class="small muted">A mostrar 80 de ' + f.length + '. Refine a pesquisa para ver os restantes.</p>' : '') : '<p class="empty">Nenhum equipamento encontrado com esse critério.</p>';
  }

  /* ---------- Conferência e Validação Automática Excel / CSV da Empreiteira ---------- */
    async function processarTextoEmpreiteira(rawText) {
    const rxLinha = new RegExp('\\r?\\n');
    const rxWo = new RegExp('\\bWO-[A-Z0-9-]{4,24}\\b');
    const linhas = rawText.split(rxLinha).map(l => l.trim()).filter(Boolean);
    const encontradas = new Map();
    linhas.forEach(l => {
      const m = l.toUpperCase().match(rxWo);
      if (m) encontradas.set(m[0], { linha: l });
    });

    const emp = $('#a-emp').value;
    const listaMes = wosMes().filter(w => !emp || woEmpreiteira(w) === emp);
    const mapInterno = new Map();
    listaMes.forEach(w => mapInterno.set(w.id.toUpperCase(), w));

    const batem = [], divergencias = [], soEmpreiteira = [], soTecnico = [];
    encontradas.forEach((info, id) => {
      const w = mapInterno.get(id);
      if (!w) soEmpreiteira.push({ id, linha: info.linha });
      else if (w.estado === 'concluida') batem.push(w);
      else divergencias.push({ w, linha: info.linha });
    });
    listaMes.forEach(w => {
      if (w.estado === 'concluida' && !encontradas.has(w.id.toUpperCase())) soTecnico.push(w);
    });

    const paraValidarAuto = batem.filter(w => (!w.validada || w.pendencia) && !bloqueada(w));
    let autoValidCount = 0;
    if (paraValidarAuto.length) {
      setSyncMsg('A validar automaticamente ' + paraValidarAuto.length + ' WOs no Notion…');
      try {
        await apiCall('batchValidateWos', { ids: paraValidarAuto.map(w => w.id) });
        paraValidarAuto.forEach(w => {
          w.validados = w.pontos;
          w.validada = true;
          w.pendencia = false;
        });
        autoValidCount = paraValidarAuto.length;
        setSyncMsg(autoValidCount + ' WOs validadas automaticamente no Notion.', 'ok');
      } catch (err) {
        setSyncMsg('Erro ao validar lote no Notion: ' + err.message, 'bad');
      }
    }

    S.conferencia = { totalExcel: encontradas.size, batem, divergencias, soEmpreiteira, soTecnico, autoValidCount };
    $('#btn-limpar-conf').hidden = false;
    renderAll();
  }

  function renderConferencia() {
    const el = $('#conf-resultado'), c = S.conferencia;
    if (!c) { el.innerHTML = ''; return; }
    if (!c.totalExcel) {
      el.innerHTML = '<div class="msg warn">Nenhuma referência de WO (formato WO-...) foi encontrada no ficheiro ou texto carregado.</div>';
      return;
    }

    let h = '<div class="kpis" style="margin-bottom:12px">' +
      '<div class="kpi"><div class="l">Batem certo (Validadas)</div><div class="v" style="color:var(--ok)">' + c.batem.length + '</div><div class="s">validadas automaticamente</div></div>' +
      '<div class="kpi"><div class="l">Divergências</div><div class="v" style="color:var(--warn)">' + c.divergencias.length + '</div><div class="s">no Excel, mas não concluídas aqui</div></div>' +
      '<div class="kpi"><div class="l">Só na equipa</div><div class="v" style="color:var(--bad)">' + c.soTecnico.length + '</div><div class="s">concluídas aqui, ausentes no Excel</div></div>' +
      '<div class="kpi"><div class="l">Só na empreiteira</div><div class="v">' + c.soEmpreiteira.length + '</div><div class="s">no Excel, sem registo neste mês</div></div>' +
      '</div>';

    if (c.autoValidCount > 0) {
      h += '<div class="msg ok" style="margin-bottom:12px"><strong>Validação automática concluída:</strong> ' + c.autoValidCount + ' WO(s) com sucesso que coincidiram com o auto da empreiteira foram validadas automaticamente no Notion.</div>';
    }

    if (c.divergencias.length || c.soTecnico.length || c.soEmpreiteira.length) {
      h += '<div class="tw"><table><thead><tr><th>WO</th><th>Situação</th><th>Equipa / Serviço</th><th>Detalhe</th></tr></thead><tbody>';
      c.divergencias.forEach(({ w }) => {
        h += '<tr><td class="mono"><button type="button" class="linkbtn" data-act="abrir-wo" data-id="' + esc(w.id) + '">' + esc(w.id) + '</button></td>' +
          '<td>' + pill('warn', 'Divergência de estado') + '</td><td>' + esc(eqCurto(w.equipa)) + ' · ' + esc(TIPOS[w.tipo].nome) + '</td><td>Está como "' + esc(ESTADOS[w.estado].nome) + '" no portal, mas consta no auto da empreiteira.</td></tr>';
      });
      c.soTecnico.forEach(w => {
        h += '<tr><td class="mono"><button type="button" class="linkbtn" data-act="abrir-wo" data-id="' + esc(w.id) + '">' + esc(w.id) + '</button></td>' +
          '<td>' + pill('bad', 'Não consta no Excel') + '</td><td>' + esc(eqCurto(w.equipa)) + ' · ' + esc(TIPOS[w.tipo].nome) + '</td><td>Registada pela equipa (' + fmtPts(w.pontos) + ' pts), mas não veio no ficheiro da empreiteira.</td></tr>';
      });
      c.soEmpreiteira.forEach(x => {
        h += '<tr><td class="mono">' + esc(x.id) + '</td><td>' + pill('info', 'Não registada no mês') + '</td><td>–</td><td class="small muted">' + esc(x.linha) + '</td></tr>';
      });
      h += '</tbody></table></div>';
    } else {
      h += '<div class="msg ok">100% das WOs do ficheiro coincidem e estão validadas sem divergências.</div>';
    }
    el.innerHTML = h;
  }

  /* ---------- Autos mensais ---------- */
  function calcAuto() {
    const emp = $('#a-emp').value, lista = wosMes().filter(w => !emp || woEmpreiteira(w) === emp);
    const linhas = Object.keys(TIPOS).map(k => {
      const ws = lista.filter(w => w.tipo === k && faturavel(w));
      const pts = round2(ws.reduce((a, w) => a + Number(w.validados || 0), 0));
      return { k, wos: ws.length, base: TIPOS[k].pts, pts };
    });
    const porEq = equipasAtivas().filter(e => !emp || e.empreiteira === emp).map(e => {
      const ws = lista.filter(w => w.equipa === e.nif && faturavel(w));
      const p = round2(ws.reduce((a, w) => a + Number(w.validados || 0), 0));
      return { e, wos: ws.length, p };
    });
    const totalPts = round2(linhas.reduce((a, l) => a + l.pts, 0));
    const rejeit = round2(lista.filter(faturavel).reduce((a, w) => a + Math.max(0, Number(w.pontos || 0) - Number(w.validados || 0)), 0));
    return {
      emp, lista, linhas, porEq, totalPts,
      ins: lista.filter(w => w.estado === 'insucesso'),
      abertas: lista.filter(aberta).length,
      pvd: lista.filter(porValidar).length,
      rejeit
    };
  }
  function renderAutos() {
    const a = calcAuto(), fechado = a.emp && S.fechados[chaveAuto(S.mes, a.emp)];
    $('#a-estado').innerHTML = !a.emp ? '<span class="muted">Escolha uma empreiteira para fechar o auto.</span>' : fechado ? pill('ok', 'Auto fechado') : pill('warn', 'Aguarda conferência / fecho');
    let h = '<div class="panel"><div class="panel-head"><h2>Auto de pontos · ' + esc(mesLabel(S.mes)) + (a.emp ? ' · ' + esc(a.emp) : ' · todas as empreiteiras') + '</h2><span class="small muted">Inclui acréscimos de Pós-Horário (+25%) e Sábado (+50% / +75%)</span></div><div class="tw"><table><thead><tr><th>Tipo de Serviço</th><th class="n">Pontos Base</th><th class="n">WOs validadas</th><th class="n">Total Pontos (c/ regras)</th></tr></thead><tbody>' +
      a.linhas.map(l => '<tr><td>' + esc(TIPOS[l.k].nome) + '</td><td class="n">' + fmtPts(l.base) + ' pts</td><td class="n">' + l.wos + '</td><td class="n"><strong>' + fmtPts(l.pts) + ' pts</strong></td></tr>').join('') +
      '</tbody><tfoot><tr><td colspan="2">Total de pontos validados no auto</td><td class="n">' + a.linhas.reduce((x, l) => x + l.wos, 0) + '</td><td class="n">' + fmtPts(a.totalPts) + ' pts</td></tr></tfoot></table></div></div>';

    h += '<div class="cols"><div class="panel"><div class="panel-head"><h2>Pontuação por equipa</h2></div><div class="tw"><table><thead><tr><th>Equipa</th><th>Empreiteira</th><th class="n">WOs validadas</th><th class="n">Pontos validados</th></tr></thead><tbody>' +
      a.porEq.map(x => '<tr><td>' + esc(x.e.nome) + (x.e.zona ? ' <span class="muted small">· ' + esc(x.e.zona) + '</span>' : '') + '</td><td>' + esc(x.e.empreiteira) + '</td><td class="n">' + x.wos + '</td><td class="n"><strong>' + fmtPts(x.p) + ' pts</strong></td></tr>').join('') + '</tbody></table></div></div>' +
      '<div class="panel"><div class="panel-head"><h2>Fora do auto (Regra de Ouro)</h2></div>' +
      '<p style="margin:0 0 6px">' + pill('bad', a.ins.length + ' insucessos') + ' sem retorno/validação</p>' +
      '<p style="margin:0 0 6px">' + pill(a.rejeit > 0 ? 'warn' : 'mut', fmtPts(a.rejeit) + ' pts descontados') + ' na validação</p>' +
      '<p style="margin:0 0 6px">' + pill(a.pvd ? 'warn' : 'ok', a.pvd + ' por validar') + (a.pvd ? ' enviadas pelas equipas' : '') + '</p>' +
      '<p style="margin:0">' + pill(a.abertas ? 'warn' : 'ok', a.abertas + ' WOs abertas') + (a.abertas ? ' ainda por fechar' : '') + '</p></div></div>';

    const pode = a.emp && !fechado && a.abertas === 0 && a.pvd === 0;
    h += '<div class="panel"><div class="row">' + (fechado ? '<button type="button" class="btn" data-act="reabrir-auto">Reabrir auto</button>' : '<button type="button" class="btn pri" data-act="fechar-auto"' + (pode ? '' : ' disabled') + '>Fechar auto do mês</button>') +
      '<button type="button" class="btn" data-act="copiar-auto">Copiar tabela de pontos</button><span class="small muted">' +
      (!a.emp ? 'Selecione uma empreiteira para fechar.' : fechado ? 'Fechado: as WOs desta empreiteira e mês estão bloqueadas.' : (a.abertas || a.pvd) ? 'Conclua e valide todas as WOs antes de fechar.' : 'Ao fechar, as WOs desta empreiteira e mês ficam bloqueadas.') + '</span></div>' +
      (S.copiaTxt ? '<textarea class="copy" id="copia-area" readonly aria-label="Texto do auto para copiar" style="margin-top:12px">' + esc(S.copiaTxt) + '</textarea>' : '') + '</div>';
    $('#auto-tab').innerHTML = h;
    if (S.copiaTxt) { const ta = $('#copia-area'); if (ta) { ta.focus(); ta.select(); } }
  }
  function textoAuto() {
    const a = calcAuto();
    const rows = [['Tipo de Serviço', 'Pontos Base', 'WOs validadas', 'Total Pontos']]
      .concat(a.linhas.map(l => [TIPOS[l.k].nome, fmtPts(l.base), l.wos, fmtPts(l.pts)]), [['Total', '', a.linhas.reduce((x, l) => x + l.wos, 0), fmtPts(a.totalPts)]]);
    return 'Auto de pontos ' + mesLabel(S.mes) + (a.emp ? ' - ' + a.emp : '') + '\n' + rows.map(r => r.join('\t')).join('\n');
  }

  /* ---------- Equipas e Utilizadores (com botão Excluir) ---------- */
  function renderTecnicos() {
    const filEmp = $('#u-fil-emp').value;
    const lista = S.users.filter(u => !filEmp || u.empreiteira === filEmp);

    $('#tec-lista').innerHTML = lista.length ? '<table><thead><tr><th>Equipa / Utilizador</th><th>NIF</th><th>Perfil</th><th>Empreiteira</th><th>Zona</th><th>Acesso</th><th></th></tr></thead><tbody>' +
      lista.map(u => {
        const est = !u.ativo ? pill('bad', 'Desativado') : u.hasPassword ? pill('ok', 'Ativo') : pill('warn', 'Por ativar');
        const isAdmin = u.papel === 'escritorio';
        const isSelf = u.nif === S.user.nif;
        return '<tr><td><strong>' + esc(u.nome) + '</strong></td><td class="mono">' + esc(u.nif) + '</td>' +
          '<td>' + (isAdmin ? pill('mut', 'Administrador') : pill('ok', 'Equipa / Técnico')) + '</td>' +
          '<td>' + (u.empreiteira ? pill('info', u.empreiteira) : '–') + '</td>' +
          '<td>' + esc(u.zona || '–') + '</td>' +
          '<td>' + est + '</td><td class="n"><div class="row" style="justify-content:flex-end">' +
          (u.hasPassword ? '<button type="button" class="btn sm" data-act="repor-senha" data-nif="' + esc(u.nif) + '">Repor senha</button>' : '') +
          (!isSelf ? '<button type="button" class="btn sm" data-act="toggle-user" data-nif="' + esc(u.nif) + '">' + (u.ativo ? 'Desativar' : 'Ativar') + '</button>' : '') +
          (!isSelf ? '<button type="button" class="btn sm danger" data-act="excluir-user" data-nif="' + esc(u.nif) + '" data-nome="' + esc(u.nome) + '">Excluir</button>' : '') +
          '</div></td></tr>';
      }).join('') + '</tbody></table>' : '<p class="empty">Nenhuma equipa encontrada para esta empreiteira.</p>';
  }

  /* ---------- Técnico: análise da foto ---------- */
  async function carregarImg(file) {
    const url = URL.createObjectURL(file);
    try { const img = new Image(); img.src = url; await img.decode(); return img; } finally { setTimeout(() => URL.revokeObjectURL(url), 1500); }
  }
  async function lerCodigos(canvas) {
    const out = new Set(); let suportado = false;
    if ('BarcodeDetector' in window) {
      try { const fm = await BarcodeDetector.getSupportedFormats(); const det = new BarcodeDetector({ formats: fm }); const r = await det.detect(canvas); suportado = true; r.forEach(b => b.rawValue && out.add(b.rawValue)); } catch (e) {}
    }
    if (!out.size && window.ZXing) {
      try {
        suportado = true;
        const hints = new Map(); hints.set(ZXing.DecodeHintType.TRY_HARDER, true);
        const rd = new ZXing.MultiFormatReader(); rd.setHints(hints);
        const bmp = new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(new ZXing.HTMLCanvasElementLuminanceSource(canvas)));
        const r = rd.decode(bmp); if (r && r.getText()) out.add(r.getText());
      } catch (e) {}
    }
    return { codigos: Array.from(out).map(c => String(c).replace(/\s+/g, '').toUpperCase()), suportado };
  }
  async function analisarFoto(file) {
    const img = await carregarImg(file);
    const W0 = img.naturalWidth, H0 = img.naturalHeight;
    const sc = Math.min(1, 1280 / Math.max(W0, H0)), w = Math.max(1, Math.round(W0 * sc)), h = Math.max(1, Math.round(H0 * sc));
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, w, h);
    const s2 = Math.min(1, 640 / Math.max(w, h)), aw = Math.max(3, Math.round(w * s2)), ah = Math.max(3, Math.round(h * s2));
    const c2 = document.createElement('canvas'); c2.width = aw; c2.height = ah; const x2 = c2.getContext('2d', { willReadFrequently: true }); x2.drawImage(c, 0, 0, aw, ah);
    const d = x2.getImageData(0, 0, aw, ah).data, g = new Float32Array(aw * ah); let sum = 0;
    for (let i = 0, p = 0; i < d.length; i += 4, p++) { g[p] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; sum += g[p]; }
    const media = sum / g.length; let ls = 0, ls2 = 0, n = 0;
    for (let y = 1; y < ah - 1; y++) for (let x = 1; x < aw - 1; x++) { const p = y * aw + x, l = 4 * g[p] - g[p - 1] - g[p + 1] - g[p - aw] - g[p + aw]; ls += l; ls2 += l * l; n++; }
    const nitidez = ls2 / n - Math.pow(ls / n, 2);
    const problemas = [];
    if (Math.min(W0, H0) < 720) problemas.push('A foto tem pouca resolução. Aproxime-se da etiqueta.');
    if (media < 60) problemas.push('A foto está muito escura. Procure mais luz.');
    if (media > 215) problemas.push('A foto está muito clara ou com reflexo.');
    if (nitidez < 40) problemas.push('A foto está desfocada. Segure o telemóvel firme e foque na etiqueta.');
    const lido = await lerCodigos(c);
    return { problemas, codigos: lido.codigos, suportado: lido.suportado, thumb: c2.toDataURL('image/jpeg', 0.72), nitidez: Math.round(nitidez), media: Math.round(media) };
  }

  /* ---------- Técnico: assistente Nova WO ---------- */
  function novoFluxo() { return { step: 1, wo: '', resultado: '', tipo: '', usou: '', motivo: '', inst: [], rec: [], pend: null, msg: null, enviada: null, enviando: false }; }
  const radios = (nome, lista, val) => '<div class="opts" role="radiogroup">' + lista.map(([v, t, s, c]) => '<label class="opt ' + (c || '') + '"><input type="radio" name="n-' + nome + '" data-bind="' + nome + '" value="' + v + '"' + (val === v ? ' checked' : '') + '><span>' + esc(t) + (s ? '<small>' + esc(s) + '</small>' : '') + '</span></label>').join('') + '</div>';
  const passos = n => '<div class="steps" aria-label="Passo ' + n + ' de 3">' + [1, 2, 3].map(i => '<i class="' + (i <= n ? 'on' : '') + '"></i>').join('') + '</div>';
  function listaEq(arr, mov) {
    return arr.length ? arr.map((e, i) => '<div class="eqitem">' + (e.foto ? '<img alt="Foto da etiqueta" src="' + esc(e.foto) + '">' : '<span class="thumb"></span>') +
      '<div class="info"><div class="mono">' + esc(e.serial) + '</div><div class="small muted">' + esc(e.tipo) + ' · ' + esc((LEITURAS[e.leitura] || ['', ''])[1]) + '</div></div>' +
      '<button type="button" class="btn sm danger" data-act="rem-n-eq" data-mov="' + mov + '" data-i="' + i + '">Remover</button></div>').join('') : '<p class="muted small" style="margin:4px 0 8px">Nenhum.</p>';
  }
  function painelCaptura() {
    const p = S.nova.pend; if (!p) return '';
    let h = '<div class="capture" id="captura"><div class="field"><label for="pe-tipo">Tipo de equipamento (' + (p.mov === 'instalado' ? 'instalado' : 'recolhido') + ')</label><select id="pe-tipo" data-bindpend="tipo">' + TIPOS_EQ.map(t => '<option' + (p.tipo === t ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></div>';
    if (p.analisando) return h + '<div class="msg info" role="status">A analisar a foto…</div></div>';
    if (!p.analise) return h + '<button type="button" class="btn pri lg block" data-act="tirar-foto">Fotografar a etiqueta</button><p class="small muted" style="margin:0">Enquadre o código de barras e o número de série. Evite reflexos.</p><button type="button" class="btn" data-act="cancel-pend">Cancelar</button></div>';
    const a = p.analise;
    h += '<img class="preview" alt="Foto da etiqueta" src="' + esc(p.thumb) + '">';
    if (p.estado === 'ok') h += '<div class="msg ok" role="status">Código lido na etiqueta. Confirme o número de série abaixo.</div>';
    else if (p.estado === 'semleitor') h += '<div class="msg warn" role="status">Este telemóvel não lê códigos automaticamente. Escreva o número de série que vê na etiqueta.' + (a.problemas.length ? ' ' + esc(a.problemas.join(' ')) : '') + '</div>';
    else h += '<div class="msg bad" role="alert">' + esc(a.problemas.length ? a.problemas.join(' ') : 'Não consegui ler o código na foto.') + ' Tire outra foto.</div>';
    if (p.estado === 'mau' && !p.override) {
      h += '<button type="button" class="btn pri lg block" data-act="tirar-foto">Tirar outra foto</button><button type="button" class="btn block" data-act="override">A imagem está boa, escrevo eu o número</button>';
    } else {
      if (a.codigos.length > 1) h += '<div class="small muted">Vários códigos lidos. Toque para escolher:</div><div class="codes">' + a.codigos.map(c => '<button type="button" class="btn sm mono" data-act="usar-cod" data-c="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div>';
      h += '<div class="field"><label for="pe-serial">Número de série</label><input id="pe-serial" type="text" class="mono" autocapitalize="characters" spellcheck="false" data-bindpend="serial" value="' + esc(p.serial) + '"></div>' +
        '<div class="row"><button type="button" class="btn pri lg" data-act="guardar-eq">Guardar equipamento</button><button type="button" class="btn" data-act="tirar-foto">Outra foto</button><button type="button" class="btn" data-act="cancel-pend">Cancelar</button></div>';
    }
    if (p.msg) h += '<div class="msg bad" role="alert">' + esc(p.msg) + '</div>';
    return h + '</div>';
  }
  function renderNova() {
    const n = S.nova, el = $('#nova-body'); let h = '';
    if (n.enviada) {
      const ev = n.enviada;
      el.innerHTML = '<div class="panel" style="display:grid;gap:14px">' +
        '<div class="msg ok" role="status"><strong>WO ' + esc(ev.id) + ' gravada no Notion com sucesso.</strong>' +
        '<div class="small" style="margin-top:8px">Hora registada: <strong>' + esc(ev.ts.replace('T', ' ')) + '</strong> (' + esc(ev.fonteHora) + ') · Regra: <strong>' + esc(ev.etiqueta) + '</strong></div>' +
        '<div class="small" style="margin-top:4px">Pontuação prevista: <strong>' + fmtPts(ev.pontos) + ' pts</strong> (validada automaticamente após conferência com o auto da empreiteira).</div></div>' +
        '<button type="button" class="btn pri lg block" data-act="outra-wo">Registar outra WO</button></div>';
      return;
    }
    if (n.step === 1) {
      const prevRegra = analisarRegrasHorario(agoraTs());
      const empTec = S.user.empreiteira || 'Wondercom';
      h = '<div class="panel" style="display:grid;gap:18px">' + passos(1) + '<h2>Dados da WO</h2>' +
        '<div class="rules-box"><div><strong>Equipa:</strong> ' + esc(S.user.nome) + ' · <strong>Empreiteira:</strong> ' + esc(empTec) + '</div>' +
        '<div><strong>Horário atual:</strong> ' + esc(prevRegra.etiqueta) + '</div></div>' +
        '<div class="field"><label class="qlabel" for="n-wo">Número da WO <em>*</em></label><input id="n-wo" type="text" data-bind="wo" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="Ex.: WO-12345678" value="' + esc(n.wo) + '"></div>' +
        '<div><span class="qlabel">A WO foi concluída? <em>*</em></span>' + radios('resultado', [['sucesso', 'Com sucesso', '', 'good'], ['insucesso', 'Sem sucesso', '', 'badc']], n.resultado) + '</div>' +
        (n.resultado === 'insucesso' ? '<div class="field"><label class="qlabel" for="n-motivo">Motivo do insucesso <em>*</em></label><select id="n-motivo" data-bind="motivo"><option value="">Selecione…</option>' + MOTIVOS.map(m => '<option' + (n.motivo === m ? ' selected' : '') + '>' + esc(m) + '</option>').join('') + '</select></div>' : '') +
        '<div><span class="qlabel">Tipo de Serviço <em>*</em></span>' + radios('tipo', Object.keys(TIPOS).map(k => [k, TIPOS[k].nome, TIPOS[k].desc]), n.tipo) + '</div>' +
        '<div><span class="qlabel">Usou equipamento? <em>*</em></span>' + radios('usou', [['sim', 'Sim'], ['nao', 'Não']], n.usou) + '</div>' +
        (n.msg ? '<div class="msg bad" role="alert">' + esc(n.msg) + '</div>' : '') + '<button type="button" class="btn pri lg block" data-act="n-continuar">Continuar</button></div>';
    } else if (n.step === 2) {
      h = '<div class="panel" style="display:grid;gap:16px">' + passos(2) + '<h2>Equipamentos</h2><p class="muted" style="margin:0">Fotografe a etiqueta de cada equipamento. Registe separadamente o que instalou e o que recolheu.</p>' +
        '<div><h3>Instalados (' + n.inst.length + ')</h3>' + listaEq(n.inst, 'instalado') + (n.pend && n.pend.mov === 'instalado' ? painelCaptura() : '<button type="button" class="btn lg block" data-act="add-eq" data-mov="instalado"' + (n.pend ? ' disabled' : '') + '>Adicionar equipamento instalado</button>') + '</div>' +
        '<div><h3>Recolhidos (' + n.rec.length + ')</h3>' + listaEq(n.rec, 'recolhido') + (n.pend && n.pend.mov === 'recolhido' ? painelCaptura() : '<button type="button" class="btn lg block" data-act="add-eq" data-mov="recolhido"' + (n.pend ? ' disabled' : '') + '>Adicionar equipamento recolhido</button>') + '</div>' +
        (n.msg ? '<div class="msg bad" role="alert">' + esc(n.msg) + '</div>' : '') +
        '<div class="row"><button type="button" class="btn lg" data-act="n-voltar">Voltar</button><button type="button" class="btn pri lg" style="flex:1" data-act="n-continuar">Continuar</button></div></div>';
    } else {
      const tp = TIPOS[n.tipo];
      h = '<div class="panel" style="display:grid;gap:14px">' + passos(3) + '<h2>Confirme e envie</h2><dl class="facts" style="grid-template-columns:1fr 1fr">' +
        '<div><dt>WO</dt><dd class="mono">' + esc(n.wo) + '</dd></div><div><dt>Empreiteira</dt><dd>' + esc(S.user.empreiteira || 'Wondercom') + '</dd></div>' +
        '<div><dt>Resultado</dt><dd>' + (n.resultado === 'sucesso' ? pill('ok', 'Com sucesso') : pill('bad', 'Sem sucesso')) + '</dd></div><div><dt>Serviço</dt><dd>' + esc(tp ? tp.nome : '') + '</dd></div>' +
        (n.resultado === 'insucesso' ? '<div><dt>Motivo</dt><dd>' + esc(n.motivo) + '</dd></div>' : '') +
        '<div><dt>Equipamento</dt><dd>' + (n.usou === 'sim' ? n.inst.length + ' instalado(s), ' + n.rec.length + ' recolhido(s)' : 'Não usou') + '</dd></div></dl>' +
        (n.msg ? '<div class="msg bad" role="alert">' + esc(n.msg) + '</div>' : '') +
        '<div class="row"><button type="button" class="btn lg" data-act="n-voltar"' + (n.enviando ? ' disabled' : '') + '>Voltar</button><button type="button" class="btn pri lg" style="flex:1" data-act="n-enviar"' + (n.enviando ? ' disabled' : '') + '>' + (n.enviando ? 'A gravar no Notion…' : 'Enviar WO') + '</button></div></div>';
    }
    el.innerHTML = h;
  }
  function continuar() {
    const n = S.nova; n.msg = null;
    if (n.step === 1) {
      const wo = n.wo.trim().toUpperCase(), falta = [];
      if (!/^[A-Z0-9-]{4,24}$/.test(wo)) falta.push('o número da WO (4 a 24 letras, números ou hífen)');
      if (!n.resultado) falta.push('se a WO foi com sucesso ou sem sucesso');
      if (n.resultado === 'insucesso' && !n.motivo) falta.push('o motivo do insucesso');
      if (!n.tipo) falta.push('o tipo de serviço');
      if (!n.usou) falta.push('se usou equipamento');
      if (falta.length) { n.msg = 'Falta indicar: ' + falta.join('; ') + '.'; return renderNova(); }
      const ex = byId(wo);
      if (ex && !aberta(ex)) { n.msg = 'A WO ' + wo + ' já foi enviada.'; return renderNova(); }
      if (ex && ex.equipa !== S.user.nif) { n.msg = 'A WO ' + wo + ' está atribuída a outra equipa.'; return renderNova(); }
      n.wo = wo; n.step = n.usou === 'sim' ? 2 : 3;
    } else if (n.step === 2) {
      if (n.pend) { n.msg = 'Termine ou cancele o equipamento que está a registar.'; return renderNova(); }
      if (!n.inst.length && !n.rec.length) { n.msg = 'Indicou que usou equipamento. Registe pelo menos um instalado ou recolhido.'; return renderNova(); }
      n.step = 3;
    }
    renderNova(); window.scrollTo({ top: 0 });
  }
  async function enviarWo() {
    const n = S.nova, user = S.user;
    if (n.enviando) return;
    n.enviando = true; n.msg = null; renderNova();

    const tsLocal = agoraTs();
    const hoje = tsLocal.slice(0, 10);
    const calc = calcularPontosWo(n.tipo, tsLocal);
    const emp = user.empreiteira || 'Wondercom';

    let w = byId(n.wo);
    const base = {
      empreiteira: emp,
      tipo: n.tipo,
      estado: n.resultado === 'sucesso' ? 'concluida' : 'insucesso',
      motivo: n.resultado === 'insucesso' ? n.motivo : '',
      usouEquip: n.usou === 'sim',
      equip: n.usou === 'sim' ? n.inst.concat(n.rec).map(e => Object.assign({}, e, { ts: tsLocal })) : [],
      validada: false,
      pendencia: false,
      justificativa: '',
      anexoNome: '',
      pontos: n.resultado === 'sucesso' ? calc.total : 0,
      validados: 0,
      registadoPor: user.nif,
      enviadoEm: tsLocal,
      fonteHora: 'Servidor'
    };

    if (w) {
      if (bloqueada(w) || !aberta(w)) { n.enviando = false; n.msg = 'Esta WO já não pode ser alterada.'; return renderNova(); }
      w.data = hoje;
      Object.assign(w, base);
    } else {
      w = Object.assign({ id: n.wo, data: hoje, local: user.zona || '—', equipa: user.nif }, base);
      if (bloqueada(w)) { n.enviando = false; n.msg = 'O auto deste mês (' + emp + ') já está fechado. Fale com o administrador.'; return renderNova(); }
    }

    for (const e of w.equip) {
      const dup = findSerial(e.serial, e.mov, w.id);
      if (dup) { n.enviando = false; n.msg = 'O número ' + e.serial + ' já foi registado na WO ' + dup.w.id + '.'; return renderNova(); }
    }

    const guardarOffline = () => {
      const q = getOfflineQueue().filter(x => x.id !== w.id);
      const itemOffline = Object.assign({}, w, { offlineQueued: true, offlineTs: tsLocal, fonteHora: 'Telemóvel', pendencia: true });
      q.push(itemOffline);
      setOfflineQueue(q);
      if (!byId(w.id)) S.wos.push(itemOffline);
      n.enviando = false;
      n.enviada = {
        id: w.id, ts: tsLocal, fonteHora: 'Telemóvel (Fila Offline)',
        etiqueta: calc.etiqueta, pontos: w.pontos
      };
      setSyncMsg('Sem internet: WO ' + w.id + ' guardada na fila offline e será enviada automaticamente assim que houver sinal.', 'warn');
      renderNova();
    };

    if (!navigator.onLine) {
      return guardarOffline();
    }

    try {
      const saved = await apiCall('saveWo', { wo: w });
      const finalTs = saved.serverTs || tsLocal;
      const finalCalc = calcularPontosWo(n.tipo, finalTs);
      w.enviadoEm = finalTs;
      w.data = finalTs.slice(0, 10);
      w.fonteHora = saved.fonteHora || 'Servidor';
      if (typeof saved.pontos === 'number') w.pontos = saved.pontos;
      if (!byId(w.id)) S.wos.push(w);
      n.enviando = false;
      n.enviada = {
        id: w.id, ts: finalTs, fonteHora: w.fonteHora,
        etiqueta: finalCalc.etiqueta, pontos: w.pontos
      };
      renderNova();
    } catch (err) {
      if (err.message && (err.message.includes('Failed to fetch') || err.message.includes('NetworkError'))) {
        return guardarOffline();
      }
      n.enviando = false;
      n.msg = 'Falha ao gravar no Notion: ' + err.message;
      renderNova();
    }
  }
  async function processarFoto(file) {
    const p = S.nova && S.nova.pend; if (!p || !file) return;
    p.analisando = true; p.analise = null; p.msg = null; p.override = false; renderNova();
    try {
      const a = await analisarFoto(file);
      p.analise = a; p.thumb = a.thumb; p.codigoLido = a.codigos.find(c => SERIAL_RE.test(c)) || '';
      if (p.codigoLido) { p.estado = 'ok'; p.serial = p.codigoLido; }
      else if (a.problemas.length || a.suportado) { p.estado = 'mau'; p.serial = ''; }
      else { p.estado = 'semleitor'; p.serial = ''; }
    } catch (e) { p.analise = { problemas: ['Não foi possível abrir esta foto. Tire outra.'], codigos: [], suportado: true }; p.estado = 'mau'; }
    p.analisando = false; renderNova();
  }
  function guardarEq() {
    const n = S.nova, p = n.pend, s = (p.serial || '').trim().toUpperCase();
    if (!SERIAL_RE.test(s)) { p.msg = 'Número de série inválido. Use 6 a 24 letras, números ou hífen.'; return renderNova(); }
    const lista = p.mov === 'instalado' ? n.inst : n.rec;
    if (lista.some(e => e.serial === s)) { p.msg = 'Este número já foi adicionado nesta WO.'; return renderNova(); }
    const dup = findSerial(s, p.mov, n.wo);
    if (dup) { p.msg = 'O número ' + s + ' já foi registado como ' + p.mov + ' na WO ' + dup.w.id + '.'; return renderNova(); }
    const leitura = p.estado === 'ok' && s === p.codigoLido ? 'auto' : p.override ? 'confirmada' : 'manual';
    lista.push({ serial: s, tipo: p.tipo, mov: p.mov, ts: agoraTs(), leitura, fotoOk: true, foto: p.thumb });
    n.pend = null; n.msg = null; renderNova();
  }

  /* ---------- Técnico: As minhas WOs (Todas visíveis + Busca) ---------- */
  function renderMinhas() {
    const q = ($('#min-q') ? $('#min-q').value : '').trim().toUpperCase();
    const todasMinhas = S.wos.filter(w => w.equipa === S.user.nif || w.registadoPor === S.user.nif)
      .sort((a, b) => ((b.enviadoEm || b.data || '') > (a.enviadoEm || a.data || '') ? 1 : -1));

    const filtradas = q ? todasMinhas.filter(w => {
      const tpNome = ((TIPOS[w.tipo] || {}).nome || '').toUpperCase();
      const temSerial = (w.equip || []).some(e => e.serial.toUpperCase().includes(q));
      return w.id.toUpperCase().includes(q) || tpNome.includes(q) || temSerial;
    }) : todasMinhas;

    const totEl = $('#min-total-txt');
    if (totEl) totEl.textContent = filtradas.length + ' de ' + todasMinhas.length + ' WO(s)';

    $('#min-lista').innerHTML = filtradas.length ? filtradas.map(w => {
      const tsRef = w.enviadoEm || (w.data + 'T10:00');
      const regra = analisarRegrasHorario(tsRef);
      const ptsMostrar = w.estado === 'concluida' ? (w.validada && !w.pendencia ? w.validados : w.pontos) : 0;
      const eqInfo = (w.equip && w.equip.length)
        ? '<div class="small muted">Equip.: ' + w.equip.map(e => esc(e.serial) + ' (' + (e.mov === 'instalado' ? 'Inst.' : 'Rec.') + ')').join(', ') + '</div>'
        : '';
      return '<div class="eqitem"><div class="info"><div class="mono">' + esc(w.id) + ' · <strong>' + fmtPts(ptsMostrar) + ' pts</strong></div>' +
        '<div class="small muted">' + esc((TIPOS[w.tipo] || TIPOS.inst_padrao).nome) + ' · ' + esc(tsRef.replace('T', ' ')) + (w.fonteHora ? ' (' + esc(w.fonteHora) + ')' : '') + ' · ' + esc(regra.etiqueta) + '</div>' +
        eqInfo + '</div>' + estadoPill(w) + '</div>';
    }).join('') : '<p class="empty">' + (q ? 'Nenhuma WO ou equipamento encontrado.' : 'Ainda não enviou nenhuma WO.') + '</p>';
  }

  /* ---------- Técnico: Pendências / Correções (Justificar + Anexar PDF ou Foto) ---------- */
  function renderPendencias() {
    const pends = S.wos.filter(w => (w.equipa === S.user.nif || w.registadoPor === S.user.nif) && w.pendencia)
      .sort((a, b) => ((b.enviadoEm || b.data || '') > (a.enviadoEm || a.data || '') ? 1 : -1));

    const el = $('#pend-lista');
    if (!pends.length) {
      el.innerHTML = '<p class="empty">Não tem nenhuma WO pendente de correção ou justificativa neste momento.</p>';
      return;
    }

    el.innerHTML = pends.map(w => {
      const tsRef = w.enviadoEm || (w.data + 'T10:00');
      return '<div class="pend-card">' +
        '<div class="row" style="justify-content:space-between">' +
        '<div><strong class="mono">' + esc(w.id) + '</strong> · ' + esc((TIPOS[w.tipo] || TIPOS.inst_padrao).nome) + '</div>' +
        pill('bad', 'Não validada') + '</div>' +
        '<div class="small muted">Data: ' + esc(tsRef.replace('T', ' ')) + ' · Pontos previstos: <strong>' + fmtPts(w.pontos) + ' pts</strong></div>' +
        (w.motivo ? '<div class="msg bad"><strong>Motivo indicado pelo administrador:</strong> ' + esc(w.motivo) + '</div>' : '') +
        '<div class="field"><label for="just-txt-' + esc(w.id) + '">Justificativa / Esclarecimento <em>*</em></label>' +
        '<textarea id="just-txt-' + esc(w.id) + '" rows="3" placeholder="Explique o motivo ou detalhe da execução da WO…">' + esc(w.justificativa || '') + '</textarea></div>' +
        '<div class="field"><label for="just-file-' + esc(w.id) + '">Anexar PDF da WO ou Foto comprovativa</label>' +
        '<input id="just-file-' + esc(w.id) + '" type="file" accept=".pdf,image/*"></div>' +
        (w.anexoNome ? '<div class="small ok">Ficheiro anexado: <strong class="mono">' + esc(w.anexoNome) + '</strong></div>' : '') +
        '<div id="just-msg-' + esc(w.id) + '"></div>' +
        '<button type="button" class="btn pri" data-act="enviar-justificativa" data-id="' + esc(w.id) + '">Enviar Justificativa e Comprovativo</button>' +
        '</div>';
    }).join('');
  }

  /* ---------- Técnico: Relatório Mensal ---------- */
  function renderRelatorioTecnico() {
    const meses = Array.from(new Set(S.wos.map(w => w.data.slice(0, 7)).concat([agoraTs().slice(0, 7)]))).sort().reverse();
    if (!meses.includes(S.relMes)) S.relMes = meses[0];

    const minhasMes = S.wos.filter(w => (w.equipa === S.user.nif || w.registadoPor === S.user.nif) && w.data.startsWith(S.relMes));
    const concluidas = minhasMes.filter(w => w.estado === 'concluida');
    const insucessos = minhasMes.filter(w => w.estado === 'insucesso');
    const validadas = concluidas.filter(w => w.validada === true && !w.pendencia);
    const pendentes = concluidas.filter(w => w.validada === false || w.pendencia);

    const ptsValidados = round2(validadas.reduce((a, w) => a + Number(w.validados || 0), 0));
    const ptsPendentes = round2(pendentes.reduce((a, w) => a + Number(w.pontos || 0), 0));
    const taxa = ratio(concluidas.length, concluidas.length + insucessos.length);

    let h = '<div class="panel"><div class="panel-head"><h2>Relatório Mensal · ' + esc(S.user.nome) + '</h2>' +
      '<div class="row"><label for="rel-mes-sel">Mês</label><select id="rel-mes-sel">' +
      meses.map(m => '<option value="' + m + '"' + (m === S.relMes ? ' selected' : '') + '>' + mesLabel(m) + '</option>').join('') +
      '</select></div></div>' +
      '<div class="msg info" style="margin-bottom:14px"><strong>Nota sobre validação:</strong> Os serviços com sucesso são validados automaticamente após a empreiteira (<strong>' + esc(S.user.empreiteira || 'Wondercom') + '</strong>) enviar o relatório oficial para conferência.</div>' +
      '<div class="kpis">' +
      '<div class="kpi"><div class="l">Total de WOs</div><div class="v">' + minhasMes.length + '</div><div class="s">registadas no mês</div></div>' +
      '<div class="kpi"><div class="l">Com sucesso</div><div class="v" style="color:var(--ok)">' + concluidas.length + '</div><div class="s">taxa: ' + fmtPct(taxa) + '</div></div>' +
      '<div class="kpi"><div class="l">Sem sucesso</div><div class="v" style="color:var(--bad)">' + insucessos.length + '</div><div class="s">insucessos registados</div></div>' +
      '<div class="kpi"><div class="l">Pontos Validados</div><div class="v">' + fmtPts(ptsValidados) + '</div><div class="s">' + (ptsPendentes > 0 ? '+ ' + fmtPts(ptsPendentes) + ' pts aguardam auto' : 'todos conferidos') + '</div></div>' +
      '</div></div>';

    h += '<div class="panel"><div class="panel-head"><h3>Resumo por tipo de serviço</h3></div><div class="tw"><table><thead><tr><th>Serviço</th><th class="n">Sucesso</th><th class="n">Insucesso</th><th class="n">Pontos (prev./val.)</th></tr></thead><tbody>' +
      Object.keys(TIPOS).map(k => {
        const ws = minhasMes.filter(w => w.tipo === k);
        const ok = ws.filter(w => w.estado === 'concluida');
        const nok = ws.filter(w => w.estado === 'insucesso');
        const pts = round2(ok.reduce((a, w) => a + Number(w.validada && !w.pendencia ? w.validados : w.pontos), 0));
        return '<tr><td>' + esc(TIPOS[k].nome) + '</td><td class="n">' + ok.length + '</td><td class="n">' + nok.length + '</td><td class="n"><strong>' + fmtPts(pts) + ' pts</strong></td></tr>';
      }).join('') + '</tbody></table></div></div>';

    $('#rel-body').innerHTML = h;
    const sel = $('#rel-mes-sel');
    if (sel) sel.addEventListener('change', e => { S.relMes = e.target.value; renderRelatorioTecnico(); });
  }

  /* ---------- Orquestração ---------- */
  function renderAll() {
    atualizarBadges();
    if (!S.user) return;
    if (S.user.papel === 'escritorio') { renderPainel(); renderLista(); renderDetalhe(); renderEquip(); renderAutos(); renderConferencia(); renderTecnicos(); }
    else { renderNova(); renderMinhas(); renderPendencias(); renderRelatorioTecnico(); }
  }
  const VISTAS = { escritorio: ['painel', 'wos', 'equipamentos', 'autos', 'tecnicos'], tecnico: ['nova', 'minhas', 'pendencias', 'relatorio'] };
  function vista() {
    if (!S.user) return;
    const ok = VISTAS[S.user.papel], h = (location.hash || '').slice(1), v = ok.includes(h) ? h : ok[0];
    Object.keys(VISTAS).forEach(p => VISTAS[p].forEach(n => { $('#v-' + n).hidden = n !== v; const a = $('#t-' + n); a.hidden = p !== S.user.papel; if (n === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }));
    if (location.hash.slice(1) !== v) history.replaceState(null, '', '#' + v);
  }
  function popularSelects() {
    const meses = Array.from(new Set(S.wos.map(w => w.data.slice(0, 7)).concat([agoraTs().slice(0, 7)]))).sort().reverse();
    if (!meses.includes(S.mes)) S.mes = meses[0];
    $('#mes').innerHTML = meses.map(m => '<option value="' + m + '"' + (m === S.mes ? ' selected' : '') + '>' + mesLabel(m) + '</option>').join('');

    const optEmp = S.empreiteiras.map(em => '<option value="' + esc(em) + '">' + esc(em) + '</option>').join('');
    $('#f-emp').innerHTML = '<option value="">Todas</option>' + optEmp;
    $('#tc-emp').innerHTML = optEmp;
    const curFilEmp = $('#u-fil-emp').value;
    $('#u-fil-emp').innerHTML = '<option value="">Todas</option>' + optEmp;
    if (S.empreiteiras.includes(curFilEmp)) $('#u-fil-emp').value = curFilEmp;

    const curEmp = $('#a-emp').value;
    $('#a-emp').innerHTML = '<option value="">Todas</option>' + optEmp;
    if (S.empreiteiras.includes(curEmp)) $('#a-emp').value = curEmp;

    const optEq = equipasAtivas().map(e => '<option value="' + esc(e.nif) + '">' + esc(e.nome + (e.zona ? ' · ' + e.zona : '') + ' (' + e.empreiteira + ')') + '</option>').join('');
    $('#f-eq').innerHTML = '<option value="">Todas</option>' + optEq;
    $('#nw-equipa').innerHTML = optEq;

    const curPainelTec = $('#p-fil-tec').value;
    $('#p-fil-tec').innerHTML = '<option value="">Todas as equipas / técnicos</option>' + optEq;
    if (equipasAtivas().some(e => e.nif === curPainelTec)) $('#p-fil-tec').value = curPainelTec;

    $('#nw-tipo').innerHTML = Object.keys(TIPOS).map(k => '<option value="' + k + '">' + esc(TIPOS[k].nome) + '</option>').join('');
    if (!$('#nw-data').value) $('#nw-data').value = agoraTs().slice(0, 10);
  }
  function entrar(u) {
    S.user = u; S.nova = novoFluxo(); S.sel = null; S.detMsg = null;
    $('#login').hidden = true; $('#app').hidden = false; $('#ctl-user').hidden = false;
    $('#user-nome').textContent = u.nome + (u.papel === 'escritorio' ? ' · Admin' : (' · ' + (u.empreiteira || 'Wondercom')));
    $('#mes-wrap').hidden = u.papel !== 'escritorio';
    popularSelects(); renderAll(); vista(); window.scrollTo({ top: 0 });
  }
  function sair() {
    S.user = null; S.nova = null; S.users = []; S.wos = [];
    setAuthToken('');
    $('#app').hidden = true; $('#ctl-user').hidden = true; $('#login').hidden = false;
    $('#l-senha').value = ''; $('#l-msg').innerHTML = ''; verLogin(true);
  }
  function verLogin(on) { $('#login-form').hidden = !on; $('#pa-form').hidden = on; $('#login-titulo').textContent = on ? 'Entrar' : 'Primeiro acesso'; }
  const msgTxt = (el, t, m) => { el.innerHTML = '<div class="msg ' + t + '">' + esc(m) + '</div>'; };
  const SENHA_OK = s => s.length >= 8 && /[A-Za-z]/.test(s) && /\d/.test(s);

  async function fazerLogin(ev) {
    ev.preventDefault();
    const nif = $('#l-nif').value.replace(/\D/g, ''), senha = $('#l-senha').value.trim(), out = $('#l-msg'), btn = $('#btn-entrar');
    if (!nifValido(nif) || !senha) return msgTxt(out, 'bad', 'Indique um NIF válido e a palavra-passe.');

    btn.disabled = true;
    msgTxt(out, 'info', 'A autenticar no servidor…');
    try {
      const res = await apiCall('login', { nif, senha });
      setAuthToken(res.token);
      $('#l-senha').value = '';
      out.innerHTML = '';
      entrar(res.user);
      await sincronizarNotion(true);
    } catch (err) {
      msgTxt(out, err.code === 'NEEDS_PASSWORD' ? 'warn' : 'bad', err.message);
    } finally {
      btn.disabled = false;
    }
  }

  async function primeiroAcesso(ev) {
    ev.preventDefault();
    const nif = $('#p-nif').value.replace(/\D/g, ''), s1 = $('#p-s1').value.trim(), s2 = $('#p-s2').value.trim(), out = $('#p-msg');
    if (!nifValido(nif)) return msgTxt(out, 'bad', 'NIF inválido. Confirme os 9 dígitos.');
    if (!SENHA_OK(s1)) return msgTxt(out, 'bad', 'A palavra-passe precisa de 8 ou mais caracteres, com letras e números.');
    if (s1 !== s2) return msgTxt(out, 'bad', 'As palavras-passe não coincidem.');

    msgTxt(out, 'info', 'A criar acesso seguro no Notion…');
    try {
      const res = await apiCall('firstAccess', { nif, senha: s1 });
      setAuthToken(res.token);
      $('#p-s1').value = ''; $('#p-s2').value = '';
      out.innerHTML = '';
      entrar(res.user);
      await sincronizarNotion(true);
    } catch (err) {
      msgTxt(out, 'bad', err.message);
    }
  }

  async function agir(act, el) {
    const id = el.dataset.id, w = id ? byId(id) : null;
    if (act === 'ver-primeiro') return verLogin(false);
    if (act === 'ver-login') return verLogin(true);
    if (act === 'sair') return sair();
    if (act === 'sync-notion') return sincronizarNotion(false);
    if (act === 'toggle-nova-emp') { const f = $('#emp-form'); f.hidden = !f.hidden; $('#emp-msg').textContent = ''; if (!f.hidden) $('#em-nome').focus(); return; }

    /* administrador */
    if (act === 'nova') { const f = $('#nova-form'); f.hidden = !f.hidden; $('#nova-msg').innerHTML = ''; if (!f.hidden) $('#nw-local').focus(); return; }
    if (act === 'mais') { S.limite += 40; return renderLista(); }
    if (act === 'abrir-wo') { S.sel = id; S.detMsg = null; location.hash = 'wos'; renderAll(); const p = $('#det-panel'); if (p) p.scrollIntoView({ block: 'start' }); return; }
    if (act === 'abrir') { S.sel = id; S.detMsg = null; renderLista(); renderDetalhe(); const p = $('#det-panel'); if (p) p.scrollIntoView({ block: 'start' }); return; }
    if (act === 'fechar-det') { S.sel = null; renderLista(); return renderDetalhe(); }

    if (act === 'iniciar' && w) {
      S.detMsg = { t: 'info', m: 'A atualizar no Notion…' }; renderDetalhe();
      try {
        const draft = Object.assign({}, w, { estado: 'curso' });
        await apiCall('saveWo', { wo: draft });
        w.estado = 'curso'; S.detMsg = null; renderAll();
      } catch (err) {
        S.detMsg = { t: 'bad', m: 'Erro ao iniciar WO: ' + err.message }; renderDetalhe();
      }
      return;
    }
    if (act === 'validar' && w && !bloqueada(w)) {
      let v = 0;
      if (w.estado === 'concluida') {
        const inp = $('#d-val');
        v = inp ? parseFloat(inp.value) : w.pontos;
        if (isNaN(v) || v <= 0) { S.detMsg = { t: 'bad', m: 'Indique uma pontuação válida superior a 0.' }; return renderDetalhe(); }
      }
      S.detMsg = { t: 'info', m: 'A gravar validação no Notion…' }; renderDetalhe();
      try {
        const draft = Object.assign({}, w, { validados: round2(v), validada: true, pendencia: false });
        await apiCall('saveWo', { wo: draft });
        Object.assign(w, draft);
        S.detMsg = { t: 'ok', m: 'WO validada com ' + fmtPts(w.validados) + ' pts.' }; renderAll();
      } catch (err) {
        S.detMsg = { t: 'bad', m: 'Erro ao validar WO: ' + err.message }; renderDetalhe();
      }
      return;
    }
    if (act === 'marcar-pendencia' && w && !bloqueada(w)) {
      const mot = ($('#d-pend-mot') ? $('#d-pend-mot').value : '').trim();
      if (!mot) { S.detMsg = { t: 'bad', m: 'Indique o motivo para enviar para as pendências do técnico.' }; return renderDetalhe(); }
      S.detMsg = { t: 'info', m: 'A enviar pendência para o técnico…' }; renderDetalhe();
      try {
        const draft = Object.assign({}, w, { validada: false, validados: 0, pendencia: true, motivo: mot });
        await apiCall('saveWo', { wo: draft });
        Object.assign(w, draft);
        S.detMsg = { t: 'warn', m: 'WO marcada como não validada e enviada para Pendências do técnico.' }; renderAll();
      } catch (err) {
        S.detMsg = { t: 'bad', m: 'Erro ao enviar pendência: ' + err.message }; renderDetalhe();
      }
      return;
    }
    if (act === 'concluir' && w) {
      const v = parseFloat($('#d-val').value);
      if (isNaN(v) || v <= 0) { S.detMsg = { t: 'bad', m: 'Nenhum ponto validado. Registe a WO como insucesso.' }; return renderDetalhe(); }
      S.detMsg = { t: 'info', m: 'A gravar no Notion…' }; renderDetalhe();
      try {
        const draft = Object.assign({}, w, { estado: 'concluida', validados: round2(v), motivo: '', validada: true, pendencia: false });
        await apiCall('saveWo', { wo: draft });
        Object.assign(w, draft);
        S.detMsg = { t: 'ok', m: 'WO concluída com ' + fmtPts(w.validados) + ' pts validados.' }; renderAll();
      } catch (err) {
        S.detMsg = { t: 'bad', m: 'Erro ao concluir WO: ' + err.message }; renderDetalhe();
      }
      return;
    }
    if (act === 'insucesso' && w) {
      const mot = $('#d-mot').value;
      S.detMsg = { t: 'info', m: 'A gravar no Notion…' }; renderDetalhe();
      try {
        const draft = Object.assign({}, w, { estado: 'insucesso', validados: 0, validada: true, pendencia: false, motivo: mot });
        await apiCall('saveWo', { wo: draft });
        Object.assign(w, draft);
        S.detMsg = { t: 'warn', m: 'Insucesso registado: ' + w.motivo + '.' }; renderAll();
      } catch (err) {
        S.detMsg = { t: 'bad', m: 'Erro ao registar insucesso: ' + err.message }; renderDetalhe();
      }
      return;
    }
    if (act === 'fechar-auto') {
      const c = $('#a-emp').value;
      if (c) {
        setSyncMsg('A fechar auto no Notion…');
        try {
          await apiCall('toggleAutoClose', { ym: S.mes, empreiteira: c, close: true });
          S.fechados[chaveAuto(S.mes, c)] = true; S.copiaTxt = null; saveLocalPrefs();
          setSyncMsg('Auto de ' + mesLabel(S.mes) + ' (' + c + ') fechado no servidor.', 'ok');
          renderAll();
        } catch (err) { setSyncMsg('Erro ao fechar auto: ' + err.message, 'bad'); }
      }
      return;
    }
    if (act === 'reabrir-auto') {
      const c = $('#a-emp').value;
      if (c) {
        setSyncMsg('A reabrir auto no Notion…');
        try {
          await apiCall('toggleAutoClose', { ym: S.mes, empreiteira: c, close: false });
          delete S.fechados[chaveAuto(S.mes, c)]; saveLocalPrefs();
          setSyncMsg('Auto de ' + mesLabel(S.mes) + ' (' + c + ') reaberto.', 'ok');
          renderAll();
        } catch (err) { setSyncMsg('Erro ao reabrir auto: ' + err.message, 'bad'); }
      }
      return;
    }
    if (act === 'copiar-auto') {
      const t = textoAuto(), mostrar = () => { S.copiaTxt = t; renderAutos(); };
      try { navigator.clipboard.writeText(t).then(() => { S.copiaTxt = null; renderAutos(); const b = $('[data-act="copiar-auto"]'); if (b) b.textContent = 'Copiado'; }, mostrar); } catch (e) { mostrar(); }
      return;
    }
    if (act === 'toggle-colar') { const b = $('#colar-box'); b.hidden = !b.hidden; if (!b.hidden) $('#excel-txt').focus(); return; }
    if (act === 'processar-colar') { return processarTextoEmpreiteira($('#excel-txt').value); }
    if (act === 'limpar-conf') { S.conferencia = null; $('#excel-in').value = ''; $('#excel-txt').value = ''; $('#btn-limpar-conf').hidden = true; return renderConferencia(); }
    if (act === 'repor-senha') {
      const u = S.users.find(x => x.nif === el.dataset.nif);
      if (u) {
        await apiCall('saveUser', { user: Object.assign({}, u, { resetPassword: true }) });
        u.hasPassword = false;
        renderTecnicos();
        msgTxt($('#tec-msg'), 'ok', 'Palavra-passe de ' + u.nome + ' reposta no Notion. O utilizador deve usar "Primeiro acesso".');
      }
      return;
    }
    if (act === 'toggle-user') {
      const u = S.users.find(x => x.nif === el.dataset.nif);
      if (u && u.nif !== S.user.nif) {
        u.ativo = !u.ativo;
        await apiCall('saveUser', { user: u });
        popularSelects(); renderAll();
      }
      return;
    }
    if (act === 'excluir-user') {
      const nif = el.dataset.nif, nome = el.dataset.nome || nif;
      if (!confirm('Tem a certeza que pretende excluir a equipa "' + nome + '" (NIF ' + nif + ')?')) return;
      el.disabled = true;
      try {
        await apiCall('deleteUser', { nif });
        S.users = S.users.filter(u => u.nif !== nif);
        popularSelects(); renderAll();
        msgTxt($('#tec-msg'), 'ok', 'Equipa "' + nome + '" excluída do Notion.');
      } catch (err) {
        el.disabled = false;
        msgTxt($('#tec-msg'), 'bad', 'Erro ao excluir: ' + err.message);
      }
      return;
    }

    /* técnico: justificativa de pendência */
    if (act === 'enviar-justificativa' && w) {
      const justEl = $('#just-txt-' + w.id);
      const fileEl = $('#just-file-' + w.id);
      const msgEl = $('#just-msg-' + w.id);
      const textoJust = (justEl ? justEl.value : '').trim();
      const file = fileEl && fileEl.files && fileEl.files[0];

      if (!textoJust && !file && !w.anexoNome) {
        msgTxt(msgEl, 'bad', 'Escreva a justificativa ou anexe o PDF/foto da WO.');
        return;
      }
      el.disabled = true;
      msgTxt(msgEl, 'info', 'A enviar justificativa para o administrador…');

      if (file) {
        w.anexoNome = file.name + ' (' + Math.max(1, Math.round(file.size / 1024)) + ' KB)';
      }
      w.justificativa = textoJust;
      w.pendencia = true;

      try {
        await apiCall('saveWo', { wo: w });
        msgTxt(msgEl, 'ok', 'Justificativa e comprovativo enviados com sucesso! O administrador irá rever.');
        renderAll();
      } catch (err) {
        el.disabled = false;
        msgTxt(msgEl, 'bad', 'Erro ao enviar: ' + err.message);
      }
      return;
    }

    /* técnico: nova WO */
    const n = S.nova;
    if (act === 'n-continuar') return continuar();
    if (act === 'n-voltar') { n.msg = null; n.pend = null; n.step = n.step === 3 && n.usou !== 'sim' ? 1 : n.step - 1; return renderNova(); }
    if (act === 'n-enviar') return enviarWo();
    if (act === 'outra-wo') { S.nova = novoFluxo(); renderNova(); renderMinhas(); return window.scrollTo({ top: 0 }); }
    if (act === 'add-eq') { n.pend = { mov: el.dataset.mov, tipo: 'ONT', analise: null, estado: '', serial: '', override: false, msg: null }; n.msg = null; renderNova(); const c = $('#captura'); if (c) c.scrollIntoView({ block: 'center' }); return; }
    if (act === 'cancel-pend') { n.pend = null; return renderNova(); }
    if (act === 'tirar-foto') { $('#foto-in').value = ''; return $('#foto-in').click(); }
    if (act === 'override') { n.pend.override = true; return renderNova(); }
    if (act === 'usar-cod') { n.pend.serial = el.dataset.c; n.pend.codigoLido = el.dataset.c; return renderNova(); }
    if (act === 'guardar-eq') return guardarEq();
    if (act === 'rem-n-eq') { (el.dataset.mov === 'instalado' ? n.inst : n.rec).splice(parseInt(el.dataset.i, 10), 1); return renderNova(); }
  }

  document.addEventListener('click', ev => { const el = ev.target.closest('[data-act]'); if (el) agir(el.dataset.act, el); });
  document.addEventListener('input', ev => {
    const t = ev.target;
    if (t.id === 'min-q') renderMinhas();
    if (t.dataset.bind && S.nova && t.type !== 'radio' && t.tagName !== 'SELECT') S.nova[t.dataset.bind] = t.value;
    if (t.dataset.bindpend && S.nova && S.nova.pend && t.tagName !== 'SELECT') S.nova.pend[t.dataset.bindpend] = t.dataset.bindpend === 'serial' ? t.value.toUpperCase() : t.value;
  });
  document.addEventListener('change', ev => {
    const t = ev.target;
    if (t.dataset.woHora) {
      const w = byId(t.dataset.woHora);
      if (w && t.value) {
        w.enviadoEm = w.data + 'T' + t.value;
        w.pontos = calcularPontosWo(w.tipo, w.enviadoEm).total;
        renderDetalhe(); renderLista();
      }
    }
    if (t.dataset.bind && S.nova) { S.nova[t.dataset.bind] = t.value; if (t.type === 'radio') { if (t.dataset.bind === 'resultado' && t.value === 'sucesso') S.nova.motivo = ''; renderNova(); } }
    if (t.dataset.bindpend && S.nova && S.nova.pend && t.tagName === 'SELECT') S.nova.pend[t.dataset.bindpend] = t.value;
  });

  $('#tc-papel').addEventListener('change', e => {
    const isTec = e.target.value === 'tecnico';
    $('#tc-emp-wrap').hidden = !isTec;
    $('#tc-zona-wrap').hidden = !isTec;
  });
  $('#u-fil-emp').addEventListener('change', renderTecnicos);
  $('#p-fil-tec').addEventListener('change', renderPainel);

  $('#excel-in').addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => processarTextoEmpreiteira(String(ev.target.result || ''));
    reader.readAsText(file);
  });

  $('#foto-in').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if (f) processarFoto(f); });
  $('#login-form').addEventListener('submit', fazerLogin);
  $('#pa-form').addEventListener('submit', primeiroAcesso);
  $('#mes').addEventListener('change', e => { S.mes = e.target.value; S.sel = null; S.detMsg = null; S.limite = 40; S.copiaTxt = null; S.conferencia = null; renderAll(); });
  ['#f-q', '#f-emp', '#f-eq', '#f-es'].forEach(s => $(s).addEventListener('input', () => { S.limite = 40; renderLista(); }));
  ['#e-q', '#e-mov', '#e-lei'].forEach(s => $(s).addEventListener('input', renderEquip));
  $('#a-emp').addEventListener('change', () => { S.copiaTxt = null; renderAutos(); if (S.conferencia) renderConferencia(); });
  $('#meta').addEventListener('input', e => { const v = parseFloat(e.target.value); if (!isNaN(v)) { S.meta = Math.min(100, Math.max(0, v)); renderPainel(); } });

  $('#emp-form').addEventListener('submit', e => {
    e.preventDefault();
    const nome = $('#em-nome').value.trim(), out = $('#emp-msg');
    if (!nome) { out.textContent = 'Indique o nome.'; return; }
    if (S.empreiteiras.some(x => x.toLowerCase() === nome.toLowerCase())) { out.textContent = 'Já existe.'; return; }
    S.empreiteiras.push(nome);
    saveLocalPrefs(); $('#em-nome').value = ''; popularSelects();
    $('#tc-emp').value = nome;
    $('#emp-form').hidden = true;
    msgTxt($('#tec-msg'), 'ok', 'Empreiteira "' + nome + '" adicionada.');
  });

  $('#tec-form').addEventListener('submit', async e => {
    e.preventDefault();
    const nome = $('#tc-nome').value.trim();
    const nif = $('#tc-nif').value.replace(/\D/g, '');
    const papel = $('#tc-papel').value;
    const empreiteira = papel === 'tecnico' ? $('#tc-emp').value : '';
    const zona = papel === 'tecnico' ? $('#tc-zona').value.trim() : '';
    const out = $('#tec-msg'), btn = $('#btn-auth-nif');

    if (!nome) return msgTxt(out, 'bad', 'Indique o nome da equipa ou utilizador.');
    if (!nifValido(nif)) return msgTxt(out, 'bad', 'NIF inválido. Confirme os 9 dígitos.');
    if (S.users.some(u => u.nif === nif)) return msgTxt(out, 'bad', 'Este NIF já está registado.');
    if (papel === 'tecnico' && !empreiteira) return msgTxt(out, 'bad', 'Selecione a empreiteira desta equipa.');

    btn.disabled = true;
    msgTxt(out, 'info', 'A gravar no Notion…');
    const novoUser = { nif, nome, zona, empreiteira, papel, ativo: true, salt: '', hash: '' };
    try {
      const res = await apiCall('saveUser', { user: novoUser });
      novoUser.pageId = res.pageId;
      S.users.push(novoUser);
      $('#tc-nome').value = ''; $('#tc-nif').value = ''; $('#tc-zona').value = '';
      popularSelects(); renderAll();
      msgTxt(out, 'ok', nome + ' (NIF ' + nif + ') autorizado no Notion.');
    } catch (err) {
      msgTxt(out, 'bad', 'Erro ao gravar no Notion: ' + err.message);
    } finally {
      btn.disabled = false;
    }
  });

  $('#nova-form').addEventListener('submit', async e => {
    e.preventDefault();
    const local = $('#nw-local').value.trim(), data = $('#nw-data').value, hora = $('#nw-hora').value || '10:00', tipo = $('#nw-tipo').value, equipaNif = $('#nw-equipa').value;
    if (!local || !data || !equipaNif) { $('#nova-msg').innerHTML = '<div class="msg bad">Preencha a equipa, localidade e data.</div>'; return; }
    const ym = data.slice(0, 7), n = S.wos.filter(w => w.id.startsWith('WO-' + ym.replace('-', '') + '-')).length + 1;
    const enviadoEm = data + 'T' + hora;
    const calc = calcularPontosWo(tipo, enviadoEm);
    const emp = eqEmp(equipaNif);
    const w = {
      id: 'WO-' + ym.replace('-', '') + '-' + pad(n, 4),
      data, enviadoEm, fonteHora: 'Administrador',
      empreiteira: emp, local, tipo,
      equipa: equipaNif, pontos: calc.total,
      validados: 0, estado: 'agendada', motivo: '', usouEquip: false, equip: [], validada: true, pendencia: false, justificativa: '', anexoNome: '', registadoPor: equipaNif
    };
    if (bloqueada(w)) { $('#nova-msg').innerHTML = '<div class="msg bad">O auto desse mês (' + emp + ') está fechado.</div>'; return; }
    $('#nova-msg').innerHTML = '<div class="msg info">A criar WO no Notion…</div>';
    try {
      await apiCall('saveWo', { wo: w });
      S.wos.push(w); S.mes = ym; S.sel = w.id; S.detMsg = { t: 'ok', m: 'WO criada no Notion.' };
      $('#nova-form').hidden = true; $('#nw-local').value = ''; popularSelects(); renderAll();
    } catch (err) {
      $('#nova-msg').innerHTML = '<div class="msg bad">Erro ao criar WO: ' + esc(err.message) + '</div>';
    }
  });

  window.addEventListener('hashchange', vista);
  window.addEventListener('online', () => sincronizarNotion(true));

  loadLocalPrefs();
  sincronizarNotion(false);
})();
</script>
<script>
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }
</script>
</body>
</html>
