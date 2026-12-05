# Chain Audit AI

Protect your smart contracts with advanced AI technology. We identify vulnerabilities before they become problems.

## 👀 Prévia

![Dashboard do Chain Audit AI](assets/preview-dashboard.jpg)

Dashboard escuro, vermelho e preto: sidebar, 4 cards, gráfico de auditoria, alertas recentes e contratos recentes. O dashboard abre vazio, sem contratos demo — os números da imagem são o design de referência, e os resultados reais aparecem só depois de auditar um contrato de verdade.


Abra `index.html` no navegador e clique em **Analisar contrato**. O contrato de exemplo já vem carregado no editor.

## 🚀 Como abrir

Abra `index.html` no navegador, ou publique o repositório no GitHub Pages:

1. No repositório, vá em **Settings → Pages**.
2. Em **Build and deployment → Source**, escolha **Deploy from a branch**.
3. Branch: `main`, pasta: `/ (root)`.
4. Salve. O site fica em `https://DevJosueflores.github.io/Chain-Audit-AI-1.0/`

Não precisa de servidor nem de instalação.

## 🧪 O que a auditoria verifica

14 regras reais de segurança EVM, com score de 0 a 100, achados por severidade, linha exata, trecho do código e como corrigir:

- Reentrância
- `tx.origin`, `delegatecall` e `selfdestruct`
- Controle de acesso em funções sensíveis
- Oráculo manipulável e aleatoriedade por `block.timestamp`
- Mint sem limite e proxy sem proteção
- E outras

Você pode colar seu próprio contrato Solidity, enviar um arquivo `.sol` ou usar um dos 3 exemplos prontos. O relatório pode ser copiado ou baixado.

## 📁 Estrutura

```
.
├── index.html          # Página que abre no navegador
├── css/
│   └── style.css       # Todos os estilos
├── js/
│   └── app.js          # Motor de auditoria e interface
├── mobile/             # Versão mobile (mesma página, adaptada para celular)
│   ├── index.html
│   ├── css/style.css
│   └── js/app.js
├── desktop/            # Versões para instalar no computador
│   ├── README.md
│   ├── install-linux.sh
│   └── windows-app/    # App Electron — instalador .exe para Windows
└── README.md
```


## 💳 Como funciona o pagamento e os créditos — explicado passo a passo

Leia com calma. É assim que o sistema funciona, sem surpresa.

### 1. O que o sistema audita
Contratos em Solidity. O motor verifica 16 regras, dá um score de 0 a 100, mostra cada achado com a linha exata, o trecho do código e como corrigir, e gera relatório em texto e em PDF.

### 2. Quanto custa e o que libera
**US$ 100 em SOL por pacote, que libera 5 auditorias.** Cada auditoria concluída gasta 1 crédito. Quando os 5 créditos acabam, o sistema bloqueia o botão Analisar e só libera de novo com um novo pagamento de US$ 100 em SOL.

### 3. Como pagar
Envie US$ 100 em SOL, na rede Solana, para a carteira:

**`3712ufeQC3AbwpphoTdAtxiQ4Jw2gSMHBCeDPTHXfW3G`**

O valor em SOL é calculado na tela pelo preço atual do SOL.

### 4. Como o sistema detecta o pagamento
Com a página aberta, o sistema monitora essa carteira sozinho a cada 20 segundos. Quando detecta uma nova transação de pelo menos US$ 100 em SOL, libera as 5 auditorias automaticamente e mostra "Pagamento detectado, 5 auditorias liberadas".

Se você já pagou antes de abrir a página, ou se o monitoramento falhar, cole a assinatura da transação no campo manual e clique em verificar.

### 5. Onde ficam os créditos — leia com atenção
Os créditos e o histórico ficam guardados **só naquele navegador, naquele computador ou celular**.

- Fechou a página e abriu de novo no mesmo navegador? Os créditos continuam lá.
- Trocou de navegador, de computador ou de celular? Os créditos **não vão junto**.
- Limpou os dados do navegador? Os créditos **se perdem**.

Não há conta de usuário nem servidor guardando seus créditos.

### 6. O que o sistema não faz
- Não é um servidor e não guarda contas de usuários.
- Não envia o código do seu contrato para nenhum servidor: a análise roda no seu navegador.
- A análise é por padrões e não substitui uma auditoria manual/formal antes de mover valor real.
- Pagamento real em SOL não tem reembolso automático pelo sistema.

### 7. Para testar ou contribuir
Use as 3 amostras de contrato no editor para ver a auditoria funcionando e observe o fluxo de pagamento na tela. Não envie SOL de verdade só para testar, porque pagamento real é de verdade.

## 💻 Baixar e instalar no computador

- **Windows:** programa com instalador .exe — veja `desktop/README.md` e `desktop/windows-app/README.md`. Baixe o artefato **ChainAuditAI-Windows-Setup** na aba Actions, execução **Build Windows installer**.
- **Linux:** instale pelo terminal com `bash desktop/install-linux.sh` — veja `desktop/README.md`.
- **Celular:** versão mobile em `mobile/` — iPhone no Safari, Android no Chrome, adicione à tela inicial.

## 📚 Modos de auditoria

- **Automated (AI Scan):** detecta padrões e vulnerabilidades conhecidas rapidamente — Slither, Mythril e regras de IA.
- **Assisted (AI + Review):** problemas que dependem de contexto de negócio e fluxo.
- **Full Audit (Deep Audit):** fluxos complexos, interações cross-contract e PoCs.

Os exemplos completos de cada modo estão neste README, em Solidity, com a versão vulnerável e a corrigida.

---

## Exemplos completos (conteúdo original do projeto)

## ⚡ Automated Audit (AI Scan)
Objetivo: detectar padrões e vulnerabilidades conhecidas rapidamente.

Exemplo 1 — Reentrância (padrão clássico)
```solidity
// Vulnerável
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

contract VaultVulnerable {
    mapping(address => uint256) public balance;

    function deposit() public payable {
        balance[msg.sender] += msg.value;
    }

    // Problema: chamada externa antes da atualização de estado -> reentrância
    function withdraw(uint256 amount) public {
        require(balance[msg.sender] >= amount, "insuff");
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "failed");
        balance[msg.sender] -= amount;
    }
}
```

Correção simples (Checks-Effects-Interactions):
```solidity
// Corrigido
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

contract VaultFixed {
    mapping(address => uint256) public balance;

    function deposit() public payable {
        balance[msg.sender] += msg.value;
    }

    function withdraw(uint256 amount) public {
        require(balance[msg.sender] >= amount, "insuff");
        // 1) Checks já feitos
        // 2) Effects: atualiza estado primeiro
        balance[msg.sender] -= amount;
        // 3) Interactions: chamada externa depois
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "failed");
    }
}
```
Como o Automated detecta: padrões como "call antes de atualizar mapping/estado" são reconhecidos por scanners estáticos (p.ex. Slither) e por regras de IA treinada em anti-patterns de reentrância.

Exemplo 2 — Uso inseguro de `transfer`/`call` sem verificação de return (simplificado)
```solidity
// Vulnerável: ignora retorno do low-level call (ex: success falso pode ser ignorado)
(bool sent, ) = recipient.call{value: amount}("");
// Automated flags: uso de low-level call e ausência de tratamento de falha.
```
Correção: sempre verificar retorno e tratar erros; prefer pattern Checks-Effects-Interactions.

---

## 🧠 Assisted Audit (AI + Review)
Objetivo: identificar problemas que dependem de contexto de negócio e fluxo — exige análise humana/IA contextual.

Exemplo 1 — Falta de controle de acesso em função econômica
```solidity
// Vulnerável
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

contract FeeManagerVul {
    uint256 public fee; // basis points
    // Qualquer um pode alterar a taxa -> risco econômico
    function setFee(uint256 newFee) public {
        fee = newFee;
    }
}
```
Recomendação/Correção:
```solidity
// Corrigido (pattern ownable simples)
pragma solidity ^0.8.17;

contract Ownable {
    address public owner;
    constructor() { owner = msg.sender; }
    modifier onlyOwner() {
        require(msg.sender == owner, "only owner");
        _;
    }
}

contract FeeManagerFixed is Ownable {
    uint256 public fee;
    function setFee(uint256 newFee) public onlyOwner {
        fee = newFee;
    }
}
```
Como o Assisted analisa: AI aponta que `setFee` é uma função sensível; auditor humano verifica onde `fee` influencia economia do protocolo (taxas, swaps, rewards) e classifica como risco alto se sem controle.

Exemplo 2 — Oracle manipulado por setter público (impacto econômico / flash loans)
```solidity
// Vulnerável
pragma solidity ^0.8.17;
contract PriceOracleVul {
    uint256 public price;
    // qualquer um pode definir o preço -> fácil manipulação por flash loan
    function setPrice(uint256 p) public { price = p; }
}
```
Correção (usar fonte confiável / múltiplos oráculos / median, e controlar quem pode atualizar):
```solidity
// Corrigido (exemplo simplificado)
pragma solidity ^0.8.17;
import "@chainlink/contracts/src/v0.8/interfaces/AggregatorV3Interface.sol";

contract PriceOracleFixed {
    AggregatorV3Interface public feed;
    constructor(address _feed) { feed = AggregatorV3Interface(_feed); }
    function getPrice() public view returns (uint256) {
        (, int256 p, , ,) = feed.latestRoundData();
        require(p > 0, "invalid");
        return uint256(p);
    }
}
```
Como o Assisted analisa: além de sinalizar que há um setter público, o auditor investiga impacto downstream — liquidações, colaterais, cálculos de empréstimos — e recomenda mitigação (decentralized oracle, TWAP, guardrails).

---

## 🛡️ Full Audit (Deep Audit)
Objetivo: investigar fluxos complexos, interações cross-contract, vetores compostos e encontrar PoCs.

Exemplo 1 — Mint ilimitado + modelo econômico (exploração sistêmica)
```solidity
// Vulnerável
pragma solidity ^0.8.17;
contract TokenVul {
    uint256 public totalSupply;
    mapping(address => uint256) public balanceOf;
    function mint(uint256 amt) public {
        // Qualquer um pode inflacionar supply -> destrói valor do token
        totalSupply += amt;
        balanceOf[msg.sender] += amt;
    }
}
```
Riscos apontados numa Full Audit:
- Modelo econômico quebrado (incentivos e inflação)
- Potencial para rug/pump se mint controlado por um botão sem guardrails
- Impacto em preços de mercado e contratos dependentes

Correção recomendada (arquitetura + controles operacionais):
```solidity
pragma solidity ^0.8.17;
contract TokenFixed {
    uint256 public totalSupply;
    uint256 public constant MAX_SUPPLY = 1_000_000 ether;
    address public owner;
    mapping(address => uint256) public balanceOf;
    constructor() { owner = msg.sender; }
    modifier onlyOwner() { require(msg.sender == owner, "only owner"); _; }

    // Controle estrito + eventos + cap
    function mint(uint256 amt) public onlyOwner {
        require(totalSupply + amt <= MAX_SUPPLY, "max supply");
        totalSupply += amt;
        balanceOf[msg.sender] += amt;
    }
}
```
Medidas adicionais em Full Audit: revisão de alocações iniciais, vesting, timelocks, auditoria legal de tokenomics, simulação de emissão em várias rodadas.

Exemplo 2 — Upgradeable / proxy sem inicializador protegido -> takeover
```solidity
// Vulnerável: padrão UUPS / proxy com função initialize pública (exemplo simplificado)
pragma solidity ^0.8.17;
contract MyLogicVul {
    address public owner;
    // initialize sem proteção -> qualquer um pode chamar e tornar-se owner
    function initialize() public {
        owner = msg.sender;
    }
}
```
Risco: um atacante pode inicializar o implementation e tomar controle do contrato proxy.

Correção recomendada:
- Proteger initialize com `initializer` modifier (OpenZeppelin) que evita chamadas subsequentes
- Verificar se o proxy já foi inicializado antes de publicar
- Opcional: usar multisig/timelock para upgrades
```solidity
// Corrigido (padrão initializer)
pragma solidity ^0.8.17;
import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";

contract MyLogicFixed is Initializable {
    address public owner;
    function initialize() public initializer {
        owner = msg.sender;
    }
}
```
Como a Full Audit trata isso: revisão manual + tentativas induzidas de takeover em ambiente de teste; checagens sistemáticas de padrões de inicialização/upgrade; geração de PoC se takeover for possível; recomendações operacionais (timelock, multisig, verificação de proxies).

Exemplo 3 — Ataque composto: oracle manipulável + empréstimo (case de PoC)
- Cenário: protocolo de empréstimo usa `PriceOracleVul` (setter público). Um atacante manipula preço via setter ou via um pool centralizado, realiza flash loan para influenciar colateral, causa liquidação em massa e lucra com arbitragem.
- Full Audit entrega:
  - PoC (script de teste) que demonstra sequência de transações
  - Estimativa de perda (TVL impactado)
  - Plano de mitigação: oracles descentralizados, limites de slippage, circuit breakers, pausability, timelock para atualizações críticas.

---

## Ferramentas e técnicas por modo (resumo)
- Automated: Slither, Mythril, pattern-matching de IA, checks de estilo/linters, testes unitários básicos.
- Assisted: resultados automáticos + revisão humana, análise de fluxos, impact mapping, revisão de testes e invariantes.
- Full: fuzzing (Echidna), simbólico e formal quando possível, fuzz+CI, simulações de ataques em testnet/fork (ganache/hardhat fork), PoC scripts, revisão de governance e controles operacionais.

---

## Como usar estes exemplos
- Cada snippet pode ser convertido em contrato `contracts/*.sol` e acompanhado de testes em `test/*.js` (Hardhat).
- Automated: execute Slither + testes unitários para obter a primeira triagem.
- Assisted: leia os resultados automáticos, e faça uma revisão contextual das funções sensíveis.
- Full: crie um ambiente de simulação (fork da mainnet), escreva PoC scripts que replicam o vetor de ataque e gere relatório técnico com passos reprodutíveis.

---
