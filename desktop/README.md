# Baixar e instalar no computador

## Windows — programa com instalador .exe

1. Abra a aba **Actions** do repositório, execução **Build Windows installer**.
2. Baixe o artefato **ChainAuditAI-Windows-Setup** (.zip).
3. Abra o .zip, rode o `.exe` e siga o instalador normal do Windows.
4. Atalhos no Menu Iniciar e na Área de Trabalho.

Para compilar: veja `windows-app/README.md`.

## Linux — instalar pelo terminal

```bash
bash desktop/install-linux.sh
```

Depois abra o **Chain Audit AI** pelo menu de aplicativos.

O instalador baixa o app mantendo as subpastas `css/` e `js/` (é assim que a página encontra os arquivos) e gera o lançador `chain-audit-ai.desktop` na sua pasta de aplicativos, já com o caminho absoluto da instalação. O arquivo `desktop/chain-audit-ai.desktop` neste repositório é uma cópia de referência desse lançador, para quem quiser instalar manualmente: ele abre o app no local padrão (`~/.local/share/chain-audit-ai/`).

## iPhone e Android — celular

É a mesma versão web da raiz do repositório (o app é responsivo, não há código mobile separado): no iPhone, abra https://DevJosueflores.github.io/Chain-Audit-AI-1.0/ no Safari e toque em Compartilhar → Adicionar à Tela de Início; no Android, abra no Chrome e toque no menu → Adicionar à tela inicial. Detalhes em `mobile/README.md`.
