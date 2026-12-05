# Chain Audit AI

Protect your smart contracts with advanced AI technology. We identify vulnerabilities before they become problems.

## 👀 Prévia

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
└── README.md
```

## 📚 Modos de auditoria

- **Automated (AI Scan):** detecta padrões e vulnerabilidades conhecidas rapidamente — Slither, Mythril e regras de IA.
- **Assisted (AI + Review):** problemas que dependem de contexto de negócio e fluxo.
- **Full Audit (Deep Audit):** fluxos complexos, interações cross-contract e PoCs.

Os exemplos completos de cada modo estão neste README, em Solidity, com a versão vulnerável e a corrigida.
