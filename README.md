# Meu Pé de Meia

Cria uma aplicação chamada Poupa+, em português de Portugal (pt-PT), mobile-first, responsiva e instalável como PWA em Android e iPhone. Visual moderno, simples e acolhedor: verde como cor principal, fundo claro, cartões limpos, valores monetários bem visíveis e acessibilidade.

IMPORTANTE: quero usar o meu projeto Supabase EXISTENTE, não cries uma base de dados nova nem substituas o esquema. Projeto Supabase ref/project ID: etpasqlptmorjouulgsc (região eu-west-1). Se for necessário autorizar ou ligar o Supabase, pede a ligação segura pelo fluxo próprio do Lovable; nunca peças nem exponhas service_role/secret keys. Usa apenas publishable/anon key no cliente. As tabelas já existentes são public.poupa_goals e public.poupa_deposits, com RLS ativado:
- poupa_goals: id, user_id, name, target_amount, frequency ('weekly'|'monthly'|'yearly'), challenge_type ('none'|'ascending_52'|'descending_52'), start_date, target_date, notes, created_at, updated_at.
- poupa_deposits: id, goal_id, user_id, amount, deposited_at, note, created_at.
Os registos são públicos: qualquer pessoa deve poder criar conta com email e palavra-passe e iniciar sessão. Os dados de cada utilizador têm de permanecer privados via Supabase Auth + RLS. Não desatives RLS nem contornes as políticas existentes.

Funcionalidades:
1. Ecrãs de criar conta, iniciar sessão, terminar sessão e recuperação de palavra-passe; registo público com email/password.
2. Dashboard com total poupado, objetivos ativos, progresso e atividade recente.
3. Criar/editar/apagar objetivos com nome, montante-alvo, frequência semanal/mensal/anual, data de início, data-alvo opcional e notas.
4. Registar depósitos de qualquer valor, em qualquer data, vários depósitos por período, incluindo antecipados e valores diferentes da meta semanal/mensal. Não obrigar a seguir um calendário rígido.
5. Detalhe do objetivo com total depositado, montante em falta, percentagem de progresso, histórico de depósitos e adicionar/editar/apagar depósito.
6. Desafio 52 semanas: modo crescente (semana 1 €1, semana 2 €2, ... semana 52 €52) e modo decrescente/inverso. Mostrar meta sugerida por semana e total final de €1.378. Permitir depósitos flexíveis e múltiplos; o progresso deve basear-se no total realmente depositado, sem impedir depósitos fora da sugestão semanal. Distinguir valor sugerido e valor efetivamente poupado.
7. Formatação monetária EUR/pt-PT, datas pt-PT e validação dos valores positivos.
8. PWA com manifest, ícones adequados, service worker e instruções para adicionar ao ecrã principal. Não afirmar que está publicado até ser publicado.

Implementa o frontend completo e integra com o Supabase existente. Verifica tipos, estados de carregamento, erros, estados vazios e segurança. Se a ligação Supabase ainda não estiver autorizada, constrói primeiro a UI e pede-me que conclua a ligação segura no editor. Não inventes credenciais.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ab70d19b-8ca4-4aaa-8dbf-1fa6410fc550).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
