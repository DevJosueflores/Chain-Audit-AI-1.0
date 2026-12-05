# Chain Audit AI para Windows

Programa de verdade, com instalador .exe.

## Baixar o instalador pronto

1. Abra a aba **Actions** do repositório.
2. Abra a execução **Build Windows installer**.
3. Baixe o artefato **ChainAuditAI-Windows-Setup** (vem como .zip).
4. Abra o .zip, rode o `.exe` e siga o instalador normal do Windows: escolha a pasta, avance, e pronto. O instalador cria atalhos no Menu Iniciar e na Área de Trabalho.

## Compilar no Windows

```powershell
cd desktop\windows-app
npm install
npm run dist
```

O instalador sai em `desktop\windows-app\dist\`.
