/**
 * Pra Qual Escola — turmas já atribuídas, lidas da planilha da Secretaria.
 *
 * Projeto avulso do Google Apps Script (não fica dentro da planilha). Lê a planilha "Atribuição - Substituição
 * DESC 2027" e manda ao banco, para cada turma, só escola, período, turma e se já foi atribuída (sim/não).
 * Nunca manda nome nem matrícula de professor.
 *
 * SOMENTE LEITURA: o manifesto (appsscript.json) dá a este projeto apenas a permissão de VER planilhas. O Google
 * recusa qualquer tentativa de alterar a planilha. Este código também não tem nenhum comando de escrita.
 *
 * Instalação: ver LEIAME.md, na mesma pasta do repositório.
 */

var PLANILHA_ID = '1P9ms9xpmcvO91Z_HjLtVwFBvIE2Qe__jhEfTrNXfnGc';
var SUPABASE_URL = 'https://fvyholoabfjjynrycvof.supabase.co';
// Chave publicável: feita para ficar em código aberto. A proteção é a SENHA, guardada nas propriedades do script.
var CHAVE_PUBLICAVEL = 'sb_publishable_6mh1ihgP81j4FAKc26DxOQ_aONil94m';
var CAMPANHA = 'atribuicao-desc-2027';

// ---------------------------------------------------------------------------------------------------------------
// Leitura das linhas (funções puras, cobertas por teste no repositório)
// ---------------------------------------------------------------------------------------------------------------

function semAcento(texto) {
  return String(texto == null ? '' : texto)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

function normalizar(texto) {
  return semAcento(texto).toUpperCase().replace(/[ªº°]/g, '').replace(/\s+/g, ' ').trim();
}

function lerAno(parte) {
  if (parte === 'BERCARIO') return 'bercario';
  var m = parte.match(/^INFANTIL ?(I|L|1|II|LL|2)$/);
  if (m) return m[1] === 'II' || m[1] === 'LL' || m[1] === '2' ? 'infantil2' : 'infantil1';
  m = parte.match(/^([12])A? ?ETAPA PRE$/) || parte.match(/^PRE ?([12])$/);
  if (m) return 'pre' + m[1];
  m = parte.match(/^([1-5])O? ?ANO$/);
  if (m) return 'ano' + m[1];
  return null;
}

/** "2ª ETAPA PRÉ A" → {ano: 'pre2', letra: 'A'}; "BERÇÁRIO A - Integral" → {ano: 'bercario', letra: 'A'}. */
function lerTurma(texto) {
  var t = normalizar(texto).replace(/\s*-\s*INTEGRAL$/, '');
  var m = t.match(/^(.*\S) ([A-Z])$/);
  if (!m) return null;
  var ano = lerAno(m[1]);
  return ano ? { ano: ano, letra: m[2] } : null;
}

/** "Manhã" → 'manha'; "Tarde" → 'tarde'. */
function lerPeriodo(texto) {
  var p = normalizar(texto);
  if (p.indexOf('MANH') === 0) return 'manha';
  if (p.indexOf('TARDE') === 0) return 'tarde';
  return null;
}

/**
 * Matriz de valores da aba (como getValues() devolve) → linhas para o banco.
 * O cabeçalho é achado pelo conteúdo (há linhas de título acima dele) e as colunas pelo nome.
 * Devolve { linhas: [{escola, ano, letra, periodo, atribuida}], ignoradas: [{linha, escola, turma, periodo}] }.
 */
function montarLinhas(valores) {
  var iCab = -1;
  var col = {};
  for (var i = 0; i < valores.length && iCab < 0; i++) {
    var nomes = valores[i].map(normalizar);
    if (nomes.indexOf('ESCOLA') >= 0 && nomes.indexOf('TURMA') >= 0) {
      iCab = i;
      nomes.forEach(function (nome, j) {
        if (nome === 'ESCOLA') col.escola = j;
        else if (nome === 'TURMA') col.turma = j;
        else if (nome.indexOf('PERIODO') === 0) col.periodo = j;
        else if (nome.indexOf('PROFESSOR') === 0) col.professor = j;
      });
    }
  }
  if (iCab < 0 || col.periodo == null || col.professor == null) {
    throw new Error('Cabeçalho da planilha não encontrado (Escola, Período, Turma, Professor Atribuído).');
  }

  var linhas = [];
  var ignoradas = [];
  var escolaAnterior = '';
  var periodoAnterior = '';
  for (var k = iCab + 1; k < valores.length; k++) {
    var v = valores[k];
    var escola = String(v[col.escola] == null ? '' : v[col.escola]).trim();
    var turmaTexto = String(v[col.turma] == null ? '' : v[col.turma]).trim();
    var periodoTexto = String(v[col.periodo] == null ? '' : v[col.periodo]).trim();
    if (!turmaTexto) continue; // linha vazia ou de separação
    // Células mescladas só trazem o valor na primeira linha: herda escola e período da linha de cima.
    if (escola) escolaAnterior = escola; else escola = escolaAnterior;
    if (periodoTexto) periodoAnterior = periodoTexto; else periodoTexto = periodoAnterior;

    var turma = lerTurma(turmaTexto);
    var periodo = lerPeriodo(periodoTexto);
    if (!escola || !turma || !periodo) {
      ignoradas.push({ linha: k + 1, escola: escola, turma: turmaTexto, periodo: periodoTexto });
      continue;
    }
    linhas.push({
      escola: escola,
      ano: turma.ano,
      letra: turma.letra,
      periodo: periodo,
      atribuida: String(v[col.professor] == null ? '' : v[col.professor]).trim() !== '',
    });
  }
  return { linhas: linhas, ignoradas: ignoradas };
}

/** Respostas do banco que significam "parar de vez": campanha encerrada ou senha recusada/não cadastrada. */
function deveDesligar(corpo) {
  return /encerrada|Sincroniza\S*o recusada/.test(String(corpo));
}

// ---------------------------------------------------------------------------------------------------------------
// Execução no Google
// ---------------------------------------------------------------------------------------------------------------

/** Lê a planilha e manda o retrato ao banco. Roda a cada edição e a cada minuto. */
function sincronizar() {
  var trava = LockService.getScriptLock();
  if (!trava.tryLock(5000)) return; // já há uma rodada em curso
  try {
    var senha = PropertiesService.getScriptProperties().getProperty('SENHA');
    if (!senha) throw new Error('Falta a propriedade SENHA em Configurações do projeto > Propriedades do script.');

    // API de planilhas (serviço avançado "Sheets"): aceita a permissão só de leitura, ao contrário de
    // SpreadsheetApp.openById, que exige a de edição. Intervalo sem nome de aba = primeira aba.
    var valores = Sheets.Spreadsheets.Values.get(PLANILHA_ID, 'A:Z').values || [];
    var montagem = montarLinhas(valores);
    if (montagem.ignoradas.length) Logger.log('Linhas não reconhecidas: ' + JSON.stringify(montagem.ignoradas));

    var resposta = UrlFetchApp.fetch(SUPABASE_URL + '/rest/v1/rpc/pqe_campanha_sincronizar', {
      method: 'post',
      contentType: 'application/json',
      headers: { apikey: CHAVE_PUBLICAVEL },
      payload: JSON.stringify({ p_campanha: CAMPANHA, p_senha: senha, p_linhas: montagem.linhas }),
      muteHttpExceptions: true,
    });
    var codigo = resposta.getResponseCode();
    var corpo = resposta.getContentText();
    if (codigo === 200) {
      Logger.log('Sincronizado: ' + corpo);
      return;
    }
    if (deveDesligar(corpo)) {
      apagarGatilhos();
      Logger.log('O banco recusou (' + corpo + '). Gatilhos apagados: a sincronização parou.');
      return;
    }
    throw new Error('O banco respondeu ' + codigo + ': ' + corpo);
  } finally {
    trava.releaseLock();
  }
}

function apagarGatilhos() {
  ScriptApp.getProjectTriggers().forEach(function (g) {
    ScriptApp.deleteTrigger(g);
  });
}

/** Rode uma vez, à mão: cria os gatilhos (a cada edição e a cada minuto) e faz a primeira sincronização. */
function instalar() {
  apagarGatilhos();
  try {
    ScriptApp.newTrigger('sincronizar').forSpreadsheet(PLANILHA_ID).onEdit().create();
    Logger.log('Gatilho "a cada edição" criado.');
  } catch (e) {
    Logger.log('Gatilho "a cada edição" não foi aceito (' + e.message + '). O de 1 minuto basta.');
  }
  ScriptApp.newTrigger('sincronizar').timeBased().everyMinutes(1).create();
  Logger.log('Gatilho "a cada minuto" criado.');
  sincronizar();
}

/** Rode à mão para desligar tudo. */
function desinstalar() {
  apagarGatilhos();
  Logger.log('Gatilhos apagados: a sincronização parou.');
}
