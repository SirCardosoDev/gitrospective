<h1 align="center">gitrospective 🎁</h1>

<p align="center">
  <b>Seu ano em código, desembrulhado.</b><br>
  Um comando transforma seu histórico do git numa story animada e compartilhável:<br>
  seu mês mais intenso, sua hora de ouro, sua personalidade dev, sua maior sequência…<br>
  e aquele commit das 4 da manhã que você preferia esquecer.
</p>

<p align="center">
  <img src="docs/img/preview.png" alt="Slides da story do gitrospective" width="100%">
</p>

<p align="center">
  <a href="https://SirCardosoDev.github.io/gitrospective/pt/"><b>▶ Veja a demo ao vivo</b></a>
  &nbsp;·&nbsp;
  <a href="https://SirCardosoDev.github.io/gitrospective/github/?lang=pt"><b>🔎 Busque um usuário do GitHub</b></a>
  &nbsp;·&nbsp;
  <a href="README.md">🇺🇸 Read in English</a>
</p>

---

## Começo rápido

```bash
npx github:SirCardosoDev/gitrospective            # dentro de qualquer repositório git
npx github:SirCardosoDev/gitrospective ~/code     # todos os repositórios de uma pasta, numa story só
npx github:SirCardosoDev/gitrospective --demo     # sem repo? veja com dados fictícios
```

O `npx` baixa direto do GitHub; depois ele lê seu histórico, mostra um resumo no terminal e abre sua story no navegador.

Precisa de **Node.js 18.3+** e **git**. Zero dependências, nada para instalar, sem login.

> **O PowerShell diz "a execução de scripts foi desabilitada"?** Digite `npx.cmd` no lugar de `npx`.

Vai usar bastante? Instale o comando `gitrospective` uma vez:

```bash
npm install -g github:SirCardosoDev/gitrospective
gitrospective ~/code
```

## O que tem na sua story

| | Slide | O que mostra |
|---|---|---|
| 🔢 | **Commits** | Quantos, em quantos repositórios e dias ativos |
| ✍️ | **Linhas** | Linhas escritas e apagadas, e quantas páginas isso daria impresso |
| 📅 | **Mês mais intenso** | Gráfico animado por mês + o primeiro commit do ano |
| 🕙 | **Hora de ouro** | Um mapa 7×24 de quando você realmente programa |
| 🦉 | **Personalidade dev** | Coruja Noturna, Ave Madrugadora, Lenda do Fim de Semana, Profissional do Expediente ou Espírito Livre |
| 🌙 | **Noite mais longa** | O commit mais "por favor funciona" depois da meia-noite |
| 🔥 | **Sequência** | Maior sequência de dias seguidos, dia mais intenso e maior pausa |
| 🧠 | **Linguagens** | Suas linguagens principais por linhas alteradas |
| 📁 | **Onde você passou seu tempo** | Repositórios principais e o arquivo mais editado |
| 💥 | **O Commitzão** | O maior commit do seu ano |
| 💬 | **Mensagens de commit** | Palavras favoritas, quantas vezes você escreveu "fix", "wip", emoji… |
| 🖼️ | **Card para compartilhar** | Uma imagem 1080×1350 pronta para LinkedIn, X, Instagram ou Bluesky |

Navegue como uma story: toque ou use <kbd>←</kbd> <kbd>→</kbd>, segure (ou <kbd>Espaço</kbd>) para pausar.

## O card para compartilhar

<img src="docs/img/summary.png" alt="Card de resumo" width="320" align="right">

O último slide desenha um **PNG 1080×1350** direto no navegador (`<canvas>` puro, sem bibliotecas).
Clique em **Baixar imagem** para postar, ou **Copiar resumo** para um texto pronto para colar.

O card mostra só números agregados, nunca código, nomes de arquivo ou mensagens de commit:
dá para compartilhar mesmo se o seu trabalho estiver em repositórios privados.

<br clear="right">

## Opções

| Opção | Descrição |
|---|---|
| `path...` | Um ou mais repositórios, ou pastas com repositórios (busca recursiva). Padrão: pasta atual |
| `-y, --year <ano>` | Ano a desembrulhar. Padrão: ano atual (o anterior durante janeiro) |
| `-a, --author <lista>` | Emails ou nomes separados por vírgula que contam como "você". Padrão: seu `git config user.email` / `user.name` (global e de cada repo) |
| `-t, --team` | Conta todos os autores: uma story do repositório ou do time inteiro |
| `-n, --name <nome>` | Nome exibido na story |
| `-o, --out <arquivo>` | Onde salvar o HTML. Padrão: pasta temporária |
| `-l, --lang <en\|pt>` | Idioma da story. Padrão: detectado pelo sistema |
| `--depth <n>` | Profundidade da busca por repositórios. Padrão: 4 |
| `--json` | Imprime as estatísticas em JSON |
| `--no-open` | Não abre o navegador |
| `--demo` | Gera uma story com dados fictícios |

## Privacidade

- **Nada sai da sua máquina.** O comando roda `git log` localmente. Sem chamadas de rede, sem telemetria, sem tokens, sem API do GitHub.
- **A story é um único arquivo HTML autocontido**: sem CDN, sem fontes externas, sem rastreadores. Funciona offline.
- O HTML contém números agregados e algumas mensagens de commit e nomes de arquivo (primeiro commit, maior commit, commit da madrugada, arquivo mais editado). Tenha isso em mente antes de enviar o HTML; o card PNG só tem números.
- **A [versão do site](https://SirCardosoDev.github.io/gitrospective/github/?lang=pt) é diferente**: seu navegador consulta a API pública do GitHub com o usuário digitado. Não há login nem servidor nosso, e ela só enxerga commits públicos.

## No site, pelo usuário do GitHub

[Digite um usuário](https://SirCardosoDev.github.io/gitrospective/github/?lang=pt) e veja a story sem instalar nada. Ela mostra menos que o comando:

- Só commits públicos na branch padrão de cada repositório: nada privado, nem commits feitos dentro de forks.
- Sem linhas de código, arquivos mais editados ou maior commit. As linguagens vêm dos cinco repositórios com mais commits.
- No máximo os 1.000 commits mais recentes do ano (menos em projetos com milhares de cópias, como o kernel do Linux), e o GitHub limita cada visitante a algumas stories por hora.

Dá para mandar o link direto de uma story: `…/gitrospective/github/?u=octocat&y=2026`.

## Contribuindo

```bash
git clone https://github.com/SirCardosoDev/gitrospective
cd gitrospective
npm test
npm run demo
```

Quer traduzir para outro idioma? Todas as frases ficam num único objeto em [`src/template.html`](src/template.html).

Se o gitrospective te fez sorrir, **⭐ dê uma estrela no repo** e compartilhe seu card com `#gitrospective`.

## Licença

[MIT](LICENSE)
