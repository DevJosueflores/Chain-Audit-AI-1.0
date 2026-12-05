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
function updateDashboard(){
  var audits = window.__sessionAudits;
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
      return '<div class="alert"><div class="alert-icon '+(sevClass[x.f.severity]||"info")+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/></svg></div><div><b>'+x.f.title+'</b><span>'+x.a.filename+' · linha '+x.f.hits[0].line+'</span></div><time>'+x.a.whenShort+'</time></div>';
    }).join("");
  } else { alertsList.innerHTML = ""; }
  /* Recent contracts: real audits only */
  document.getElementById("contractsEmpty").hidden = audits.length > 0;
  var cList = document.getElementById("contractsList"); cList.hidden = !audits.length;
  if(audits.length){
    cList.innerHTML = audits.slice().reverse().map(function(a){
      var cls = a.score >= 85 ? "ok" : a.score >= 60 ? "warn" : "bad";
      return '<div class="audit-item"><div class="ai-main"><b>'+a.filename.replace(/</g,"&lt;")+'</b><span>'+a.when+' · '+a.findings.length+' achado(s)</span></div><span class="score-pill '+cls+'">'+a.score+'/100</span><button class="btn btn-sm" type="button" data-goto="audits">Ver</button></div>';
    }).join("");
    cList.querySelectorAll("[data-goto]").forEach(function(el){ el.addEventListener("click", function(){ showView(el.getAttribute("data-goto")); }); });
  } else { cList.innerHTML = ""; }
}

/* ===== Audit engine (14 rules) ===== */
var SAMPLES = {
vulnerable: {
  name: "Vault.sol",
  code: "// SPDX-License-Identifier: MIT\npragma solidity ^0.7.0;\n\ncontract Vault {\n    mapping(address => uint256) public balances;\n    address public owner;\n\n    constructor() {\n        owner = tx.origin;\n    }\n\n    function deposit() public payable {\n        balances[msg.sender] += msg.value;\n    }\n\n    function withdraw(uint256 amount) public {\n        require(balances[msg.sender] >= amount);\n        (bool ok, ) = msg.sender.call{value: amount}(\"\");\n        balances[msg.sender] -= amount;\n    }\n\n    function kill() public {\n        selfdestruct(payable(owner));\n    }\n\n    function getRandom() public view returns (uint256) {\n        return uint256(blockhash(block.number - 1)) % 100;\n    }\n\n    function isExpired(uint256 ts) public view returns (bool) {\n        return block.timestamp > ts;\n    }\n}"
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
  {id:"visibility", name:"Função sem visibilidade", desc:"Função sem public / private / internal explícito"}
];

var lastReport = null;
var currentFilter = "all";

function $(id){ return document.getElementById(id); }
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
  else if(sdHits.length) add("medium","selfdestruct","Uso de selfdestruct","Mesmo protegido, selfdestruct é irreversível e teve o comportamento alterado no Ethereum (EIP-6780). Avalie se ele é realmente necessário.","Prefira pausar o contrato e migrar os fundos em vez de destruí-lo.", sdHits);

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
    box.innerHTML='<div class="empty"><h3>Nenhuma vulnerabilidade encontrada</h3><p>O contrato passou nas 14 verificações. Isso não substitui uma auditoria manual completa antes de movimentar valores reais, mas é um ótimo sinal.</p></div>';
    return;
  }
  if(list.length===0){ box.innerHTML='<div class="empty"><h3>Nada neste nível</h3><p>Não há achados com a severidade selecionada. Troque o filtro para ver os demais.</p></div>'; return; }
  var sevName={critical:"Crítico",high:"Alto",medium:"Médio",low:"Baixo",info:"Info"};
  box.innerHTML=list.map(function(f){
    var hit=f.hits[0];
    var extra = f.hits.length>1 ? ' <span style="color:var(--muted)">+ '+(f.hits.length-1)+' ocorrência(s)</span>' : '';
    return '<article class="finding"><div class="finding-top"><div><h3>'+f.title+'</h3><div class="loc">'+$("filename").value+' · linha '+hit.line+extra+'</div></div><span class="sev-tag '+f.severity+'">'+sevName[f.severity]+'</span></div><p>'+f.desc+'</p><code class="snip">'+hit.text.replace(/</g,"&lt;")+'</code><div class="fix"><strong>Como corrigir — </strong>'+f.fix+'</div></article>';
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

function buildReportText(){
  if(!lastReport) return "";
  var sevName={critical:"CRÍTICO",high:"ALTO",medium:"MÉDIO",low:"BAIXO",info:"INFO"};
  var out=[];
  out.push("CHAIN AUDIT AI v1.0 — RELATÓRIO DE AUDITORIA");
  out.push("Contrato: "+$("filename").value);
  out.push("Data: "+new Date().toLocaleString("pt-BR"));
  out.push("Score de segurança: "+lastReport.score+"/100");
  out.push("Total de achados: "+lastReport.findings.length);
  out.push("----------------------------------------");
  if(!lastReport.findings.length) out.push("Nenhuma vulnerabilidade encontrada nas 14 verificações.");
  lastReport.findings.forEach(function(f,i){
    out.push("");
    out.push((i+1)+". ["+sevName[f.severity]+"] "+f.title);
    out.push("   Linha: "+f.hits[0].line+" — "+f.hits[0].text);
    out.push("   Detalhe: "+f.desc);
    out.push("   Correção: "+f.fix);
  });
  return out.join("\n");
}

var steps=["Lendo o contrato e a versão do compilador…","Verificando reentrância e chamadas externas…","Checando controle de acesso e funções sensíveis…","Analisando timestamp, aleatoriedade e loops…","Gerando pontuação e relatório…"];
function analyze(){
  var code=$("code").value.trim();
  if(!code){ showToast("Cole um contrato Solidity ou carregue um exemplo primeiro."); return; }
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
    var now=new Date();
    window.__sessionAudits.push({filename:$("filename").value||"Contrato.sol", score:lastReport.score, findings:findings, when:now.toLocaleString("pt-BR"), whenShort:now.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})});
    if(typeof updateDashboard==="function") updateDashboard();
    renderScore(); renderFindings(); renderChecks(findings);
    setTimeout(function(){ prog.classList.remove("on"); bar.style.width="0"; },350);
    btn.disabled=false; btn.textContent="▶ Analisar contrato";
    document.getElementById("findingsHead").scrollIntoView({behavior:"smooth", block:"start"});
    showToast("Auditoria concluída — score "+lastReport.score+"/100 com "+findings.length+" achado(s).");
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
