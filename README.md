# RINOVAQ — busca Web com Akemi

Versão integrada: página inicial original preservada, área de resultados clara, abas Todas/Imagens/Notícias/Vídeos, Tavily para pesquisa e Google Gemini para a Akemi.

## Requisitos
- Windows 10/11
- Node.js 18 ou superior (inclui `fetch` nativo)
- Chaves válidas da Tavily e do Google AI Studio

## Instalação
1. Extraia a pasta `RINOVAQ_RESSUSCITADO`.
2. Faça uma cópia de `.env.example` e renomeie para `.env`.
3. Abra `.env` e preencha `TAVILY_API_KEY` e `GEMINI_API_KEY` com chaves novas. Não envie esse arquivo para ninguém e não o publique no GitHub.
4. Dê dois cliques em `Iniciar_RINOVAQ.bat`.
5. O navegador abrirá em `http://localhost:3000`. Mantenha a janela do servidor aberta enquanto usar o buscador.

## Segurança
O arquivo `.env` não deve ser incluído em ZIP compartilhado ou repositório. Se uma chave já apareceu em captura ou conversa, revogue-a e crie outra.

## Observações
- A pesquisa Web usa Tavily.
- A Akemi usa Gemini (`gemini-2.5-flash` por padrão); o modelo pode ser alterado em `.env` se necessário.
- A aba Imagens depende de imagens retornadas pela busca Tavily. Vídeos são pesquisados em domínios de vídeo.
- Este pacote foi verificado quanto à sintaxe do JavaScript; a chamada real às APIs depende de chaves válidas e quota disponível.
