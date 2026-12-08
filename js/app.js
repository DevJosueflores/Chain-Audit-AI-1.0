/* Chain Audit AI — JavaScript */

/* ===== View switching ===== */
function showView(name){
  var dash = name === "dashboard";
  document.getElementById("view-dashboard").hidden = !dash;
  document.getElementById("view-audit").hidden = dash;
  var navs = document.querySelectorAll(".nav button");
  navs.forEach(function(b){
    var key = b.getAttribute("data-nav");
    b.classList.toggle("active", dash ? key === "dashboard" : key === "audits");
  });
  window.scrollTo({top:0, behavior:"smooth"});
}
document.querySelectorAll("[data-goto]").forEach(function(el){
  el.addEventListener("click", function(){ showView(el.getAttribute("data-goto")); });
});
document.querySelectorAll(".nav button").forEach(function(b){
  b.addEventListener("click", function(){
    var key = b.getAttribute("data-nav");
    if(key === "dashboard") showView("dashboard");
    else if(key === "audits") showView("audits");
    else if(key === "alerts"){ showView("dashboard"); setTimeout(function(){ document.getElementById("alertsPanel").scrollIntoView({behavior:"smooth", block:"center"}); }, 60); }
    else if(key === "contracts"){ showView("dashboard"); setTimeout(function(){ document.getElementById("contractsPanel").scrollIntoView({behavior:"smooth", block:"center"}); }, 60); }
    else if(key === "reports"){ showView("audits"); showToast("Rode uma análise e use Copiar ou Baixar relatório no editor."); }
    else showToast("Seção " + b.textContent.trim() + " — em breve nesta versão.");
  });
});
document.getElementById("bellBtn").addEventListener("click", function(){
  showView("dashboard");
  setTimeout(function(){ document.getElementById("alertsPanel").scrollIntoView({behavior:"smooth", block:"center"}); }, 60);
  if(!window.__sessionAudits || !window.__sessionAudits.length) showToast("Sem alertas no momento — nenhuma auditoria foi feita ainda.");
});
document.getElementById("viewAllAlerts").addEventListener("click", function(){
  if(!window.__sessionAudits || !window.__sessionAudits.length){ showToast("Sem alertas ainda — rode a primeira auditoria no editor."); return; }
  document.getElementById("alertsPanel").scrollIntoView({behavior:"smooth", block:"center"});
});

/* ===== Real session dashboard (starts empty, fills only from real audits) ===== */
window.__sessionAudits = [];
var dashRangeDays = 30;
function visibleAudits(){
  var all = window.__sessionAudits;
  if(!dashRangeDays) return all.slice();
  var cutoff = Date.now() - dashRangeDays*24*60*60*1000;
  return all.filter(function(a){
    /* Audits saved before timestamps existed count as current. */
    var ts = typeof a.ts === "number" ? a.ts : Date.now();
    return ts >= cutoff;
  });
}
function updateDashboard(){
  var audits = visibleAudits();
  var totalRisks = audits.reduce(function(s,a){ return s + a.findings.length; }, 0);
  var last = audits.length ? audits[audits.length-1] : null;
  document.getElementById("dashTotal").textContent = audits.length;
  document.getElementById("dashAudits").textContent = audits.length;
  document.getElementById("dashRisks").textContent = totalRisks;
  document.getElementById("dashScore").textContent = last ? (last.score + "/100") : "—";
  document.getElementById("emptyHero").hidden = audits.length > 0;
  /* Overview */
  document.getElementById("overviewEmpty").hidden = audits.length > 0;
  var live = document.getElementById("overviewLive"); live.hidden = !last;
  if(last){
    var circ = 389.6;
    var fg = document.getElementById("dashDonutFg");
    fg.style.strokeDashoffset = circ - (circ * last.score / 100);
    fg.style.stroke = last.score >= 85 ? "#22C55E" : last.score >= 60 ? "#F59E0B" : "#E53935";
    document.getElementById("dashDonutValue").textContent = last.score + "%";
    var counts = {critical:0,high:0,medium:0,low:0,info:0};
    last.findings.forEach(function(f){ counts[f.severity]++; });
    document.getElementById("dashLegend").innerHTML =
      '<div><span class="ld" style="background:var(--critical)"></span>Crítico<b>'+counts.critical+'</b></div>' +
      '<div><span class="ld" style="background:var(--high)"></span>Alto<b>'+counts.high+'</b></div>' +
      '<div><span class="ld" style="background:var(--medium)"></span>Médio<b>'+counts.medium+'</b></div>' +
      '<div><span class="ld" style="background:var(--low)"></span>Baixo<b>'+counts.low+'</b></div>';
    document.getElementById("dashOverviewTitle").textContent = last.filename;
    document.getElementById("dashOverviewText").textContent = "Última auditoria em " + last.when + " · Score " + last.score + "/100 · " + last.findings.length + " achado(s). Abra Audits para ver a linha exata de cada achado e o relatório completo.";
  }
  /* Alerts: from real findings of all session audits, newest first */
  var allFindings = [];
  audits.slice().reverse().forEach(function(a){ a.findings.forEach(function(f){ allFindings.push({a:a, f:f}); }); });
  document.getElementById("alertsEmpty").hidden = allFindings.length > 0;
  var alertsList = document.getElementById("alertsList"); alertsList.hidden = !allFindings.length;
  if(allFindings.length){
    var sevClass = {critical:"crit", high:"warn", medium:"info", low:"info", info:"ok"};
    alertsList.innerHTML = allFindings.slice(0,5).map(function(x){
      return '<div class="alert"><div class="alert-icon '+(sevClass[x.f.severity]||"info")+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/></svg></div><div><b>'+escapeHtml(x.f.title)+'</b><span>'+escapeHtml(x.a.filename)+' · linha '+x.f.hits[0].line+'</span></div><time>'+x.a.whenShort+'</time></div>';
    }).join("");
  } else { alertsList.innerHTML = ""; }
  /* Recent contracts: real audits only */
  document.getElementById("contractsEmpty").hidden = audits.length > 0;
  var cList = document.getElementById("contractsList"); cList.hidden = !audits.length;
  if(audits.length){
    cList.innerHTML = audits.slice().reverse().map(function(a){
      var cls = a.score >= 85 ? "ok" : a.score >= 60 ? "warn" : "bad";
      return '<div class="audit-item"><div class="ai-main"><b>'+escapeHtml(a.filename)+'</b><span>'+a.when+' · '+a.findings.length+' achado(s)</span></div><span class="score-pill '+cls+'">'+a.score+'/100</span><button class="btn btn-sm" type="button" data-goto="audits">Ver</button></div>';
    }).join("");
    cList.querySelectorAll("[data-goto]").forEach(function(el){ el.addEventListener("click", function(){ showView(el.getAttribute("data-goto")); }); });
  } else { cList.innerHTML = ""; }
}

$("dateFilter").addEventListener("change", function(){
  dashRangeDays = parseInt(this.value, 10) || 0;
  updateDashboard();
});

/* ===== Audit engine (16 rules) ===== */
var SAMPLES = {
vulnerable: {
  name: "Vault.sol",
  code: "// SPDX-License-Identifier: MIT\npragma solidity ^0.7.0;\n\ncontract Vault {\n    mapping(address => uint256) public balances;\n    address public owner;\n    IUniswapV2Pair public pair;\n\n    constructor() {\n        owner = tx.origin;\n    }\n\n    function deposit() public payable {\n        balances[msg.sender] += msg.value;\n    }\n\n    function withdraw(uint256 amount) public {\n        require(balances[msg.sender] >= amount);\n        (bool ok, ) = msg.sender.call{value: amount}(\"\");\n        balances[msg.sender] -= amount;\n    }\n\n    function kill() public {\n        selfdestruct(payable(owner));\n    }\n\n    function getPrice() public view returns (uint256) {\n        (uint112 r0, uint112 r1, ) = pair.getReserves();\n        return uint256(r1) * 1e18 / uint256(r0);\n    }\n\n    function getRandom() public view returns (uint256) {\n        return uint256(blockhash(block.number - 1)) % 100;\n    }\n\n    function isExpired(uint256 ts) public view returns (bool) {\n        return block.timestamp > ts;\n    }\n}"
},
token: {
  name: "MeuToken.sol",
  code: "// SPDX-License-Identifier: MIT\npragma solidity 0.8.20;\n\ncontract MeuToken {\n    string public name = \"MeuToken\";\n    mapping(address => uint256) public balanceOf;\n    address public owner;\n    uint256 public totalSupply;\n\n    constructor() { owner = msg.sender; }\n\n    function mint(address to, uint256 amount) public {\n        balanceOf[to] += amount;\n        totalSupply += amount;\n    }\n\n    function transfer(address to, uint256 amount) public {\n        require(balanceOf[msg.sender] >= amount);\n        balanceOf[msg.sender] -= amount;\n        balanceOf[to] += amount;\n    }\n\n    function execute(address target, bytes calldata data) public {\n        target.delegatecall(data);\n    }\n}"
},
secure: {
  name: "VaultSeguro.sol",
  code: "// SPDX-License-Identifier: MIT\npragma solidity 0.8.24;\n\nimport \"@openzeppelin/contracts/utils/ReentrancyGuard.sol\";\n\ncontract VaultSeguro is ReentrancyGuard {\n    mapping(address => uint256) public balances;\n    address public immutable owner;\n\n    constructor() { owner = msg.sender; }\n\n    modifier onlyOwner() {\n        require(msg.sender == owner, \"not owner\");\n        _;\n    }\n\n    function deposit() public payable {\n        require(msg.value > 0, \"zero value\");\n        balances[msg.sender] += msg.value;\n    }\n\n    function withdraw(uint256 amount) public nonReentrant {\n        require(amount > 0, \"zero amount\");\n        require(balances[msg.sender] >= amount, \"saldo insuficiente\");\n        balances[msg.sender] -= amount;\n        (bool ok, ) = payable(msg.sender).call{value: amount}(\"\");\n        require(ok, \"transfer failed\");\n    }\n\n    function setFeeAddress(address feeAddr) public onlyOwner {\n        require(feeAddr != address(0), \"zero address\");\n    }\n}"
}
};

var CHECKS_DEF = [
  {id:"reentrancy", name:"Reentrância", desc:"Chamada externa antes de atualizar o estado"},
  {id:"txorigin", name:"tx.origin na autenticação", desc:"Uso de tx.origin para definir dono ou autorizar"},
  {id:"delegatecall", name:"delegatecall inseguro", desc:"delegatecall para endereço controlado pelo usuário"},
  {id:"selfdestruct", name:"selfdestruct desprotegido", desc:"Destruição do contrato sem controle de acesso"},
  {id:"unchecked-call", name:"Chamada externa sem verificação", desc:"call / send sem checar o retorno"},
  {id:"overflow", name:"Overflow (Solidity < 0.8)", desc:"Aritmética sem SafeMath em compilador antigo"},
  {id:"access-mint", name:"Função sensível sem onlyOwner", desc:"mint, kill ou execute públicos sem restrição"},
  {id:"timestamp", name:"Dependência de block.timestamp", desc:"Lógica crítica baseada no tempo do bloco"},
  {id:"randomness", name:"Aleatoriedade fraca", desc:"blockhash / timestamp como fonte de sorteio"},
  {id:"floating-pragma", name:"Pragma flutuante", desc:"Versão do compilador não fixada"},
  {id:"dos-loop", name:"Loop sobre array dinâmico", desc:"Risco de negação de serviço por gas"},
  {id:"zero-address", name:"Endereço zero não validado", desc:"Funções que recebem address sem checagem"},
  {id:"transfer-2300", name:"transfer() / send() legados", desc:"Limite de 2300 gas pode quebrar carteiras"},
  {id:"visibility", name:"Função sem visibilidade", desc:"Função sem public / private / internal explícito"},
  {id:"oracle-manipulation", name:"Manipulação de oráculo de preço", desc:"Preço spot de AMM ou feed sem checagem de atualização"},
  {id:"unlimited-mint", name:"Mint sem limite de supply", desc:"Emissão sem teto (cap) de fornecimento total"}
];

var lastReport = null;
var currentFilter = "all";

function $(id){ return document.getElementById(id); }
function escapeHtml(s){
  return String(s == null ? "" : s)
    .replace(/&/g,"&amp;")
    .replace(/</g,"&lt;")
    .replace(/>/g,"&gt;")
    .replace(/"/g,"&quot;")
    .replace(/'/g,"&#39;");
}
function linesOf(code){ return code.split("\n"); }
function findLines(code, regex){
  var out=[]; var ls=linesOf(code);
  for(var i=0;i<ls.length;i++){ if(regex.test(ls[i])){ out.push({line:i+1, text:ls[i].trim()}); regex.lastIndex=0; } }
  return out;
}
function has(code, regex){ regex.lastIndex=0; return regex.test(code); }

function runRules(code){
  var findings=[];
  function add(sev, ruleId, title, desc, fix, hits){
    if(hits && hits.length){ findings.push({severity:sev, ruleId:ruleId, title:title, desc:desc, fix:fix, hits:hits}); }
  }
  var callHits = findLines(code, /\.call\s*\{|\.call\s*\(/g);
  var reentrancyHits=[];
  var ls=linesOf(code);
  callHits.forEach(function(h){
    for(var j=h.line; j<Math.min(ls.length, h.line+4); j++){
      if(/balances\[|balanceOf\[|-=|=\s*0/.test(ls[j]||"")){ reentrancyHits.push(h); break; }
    }
  });
  if(!has(code,/nonReentrant|ReentrancyGuard/)) add("critical","reentrancy","Possível reentrância em saque","Uma chamada externa de valor acontece antes da atualização do saldo. Um contrato atacante pode chamar a função de novo, repetidas vezes, antes do saldo ser reduzido — o padrão do ataque ao The DAO.","Atualize o estado antes da chamada externa (checks-effects-interactions) e use nonReentrant / ReentrancyGuard do OpenZeppelin.", reentrancyHits);

  add("high","txorigin","Uso de tx.origin para autenticação","tx.origin pode ser manipulado por um contrato intermediário e não identifica quem realmente chamou a função. Isso permite phishing de autorização.","Troque tx.origin por msg.sender em qualquer checagem de dono ou permissão.", findLines(code,/tx\.origin/g));

  add("critical","delegatecall","delegatecall para alvo externo","delegatecall executa código de outro contrato no contexto de armazenamento deste contrato. Se o alvo for controlado pelo usuário, ele pode sobrescrever dono, saldos e qualquer variável.","Nunca faça delegatecall para endereços vindos de parâmetro. Fixe o alvo, valide com lista permitida e proteja a função com onlyOwner.", findLines(code,/\.delegatecall\s*\(/g));

  var sdHits = findLines(code,/selfdestruct|suicide\s*\(/g);
  if(sdHits.length && !has(code,/onlyOwner/)) add("critical","selfdestruct","selfdestruct sem controle de acesso","Qualquer pessoa pode destruir o contrato e forçar o envio do saldo para outro endereço, travando o sistema e os fundos ligados a ele.","Remova o selfdestruct ou proteja a função com onlyOwner e, idealmente, um timelock.", sdHits);
  else if(sdHits.length) add("medium","selfdestruct","Uso de selfdestruct","Mesmo protegido, selfdestruct é irreversível e teve o comportamento alterado em atualizações recentes do protocolo (EIP-6780). Avalie se ele é realmente necessário.","Prefira pausar o contrato e migrar os fundos em vez de destruí-lo.", sdHits);

  var unchecked=[];
  ls.forEach(function(l,i){ if(/\.call\s*\{|\.call\s*\(/.test(l) && !/require\s*\(/.test(l)){
    var window = ls.slice(i, i+3).join(" ");
    if(!/require\s*\(\s*(ok|success|sent)/.test(window) && !/if\s*\(\s*!(ok|success)/.test(window)) unchecked.push({line:i+1, text:l.trim()});
  }});
  add("medium","unchecked-call","Retorno de chamada externa não verificado","Se a chamada externa falhar e o retorno não for checado, o contrato continua como se o pagamento tivesse sido feito, gerando inconsistência de saldo.","Capture o bool de retorno e faça require(ok) logo após a chamada.", unchecked);

  var pragmaMatch = code.match(/pragma solidity\s+[\^>=<]*\s*0\.(\d+)\./);
  var minor = pragmaMatch ? parseInt(pragmaMatch[1],10) : null;
  var verMatch = code.match(/pragma solidity\s+[\^>=<]*\s*(\d+)\.(\d+)\./);
  var major = verMatch ? parseInt(verMatch[1],10) : null;
  if(major===0 && minor!==null && minor<8 && !has(code,/SafeMath/)){
    add("high","overflow","Aritmética sem proteção em Solidity < 0.8","Antes do Solidity 0.8, somas e subtrações estouravam silenciosamente (overflow/underflow), permitindo criar saldos do nada.","Migre para Solidity ^0.8.0 (checagem nativa) ou use a biblioteca SafeMath em todas as operações.", findLines(code,/pragma solidity/g));
  }

  var sensHits=[];
  ls.forEach(function(l,i){
    var m = l.match(/function\s+(mint|kill|destroy|execute|setOwner|upgrade)\b[^\{]*public/);
    if(m && !/onlyOwner|onlyAdmin/.test(l)) sensHits.push({line:i+1, text:l.trim()});
  });
  add("high","access-mint","Função sensível pública sem restrição de acesso","Funções como mint, execute ou kill marcadas como public sem modifier de dono permitem que qualquer carteira as chame.","Adicione onlyOwner (ou controle por papéis) a toda função que emite tokens, executa código ou altera dono.", sensHits);

  add("medium","timestamp","Dependência de block.timestamp","Mineradores/validadores têm margem para ajustar o timestamp do bloco. Usá-lo em lógica crítica (prazos, sorteios, juros) abre espaço para manipulação.","Evite decisões críticas só com block.timestamp; para prazos, aceite a margem de alguns segundos/minutos.", findLines(code,/block\.timestamp|now\b/g));

  add("high","randomness","Aleatoriedade previsível on-chain","blockhash, block.timestamp e block.number são públicos e previsíveis — qualquer atacante consegue calcular o “sorteio” antes de apostar.","Use um oráculo de aleatoriedade verificável, como Chainlink VRF, para qualquer sorteio com valor.", findLines(code,/blockhash|block\.difficulty|block\.timestamp.*%|keccak256\([^)]*block/g));

  if(has(code,/pragma solidity\s+\^|pragma solidity\s+>=/)){
    add("low","floating-pragma","Pragma flutuante","Com ^ ou >=, o contrato pode ser compilado com uma versão diferente da testada, mudando comportamento e introduzindo bugs conhecidos de compilador.","Fixe a versão exata, por exemplo: pragma solidity 0.8.24;", findLines(code,/pragma solidity\s+[\^>=]/g));
  }

  var loopHits=[];
  ls.forEach(function(l,i){ if(/for\s*\([^)]*\.length/.test(l)) loopHits.push({line:i+1,text:l.trim()}); });
  add("medium","dos-loop","Loop sobre coleção dinâmica","Iterar sobre um array que cresce com usuários pode ultrapassar o limite de gas do bloco e travar a função para sempre (negação de serviço).","Evite loops sobre dados dinâmicos; prefira o padrão pull-over-push e paginação.", loopHits);

  var addrFuncs=[];
  ls.forEach(function(l,i){ if(/function\s+\w+\s*\([^)]*address\s+\w+/.test(l)) addrFuncs.push({line:i+1,text:l.trim()}); });
  if(addrFuncs.length && !has(code,/address\(0\)/)) add("low","zero-address","Endereço zero não validado","Endereços recebidos por parâmetro não são checados contra address(0). Um erro de digitação pode queimar tokens ou travar a propriedade do contrato.","Adicione require(endereco != address(0)) no início das funções que recebem address.", addrFuncs.slice(0,3));

  add("low","transfer-2300","Uso de transfer() / send()","transfer e send repassam só 2300 de gas, o que quebra carteiras de contrato e multisigs modernos e pode travar saques.","Use call{value: amount}(\"\") com verificação de retorno e proteção contra reentrância.", findLines(code,/\.transfer\s*\(|\.send\s*\(/g));

  var visHits=[];
  ls.forEach(function(l,i){
    if(/^\s*function\s+\w+\s*\([^)]*\)\s*\{/.test(l) || /^\s*function\s+\w+\s*\([^)]*\)\s+(returns|return)/.test(l)) visHits.push({line:i+1,text:l.trim()});
  });
  add("info","visibility","Função sem visibilidade explícita","Funções sem public/private/internal dependem do padrão antigo do compilador e geram erro nas versões atuais.","Declare a visibilidade explicitamente em todas as funções.", visHits);

  /* Oracle price manipulation: spot price from AMM reserves / slot0, or a price feed read without staleness check */
  var ammHits = findLines(code,/\.getReserves\s*\(|\.slot0\s*\(|sync\s*\(\s*\)|observe\s*\(/g);
  if(ammHits.length){
    add("high","oracle-manipulation","Preço spot de AMM usado como oráculo","O preço é lido direto das reservas (getReserves) ou do slot0 do pool, no mesmo bloco. Um atacante com flash loan movimenta as reservas, distorce o preço por um instante e lucra em empréstimos, liquidações ou trocas que usam esse preço.","Não use preço spot de AMM como oráculo. Use um feed descentralizado (Chainlink) ou TWAP (preço médio no tempo) e valide desvios máximos antes de aceitar o valor.", ammHits);
  } else {
    var feedHits = findLines(code,/latestRoundData|latestAnswer|getPrice\s*\(/g);
    if(feedHits.length && !has(code,/updatedAt|answeredInRound|stale|heartbeat/i)){
      add("medium","oracle-manipulation","Feed de preço sem checagem de atualização (staleness)","O contrato lê o preço de um oráculo/feed sem verificar updatedAt ou answeredInRound. Se o feed parar de atualizar, o contrato continua operando com um preço velho — e atacantes exploram exatamente essa janela.","Verifique updatedAt (idade máxima aceitável, ex.: heartbeat do feed) e answeredInRound em toda leitura de preço, e reverta se o dado estiver velho.", feedHits);
    }
  }

  /* Unlimited mint: mint function present with no supply cap anywhere */
  var mintHits = findLines(code,/function\s+mint\b|function\s+_mint\b/g);
  if(mintHits.length && !has(code,/maxSupply|MAX_SUPPLY|max_supply|supplyCap|cap\s*\(|hardcap/i) && !/totalSupply\s*\+\s*\w+\s*<=\s*\w*[Cc]ap|require\s*\([^)]*totalSupply[^)]*(<=|<)/.test(code)){
    add("high","unlimited-mint","Mint sem limite de supply (emissão infinita)","Existe função de emissão (mint) e nenhum teto de fornecimento total (maxSupply / cap) no contrato. Quem conseguir chamar o mint — ou comprometer a chave do dono — pode emitir tokens sem limite e zerar o valor de todos os demais.","Defina um MAX_SUPPLY fixo no código e exija require(totalSupply + amount <= MAX_SUPPLY) no mint. Combine com onlyOwner e, para valores relevantes, multisig.", mintHits);
  }

  var order={critical:0,high:1,medium:2,low:3,info:4};
  findings.sort(function(a,b){ return order[a.severity]-order[b.severity] || a.hits[0].line-b.hits[0].line; });
  return findings;
}

function computeScore(findings){
  var weights={critical:25, high:15, medium:8, low:3, info:1};
  var s=100; findings.forEach(function(f){ s-=weights[f.severity]; });
  return Math.max(0,s);
}

function updateEditorMeta(){
  var code=$("code").value;
  var n=code ? code.split("\n").length : 0;
  $("lineCount").textContent=n; $("charCount").textContent=code.length;
  $("funcCount").textContent=(code.match(/function\s+\w+/g)||[]).length;
  var html=""; for(var i=1;i<=Math.max(n,1);i++) html+="<div>"+i+"</div>";
  $("linenos").innerHTML=html;
}
$("code").addEventListener("input", updateEditorMeta);
$("code").addEventListener("scroll", function(){ $("linenos").scrollTop=$("code").scrollTop; });

function showToast(msg){ var t=$("toast"); t.textContent=msg; t.classList.add("show"); setTimeout(function(){t.classList.remove("show");},2600); }

function renderChecks(findings){
  var failed={}; findings.forEach(function(f){ failed[f.ruleId]=true; });
  var passed = CHECKS_DEF.length - Object.keys(failed).length;
  $("checksGrid").innerHTML = CHECKS_DEF.map(function(c){
    var state = !lastReport ? "idle" : (failed[c.id] ? "fail" : "pass");
    var icon = state==="pass" ? "✓" : state==="fail" ? "!" : "—";
    var label = state==="pass" ? "Aprovado" : state==="fail" ? "Achado encontrado" : "Aguardando análise";
    return '<div class="check"><div class="check-icon '+state+'">'+icon+'</div><div><b>'+c.name+'</b><span>'+c.desc+' · '+label+'</span></div></div>';
  }).join("");
  $("kvChecks").textContent = (lastReport ? passed : 0) + " / " + CHECKS_DEF.length;
}

function renderFindings(){
  var box=$("findings");
  if(!lastReport){ return; }
  var list = lastReport.findings.filter(function(f){ return currentFilter==="all" || f.severity===currentFilter; });
  if(lastReport.findings.length===0){
    box.innerHTML='<div class="empty"><h3>Nenhuma vulnerabilidade encontrada</h3><p>O contrato passou nas 16 verificações. Isso não substitui uma auditoria manual completa antes de movimentar valores reais, mas é um ótimo sinal.</p></div>';
    return;
  }
  if(list.length===0){ box.innerHTML='<div class="empty"><h3>Nada neste nível</h3><p>Não há achados com a severidade selecionada. Troque o filtro para ver os demais.</p></div>'; return; }
  var sevName={critical:"Crítico",high:"Alto",medium:"Médio",low:"Baixo",info:"Info"};
  box.innerHTML=list.map(function(f){
    var hit=f.hits[0];
    var extra = f.hits.length>1 ? ' <span style="color:var(--muted)">+ '+(f.hits.length-1)+' ocorrência(s)</span>' : '';
    return '<article class="finding"><div class="finding-top"><div><h3>'+escapeHtml(f.title)+'</h3><div class="loc">'+escapeHtml($("filename").value)+' · linha '+hit.line+extra+'</div></div><span class="sev-tag '+f.severity+'">'+sevName[f.severity]+'</span></div><p>'+escapeHtml(f.desc)+'</p><code class="snip">'+escapeHtml(hit.text)+'</code><div class="fix"><strong>Como corrigir — </strong>'+escapeHtml(f.fix)+'</div></article>';
  }).join("");
}

function renderScore(){
  var counts={critical:0,high:0,medium:0,low:0,info:0};
  lastReport.findings.forEach(function(f){ counts[f.severity]++; });
  var total=lastReport.findings.length;
  Object.keys(counts).forEach(function(k){
    $("count-"+k).textContent=counts[k];
    $("bar-"+k).style.width = total? Math.round(counts[k]/total*100)+"%" : "0%";
  });
  $("kvFindings").textContent=total;
  var score=lastReport.score;
  $("scoreValue").textContent=score;
  var ring=$("ringFg"); var circ=301.6;
  ring.style.strokeDashoffset = circ - (circ*score/100);
  var color = score>=85 ? "var(--ok)" : score>=60 ? "var(--high)" : "var(--critical)";
  ring.style.stroke=color;
  var badge=$("riskBadge");
  if(score>=85){ $("scoreTitle").textContent="Contrato em bom estado"; $("scoreDesc").textContent="Poucos pontos de atenção. Revise os achados restantes e siga para testes em testnet."; badge.className="badge ok"; badge.textContent="Risco baixo"; }
  else if(score>=60){ $("scoreTitle").textContent="Precisa de correções"; $("scoreDesc").textContent="Há achados relevantes que devem ser corrigidos antes de qualquer deploy com valor real."; badge.className="badge warn"; badge.textContent="Risco moderado"; }
  else { $("scoreTitle").textContent="Não faça deploy assim"; $("scoreDesc").textContent="Foram encontradas falhas graves. Corrija os itens críticos e altos e rode a análise de novo."; badge.className="badge bad"; badge.textContent="Risco alto / crítico"; }
  $("findingsSub").textContent = "Análise de "+$("filename").value+" concluída · "+total+" achado(s) · Score "+score+"/100";
}

var RECOMMENDATIONS=[
  "Corrija primeiro todos os achados críticos e altos e rode a auditoria novamente antes de qualquer deploy.",
  "Use bibliotecas auditadas (OpenZeppelin) para tokens, controle de acesso e proteção contra reentrância.",
  "Fixe a versão do compilador (pragma exato) e publique o código verificado no explorador da rede.",
  "Cubra as funções críticas com testes unitários e de fuzz, incluindo cenários de ataque (reentrância, flash loan, manipulação de preço).",
  "Proteja funções administrativas com multisig e timelock; nunca deixe uma única chave controlar fundos.",
  "Valide preços com oráculo descentralizado (Chainlink) ou TWAP, checando a idade do dado (updatedAt).",
  "Defina teto de supply (MAX_SUPPLY) para qualquer token com função mint.",
  "Antes de mover valor real, contrate uma auditoria manual/formal independente — esta análise automática por padrões não a substitui."
];
function severityCounts(findings){
  var c={critical:0,high:0,medium:0,low:0,info:0};
  findings.forEach(function(f){ c[f.severity]++; });
  return c;
}
function buildReportText(){
  if(!lastReport) return "";
  var sevName={critical:"CRÍTICO",high:"ALTO",medium:"MÉDIO",low:"BAIXO",info:"INFO"};
  var counts=severityCounts(lastReport.findings);
  var out=[];
  out.push("CHAIN AUDIT AI — RELATÓRIO DE AUDITORIA");
  out.push("Contrato: "+$("filename").value);
  out.push("Data: "+new Date().toLocaleString("pt-BR"));
  out.push("Score de segurança: "+lastReport.score+"/100");
  out.push("Total de achados: "+lastReport.findings.length+" (Crítico: "+counts.critical+" · Alto: "+counts.high+" · Médio: "+counts.medium+" · Baixo: "+counts.low+" · Info: "+counts.info+")");
  out.push("Verificações executadas: "+CHECKS_DEF.length);
  out.push("----------------------------------------");
  if(!lastReport.findings.length) out.push("Nenhuma vulnerabilidade encontrada nas "+CHECKS_DEF.length+" verificações.");
  lastReport.findings.forEach(function(f,i){
    out.push("");
    out.push((i+1)+". ["+sevName[f.severity]+"] "+f.title);
    out.push("   Linha: "+f.hits[0].line+" — "+f.hits[0].text);
    if(f.hits.length>1) out.push("   Ocorrências adicionais: "+(f.hits.length-1));
    out.push("   Detalhe: "+f.desc);
    out.push("   Correção: "+f.fix);
  });
  out.push("");
  out.push("----------------------------------------");
  out.push("RECOMENDAÇÕES E BOAS PRÁTICAS");
  RECOMMENDATIONS.forEach(function(r,i){ out.push((i+1)+". "+r); });
  out.push("");
  out.push("Aviso: análise automática por padrões executada no navegador. Não substitui auditoria manual/formal antes de mover valor real.");
  return out.join("\n");
}

/* ===== Pagamento em SOL + créditos (persistidos neste navegador) ===== */
var PAY_WALLET="3712ufeQC3AbwpphoTdAtxiQ4Jw2gSMHBCeDPTHXfW3G";
var PAY_USD=100;
var CREDITS_PER_PACK=5;
var SOLANA_RPC="https://api.mainnet-beta.solana.com";
var STORE_KEY="chainAuditAI.v1";
var creditsState={credits:0, usedSigs:[]};
var solPriceUSD=null;
var solPriceSource="";
/* ===== Monitoramento automático da carteira ===== */
var MONITOR_INTERVAL_MS=20000;
var monitorTimer=null;
var monitorBaseline=null;
var monitorChecking=false;
var monitorPaused=false;
var monitorLastCheckAt=null;

function loadStore(){
  try{
    var raw=localStorage.getItem(STORE_KEY);
    if(raw){
      var data=JSON.parse(raw);
      if(data && typeof data.credits==="number") creditsState.credits=Math.max(0, Math.floor(data.credits));
      if(data && Array.isArray(data.usedSigs)) creditsState.usedSigs=data.usedSigs;
      if(data && Array.isArray(data.audits)) window.__sessionAudits=data.audits;
    }
  }catch(e){/* armazenamento indisponível: segue só em memória */}
}
function saveStore(){
  try{
    localStorage.setItem(STORE_KEY, JSON.stringify({credits:creditsState.credits, usedSigs:creditsState.usedSigs, audits:window.__sessionAudits||[]}));
  }catch(e){/* sem persistência neste navegador */}
}
function saveCredits(){ saveStore(); }
function saveHistory(){ saveStore(); }

function updateCreditsUI(){
  $("creditsNum").textContent=creditsState.credits;
  var dots=document.querySelectorAll("#creditsDots i");
  dots.forEach(function(d,i){ d.classList.toggle("on", i < Math.min(creditsState.credits, CREDITS_PER_PACK)); });
  var btn=$("analyzeBtn");
  if(creditsState.credits<=0){
    btn.disabled=true;
    btn.textContent="🔒 Sem créditos — pague em SOL para auditar";
  } else {
    btn.disabled=false;
    btn.textContent="▶ Analisar contrato (1 crédito · restam "+creditsState.credits+")";
  }
  var panel=$("payPanel");
  panel.style.opacity = creditsState.credits>0 ? ".92" : "1";
}
function showPayStatus(kind,msg){
  var el=$("payStatus");
  el.className="pay-status show "+kind;
  el.textContent=msg;
}
function fmtUSD(n){ return "US$ "+n.toFixed(2).replace(".",","); }
function updatePriceUI(){
  if(solPriceUSD){
    $("solAmount").textContent=(PAY_USD/solPriceUSD).toFixed(4).replace(".",",")+" SOL";
    $("solPriceLabel").textContent=fmtUSD(solPriceUSD)+" por SOL ("+solPriceSource+")";
  } else {
    $("solAmount").textContent="— SOL";
    $("solPriceLabel").textContent="preço ao vivo indisponível no momento";
  }
}
function fetchSolPrice(){
  $("solPriceLabel").textContent="buscando preço atual…";
  return fetch("https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd")
    .then(function(r){ if(!r.ok) throw new Error("http "+r.status); return r.json(); })
    .then(function(j){
      var p=j && j.solana && j.solana.usd;
      if(typeof p!=="number" || !(p>0)) throw new Error("sem preço");
      solPriceUSD=p; solPriceSource="preço ao vivo, CoinGecko, "+new Date().toLocaleString("pt-BR");
      updatePriceUI();
    })
    .catch(function(){
      solPriceUSD=null; solPriceSource="";
      updatePriceUI();
      $("solPriceNote").textContent="Não foi possível buscar o preço ao vivo agora. Confira o valor equivalente a US$ 100 em SOL na sua carteira/exchange antes de enviar e toque em “Atualizar preço do SOL” para tentar de novo — a verificação abaixo só libera créditos com um preço válido carregado.";
    });
}
function solanaRpc(method, params){
  return fetch(SOLANA_RPC, {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({jsonrpc:"2.0", id:1, method:method, params:params})})
    .then(function(r){ if(!r.ok) throw new Error("RPC HTTP "+r.status); return r.json(); });
}
function verifyPayment(){
  var sig=$("txInput").value.trim();
  var btn=$("verifyPayBtn");
  if(!/^[1-9A-HJ-NP-Za-km-z]{32,90}$/.test(sig)){ showPayStatus("err","Assinatura inválida. Cole a assinatura completa da transação Solana (tx signature) gerada após o pagamento."); return; }
  if(creditsState.usedSigs.indexOf(sig)>=0){ showPayStatus("err","Esta assinatura já foi usada para liberar créditos. Cada pagamento libera o pacote uma única vez."); return; }
  if(!solPriceUSD){ showPayStatus("err","O preço atual do SOL não foi carregado, então não é possível confirmar o valor de US$ 100. Toque em “Atualizar preço do SOL” e tente novamente."); fetchSolPrice(); return; }
  btn.disabled=true; btn.textContent="Verificando na rede Solana…";
  showPayStatus("info","Consultando a transação no RPC público da Solana… isso pode levar alguns segundos.");
  solanaRpc("getTransaction",[sig,{encoding:"jsonParsed", commitment:"confirmed", maxSupportedTransactionVersion:0}])
    .then(function(res){
      if(res.error) throw new Error(res.error.message||"erro no RPC");
      var tx=res.result;
      if(!tx) throw new Error("Transação não encontrada ou ainda não confirmada na rede Solana. Aguarde a confirmação e tente de novo.");
      if(tx.meta && tx.meta.err) throw new Error("A transação foi encontrada, mas falhou na rede (meta.err). Nenhum crédito liberado.");
      var keys=(tx.transaction && tx.transaction.message && tx.transaction.message.accountKeys)||[];
      var idx=-1;
      for(var i=0;i<keys.length;i++){ var pk=typeof keys[i]==="string" ? keys[i] : keys[i].pubkey; if(pk===PAY_WALLET){ idx=i; break; } }
      if(idx<0) throw new Error("A carteira de recebimento ("+PAY_WALLET+") não aparece nesta transação. Confira se o envio foi feito para a carteira correta, na rede Solana.");
      var pre=(tx.meta.preBalances||[])[idx], post=(tx.meta.postBalances||[])[idx];
      if(typeof pre!=="number" || typeof post!=="number") throw new Error("Não foi possível ler os saldos da transação.");
      var receivedSOL=(post-pre)/1e9;
      if(receivedSOL<=0) throw new Error("Esta transação não transferiu SOL para a carteira de recebimento.");
      var receivedUSD=receivedSOL*solPriceUSD;
      if(receivedUSD < PAY_USD){
        throw new Error("Valor insuficiente: a transação enviou "+receivedSOL.toFixed(6)+" SOL ≈ "+fmtUSD(receivedUSD)+" (preço usado: "+fmtUSD(solPriceUSD)+"/SOL). O pacote exige pelo menos "+fmtUSD(PAY_USD)+".");
      }
      creditsState.credits+=CREDITS_PER_PACK;
      creditsState.usedSigs.push(sig);
      saveCredits();
      updateCreditsUI();
      btn.disabled=false; btn.textContent="Verificar pagamento";
      showPayStatus("ok","Pagamento confirmado na rede Solana: "+receivedSOL.toFixed(6)+" SOL ≈ "+fmtUSD(receivedUSD)+" recebidos na carteira oficial. "+CREDITS_PER_PACK+" créditos liberados — saldo atual: "+creditsState.credits+" auditoria(s).");
      showToast("Pagamento confirmado — "+CREDITS_PER_PACK+" créditos liberados.");
    })
    .catch(function(err){
      btn.disabled=false; btn.textContent="Verificar pagamento";
      showPayStatus("err","Não foi possível liberar os créditos: "+(err && err.message ? err.message : "erro de rede ao consultar o RPC da Solana."));
    });
}
$("verifyPayBtn").addEventListener("click", verifyPayment);
$("refreshPriceBtn").addEventListener("click", fetchSolPrice);
$("copyWalletBtn").addEventListener("click", function(){
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(PAY_WALLET).then(function(){ showToast("Carteira copiada."); }, function(){ showToast("Não foi possível copiar automaticamente."); });
  } else showToast("Cópia automática não suportada neste navegador.");
});

/* ===== Detecção automática de pagamento (polling no RPC da Solana) ===== */
function monitorSetUI(state, title, errorMsg){
  var box=$("monitorBox"); if(!box) return;
  box.classList.toggle("is-error", state==="error");
  box.classList.toggle("is-success", state==="success");
  if(title) $("monitorTitle").textContent=title;
  var err=$("monitorError");
  if(errorMsg){ err.hidden=false; err.textContent=errorMsg; }
  else { err.hidden=true; err.textContent=""; }
}
function monitorStamp(){
  monitorLastCheckAt=new Date();
  var el=$("monitorLastCheck");
  if(el) el.textContent=monitorLastCheckAt.toLocaleTimeString("pt-BR")+" de "+monitorLastCheckAt.toLocaleDateString("pt-BR");
}
function checkTxReceived(sig){
  return solanaRpc("getTransaction",[sig,{encoding:"jsonParsed", commitment:"confirmed", maxSupportedTransactionVersion:0}])
    .then(function(res){
      if(res.error) throw new Error(res.error.message||"erro no RPC");
      var tx=res.result;
      if(!tx) return null;
      if(tx.meta && tx.meta.err) return {failed:true, receivedSOL:0};
      var keys=(tx.transaction && tx.transaction.message && tx.transaction.message.accountKeys)||[];
      var idx=-1;
      for(var i=0;i<keys.length;i++){ var pk=typeof keys[i]==="string" ? keys[i] : keys[i].pubkey; if(pk===PAY_WALLET){ idx=i; break; } }
      if(idx<0) return {notOurs:true, receivedSOL:0};
      var pre=(tx.meta.preBalances||[])[idx], post=(tx.meta.postBalances||[])[idx];
      if(typeof pre!=="number" || typeof post!=="number") return null;
      return {receivedSOL:(post-pre)/1e9};
    });
}
function grantAutoCredits(sig, receivedSOL, receivedUSD){
  if(creditsState.usedSigs.indexOf(sig)>=0) return false;
  creditsState.credits+=CREDITS_PER_PACK;
  creditsState.usedSigs.push(sig);
  saveCredits();
  updateCreditsUI();
  monitorSetUI("success","Pagamento detectado, 5 auditorias liberadas","");
  showPayStatus("ok","Pagamento detectado, 5 auditorias liberadas. Detecção automática: "+receivedSOL.toFixed(6)+" SOL ≈ "+fmtUSD(receivedUSD)+" recebidos na carteira oficial (assinatura "+sig.slice(0,12)+"…). Saldo atual: "+creditsState.credits+" auditoria(s).");
  showToast("Pagamento detectado — 5 auditorias liberadas.");
  return true;
}
function pollWalletOnce(){
  if(monitorPaused || monitorChecking) return Promise.resolve(false);
  monitorChecking=true;
  var priceReady = solPriceUSD ? Promise.resolve() : fetchSolPrice();
  return Promise.resolve(priceReady)
    .then(function(){ return solanaRpc("getSignaturesForAddress",[PAY_WALLET,{limit:25}]); })
    .then(function(res){
      if(res && res.error) throw new Error(res.error.message||"erro no RPC da Solana");
      var list=(res && res.result)||[];
      var sigs=list.map(function(x){ return x.signature; }).filter(Boolean);
      monitorStamp();
      if(monitorBaseline===null){
        monitorBaseline={};
        sigs.forEach(function(s){ monitorBaseline[s]=true; });
        monitorSetUI("monitoring","Monitorando sua carteira, aguardando pagamento...","");
        monitorChecking=false;
        return false;
      }
      var fresh=sigs.filter(function(s){ return !monitorBaseline[s]; });
      var candidates=fresh.filter(function(s){ return creditsState.usedSigs.indexOf(s)<0; });
      if(candidates.length && !solPriceUSD){
        /* Do NOT advance the baseline here: if the SOL price failed to load,
           marking the new signatures as seen would swallow the payment
           forever. Leave them unmarked so the next cycle retries. */
        monitorSetUI("error","Monitorando sua carteira, aguardando pagamento...","A verificação automática encontrou transação(ões) nova(s), mas o preço atual do SOL não está carregado, então não foi possível confirmar o valor de US$ 100. A detecção tenta de novo no próximo ciclo — ou toque em “Atualizar preço do SOL”, ou use a verificação manual com a assinatura.");
        monitorChecking=false;
        return false;
      }
      /* Price is available (or nothing new to confirm): safe to advance the baseline. */
      fresh.forEach(function(s){ monitorBaseline[s]=true; });
      if(!candidates.length){
        if(!$("monitorBox").classList.contains("is-success")) monitorSetUI("monitoring","Monitorando sua carteira, aguardando pagamento...","");
        monitorChecking=false;
        return false;
      }
      var chain=Promise.resolve(false);
      candidates.slice().reverse().forEach(function(sig){
        chain=chain.then(function(already){
          if(already) return true;
          return checkTxReceived(sig).then(function(info){
            if(!info || info.failed || info.notOurs || !(info.receivedSOL>0)) return false;
            var usd=info.receivedSOL*solPriceUSD;
            if(usd < PAY_USD) return false;
            return grantAutoCredits(sig, info.receivedSOL, usd);
          }).catch(function(){ return false; });
        });
      });
      return chain.then(function(granted){
        if(!granted) monitorSetUI("monitoring","Monitorando sua carteira, aguardando pagamento...","");
        monitorChecking=false;
        return granted;
      });
    })
    .catch(function(err){
      monitorStamp();
      monitorSetUI("error","Monitoramento ativo, mas a última verificação falhou","O RPC público da Solana não respondeu na última verificação ("+(err && err.message ? err.message : "erro de rede")+"). O monitoramento continua tentando automaticamente a cada 20 segundos. Se você já pagou, use a verificação manual com a assinatura da transação abaixo.");
      monitorChecking=false;
      return false;
    });
}
function startMonitoring(){
  if(monitorTimer) return;
  pollWalletOnce();
  monitorTimer=setInterval(pollWalletOnce, MONITOR_INTERVAL_MS);
}
function setMonitorPaused(paused){
  monitorPaused=paused;
  $("monitorToggleBtn").textContent=paused ? "Retomar monitoramento" : "Pausar monitoramento";
  var hint=$("monitorNextHint");
  if(paused){
    monitorSetUI("error","Monitoramento pausado","");
    if(hint) hint.textContent=" · pausado por você — toque em Retomar para voltar a verificar.";
  } else {
    monitorSetUI("monitoring","Monitorando sua carteira, aguardando pagamento...","");
    if(hint) hint.textContent=" · próxima verificação automática em instantes.";
    pollWalletOnce();
  }
}
$("monitorNowBtn").addEventListener("click", function(){
  if(monitorPaused) setMonitorPaused(false); else pollWalletOnce();
  showToast("Verificando a carteira na rede Solana agora…");
});
$("monitorToggleBtn").addEventListener("click", function(){ setMonitorPaused(!monitorPaused); });

/* ===== Relatório PDF promocional ===== */
function downloadPDF(){
  if(!lastReport){ showToast("Rode a análise primeiro para gerar o relatório."); return; }
  if(!window.jspdf || !window.jspdf.jsPDF){ showToast("A biblioteca de PDF não carregou. Use Copiar ou Baixar relatório em texto."); return; }
  var doc=new window.jspdf.jsPDF({unit:"pt", format:"a4"});
  var W=doc.internal.pageSize.getWidth(), H=doc.internal.pageSize.getHeight();
  var M=48, maxW=W-M*2, y=0;
  var sevName={critical:"CRÍTICO",high:"ALTO",medium:"MÉDIO",low:"BAIXO",info:"INFO"};
  var counts=severityCounts(lastReport.findings);
  function newPage(){ doc.addPage(); y=M; }
  function ensure(h){ if(y+h>H-M){ newPage(); } }
  function para(text,size,style,color,gap){
    doc.setFont("helvetica", style||"normal"); doc.setFontSize(size); doc.setTextColor(color[0],color[1],color[2]);
    var lines=doc.splitTextToSize(text, maxW);
    lines.forEach(function(ln){ ensure(size+4); doc.text(ln, M, y); y+=size+4; });
    y+=(gap||4);
  }
  /* Capa / cabeçalho */
  doc.setFillColor(11,11,13); doc.rect(0,0,W,120,"F");
  doc.setFillColor(229,57,53); doc.rect(0,120,W,4,"F");
  doc.setFont("helvetica","bold"); doc.setFontSize(24); doc.setTextColor(255,255,255);
  doc.text("CHAIN AUDIT AI", M, 52);
  doc.setFont("helvetica","normal"); doc.setFontSize(12); doc.setTextColor(200,200,205);
  doc.text("Relatório de auditoria de contrato inteligente", M, 76);
  doc.setFontSize(10.5);
  doc.text("Análise automática de segurança · Solidity / EVM · "+CHECKS_DEF.length+" verificações", M, 96);
  y=152;
  para("Contrato: "+$("filename").value, 13, "bold", [20,20,22], 2);
  para("Data da auditoria: "+new Date().toLocaleString("pt-BR"), 11, "normal", [90,90,98], 8);
  /* Score */
  var scoreColor = lastReport.score>=85 ? [34,160,80] : lastReport.score>=60 ? [217,140,10] : [213,40,40];
  ensure(64);
  doc.setFillColor(242,242,244); doc.roundedRect(M, y-16, maxW, 62, 8, 8, "F");
  doc.setFont("helvetica","bold"); doc.setFontSize(26); doc.setTextColor(scoreColor[0],scoreColor[1],scoreColor[2]);
  doc.text(String(lastReport.score), M+18, y+22);
  doc.setFontSize(11); doc.setTextColor(90,90,98); doc.text("/ 100 — score de segurança", M+72, y+22);
  doc.setFontSize(11.5); doc.setTextColor(30,30,34);
  doc.text("Achados: "+lastReport.findings.length+"   ·   Crítico: "+counts.critical+"   Alto: "+counts.high+"   Médio: "+counts.medium+"   Baixo: "+counts.low+"   Info: "+counts.info, M+18, y+40);
  y+=66;
  para("Resumo por severidade", 14, "bold", [20,20,22], 2);
  para("Crítico: "+counts.critical+" · Alto: "+counts.high+" · Médio: "+counts.medium+" · Baixo: "+counts.low+" · Info: "+counts.info+". Achados ordenados da maior para a menor severidade, cada um com a linha exata do código e a correção recomendada.", 11, "normal", [70,70,78], 10);
  para("Achados detalhados", 14, "bold", [20,20,22], 4);
  if(!lastReport.findings.length){
    para("Nenhuma vulnerabilidade foi encontrada nas "+CHECKS_DEF.length+" verificações executadas.", 11, "normal", [70,70,78], 6);
  }
  lastReport.findings.forEach(function(f,i){
    ensure(90);
    para((i+1)+". ["+sevName[f.severity]+"] "+f.title, 12, "bold", [20,20,22], 1);
    para("Linha "+f.hits[0].line+": "+f.hits[0].text+(f.hits.length>1 ? "  (+ "+(f.hits.length-1)+" ocorrência(s) adicional(is))" : ""), 9.5, "normal", [110,60,60], 1);
    para(f.desc, 10.5, "normal", [70,70,78], 1);
    para("Como corrigir: "+f.fix, 10.5, "normal", [40,40,46], 8);
  });
  para("Recomendações e boas práticas", 14, "bold", [20,20,22], 4);
  RECOMMENDATIONS.forEach(function(r,i){ para((i+1)+". "+r, 10.5, "normal", [70,70,78], 2); });
  y+=8;
  para("Aviso importante: esta é uma análise automática por padrões, executada no navegador, e não substitui uma auditoria manual/formal independente antes de mover valor real. Verifique sempre o código-fonte, os testes e as chaves administrativas do contrato.", 9.5, "normal", [120,120,128], 2);
  var pages=doc.getNumberOfPages();
  for(var p=1;p<=pages;p++){
    doc.setPage(p);
    doc.setFont("helvetica","normal"); doc.setFontSize(8.5); doc.setTextColor(150,150,158);
    doc.text("Chain Audit AI — Relatório gerado em "+new Date().toLocaleDateString("pt-BR")+" · Página "+p+" de "+pages, M, H-22);
  }
  doc.save("chain-audit-ai-"+$("filename").value.replace(/\.sol$/i,"")+"-relatorio.pdf");
  showToast("PDF gerado: score "+lastReport.score+"/100, "+lastReport.findings.length+" achado(s).");
}
$("pdfBtn").addEventListener("click", downloadPDF);

/* ===== Init: créditos + histórico salvos neste navegador ===== */
loadStore();
updateCreditsUI();
fetchSolPrice();
startMonitoring();
if(typeof updateDashboard==="function") updateDashboard();

var steps=["Lendo o contrato e a versão do compilador…","Verificando reentrância e chamadas externas…","Checando controle de acesso e funções sensíveis…","Analisando timestamp, aleatoriedade e loops…","Gerando pontuação e relatório…"];
function analyze(){
  var code=$("code").value.trim();
  if(!code){ showToast("Cole um contrato Solidity ou carregue um exemplo primeiro."); return; }
  if(creditsState.credits <= 0){
    showPayStatus("info","Sem créditos disponíveis. Envie US$ 100 em SOL para a carteira indicada e verifique a assinatura da transação para liberar 5 auditorias.");
    document.getElementById("payPanel").scrollIntoView({behavior:"smooth", block:"center"});
    showToast("Sem créditos — faça o pagamento em SOL para liberar 5 auditorias.");
    return;
  }
  var prog=$("progress"); prog.classList.add("on");
  var bar=$("progressBar"), txt=$("progressText"), btn=$("analyzeBtn");
  btn.disabled=true; btn.textContent="Analisando…";
  var i=0; txt.textContent=steps[0]; bar.style.width="8%";
  var timer=setInterval(function(){
    i++; if(i<steps.length){ txt.textContent=steps[i]; bar.style.width=(8+i*22)+"%"; }
  },220);
  setTimeout(function(){
    clearInterval(timer); bar.style.width="100%";
    var findings=runRules($("code").value);
    lastReport={findings:findings, score:computeScore(findings)};
    creditsState.credits=Math.max(0, creditsState.credits-1);
    saveCredits();
    updateCreditsUI();
    var now=new Date();
    window.__sessionAudits.push({filename:$("filename").value||"Contrato.sol", score:lastReport.score, findings:findings, ts:now.getTime(), when:now.toLocaleString("pt-BR"), whenShort:now.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})});
    saveHistory();
    if(typeof updateDashboard==="function") updateDashboard();
    renderScore(); renderFindings(); renderChecks(findings);
    setTimeout(function(){ prog.classList.remove("on"); bar.style.width="0"; },350);
    updateCreditsUI();
    document.getElementById("findingsHead").scrollIntoView({behavior:"smooth", block:"start"});
    showToast("Auditoria concluída — score "+lastReport.score+"/100 com "+findings.length+" achado(s). Créditos restantes: "+creditsState.credits+".");
  }, 1250);
}
$("analyzeBtn").addEventListener("click", analyze);

$("filters").addEventListener("click", function(e){
  if(e.target.tagName!=="BUTTON") return;
  currentFilter=e.target.getAttribute("data-filter");
  var chips=document.querySelectorAll("#filters .chip");
  chips.forEach(function(c){ c.classList.toggle("active", c===e.target); });
  if(lastReport) renderFindings();
});

$("sampleSelect").addEventListener("change", function(){
  var key=this.value; if(!key) return;
  $("code").value=SAMPLES[key].code; $("filename").value=SAMPLES[key].name;
  updateEditorMeta(); lastReport=null;
  showToast("Exemplo carregado: "+SAMPLES[key].name+" — clique em Analisar contrato.");
  this.value="";
});
$("fileInput").addEventListener("change", function(){
  var f=this.files[0]; if(!f) return;
  var r=new FileReader();
  r.onload=function(){ $("code").value=r.result; $("filename").value=f.name; updateEditorMeta(); showToast("Arquivo carregado: "+f.name); };
  r.readAsText(f);
});
$("clearBtn").addEventListener("click", function(){
  $("code").value=""; lastReport=null; updateEditorMeta();
  $("scoreValue").textContent="—"; $("ringFg").style.strokeDashoffset="301.6"; $("ringFg").style.stroke="var(--info)";
  $("scoreTitle").textContent="Nenhuma análise ainda"; $("scoreDesc").textContent="Rode a análise para gerar a pontuação e a lista completa de achados do contrato.";
  var b=$("riskBadge"); b.className="badge idle"; b.textContent="Aguardando análise";
  ["critical","high","medium","low","info"].forEach(function(k){ $("count-"+k).textContent="0"; $("bar-"+k).style.width="0%"; });
  $("kvFindings").textContent="0";
  $("findings").innerHTML='<div class="empty" id="emptyState"><h3>Pronto para auditar</h3><p>Use o exemplo “Vault vulnerável” para ver a auditoria funcionando na prática, ou cole o seu próprio contrato e clique em <strong>Analisar contrato</strong>.</p></div>';
  renderChecks([]);
});
$("downloadBtn").addEventListener("click", function(){
  if(!lastReport){ showToast("Rode a análise primeiro para gerar o relatório."); return; }
  var blob=new Blob([buildReportText()],{type:"text/plain;charset=utf-8"});
  var a=document.createElement("a"); a.href=URL.createObjectURL(blob);
  a.download="auditoria-"+$("filename").value.replace(/\.sol$/i,"")+".txt"; a.click();
  setTimeout(function(){ URL.revokeObjectURL(a.href); },2000);
});
$("copyBtn").addEventListener("click", function(){
  if(!lastReport){ showToast("Rode a análise primeiro para gerar o relatório."); return; }
  var text=buildReportText();
  if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(text).then(function(){ showToast("Relatório copiado."); }, function(){ showToast("Não foi possível copiar automaticamente."); }); }
  else showToast("Cópia automática não suportada neste navegador.");
});

$("code").value=SAMPLES.vulnerable.code;
$("filename").value=SAMPLES.vulnerable.name;
updateEditorMeta();
renderChecks([]);
