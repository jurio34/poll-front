# AskIt

Front-end da [Poll API](https://github.com/jurio34/poll-api): crie uma enquete, compartilhe o link e acompanhe os votos.

Feito com React, TypeScript e Vite, com CSS puro.

Link: https://askit-hprg.onrender.com

## Rodar

```bash
npm install
npm run dev
```

Abre em `http://localhost:5173`. A URL da API fica em `VITE_API_URL`, no `.env`. Para usar a API local, crie um `.env.local`:

```
VITE_API_URL=http://localhost:8080
```

A API precisa liberar no CORS a origem em que o site roda.

## Telas

- `/`: cria a enquete, com 2 a 5 opções e prazo.
- `/enquete/:id`: votação e resultado, atualizado a cada 5 segundos enquanto a enquete está aberta.

## Decisões

- **Datas em UTC:** a API recebe datas sem fuso. O site envia e lê em UTC e mostra no horário de quem acessa.
- **Histórico no navegador:** a API não lista enquetes, então as últimas vistas e o voto dado ficam no `localStorage`.
