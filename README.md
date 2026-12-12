This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Configurar Supabase

1. Em uma instalação nova, execute [`supabase/schema.sql`](./supabase/schema.sql) no SQL Editor do Supabase. Se o projeto já estiver configurado, execute a migração [`supabase/migrations/20261211_add_product_images.sql`](./supabase/migrations/20261211_add_product_images.sql) para configurar o bucket público de imagens com upload restrito a administradores.
2. Copie `.env.example` para `.env.local` e preencha a URL do projeto e a chave anon/publicável. Reinicie o Next.js depois de alterar as variáveis.
3. Na Vercel, configure `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (ou `NEXT_PUBLIC_SUPABASE_ANON_KEY`) em **Settings → Environment Variables** para os ambientes usados e faça um novo deploy. Alterar apenas `.env.local` não configura o site publicado.
4. Em **Authentication → URL Configuration**, configure a URL do site e permita `http://localhost:3001/**` para desenvolvimento, além dos endereços de produção. O formulário usa a origem atual para redirecionar links de confirmação.
5. Cadastre a conta que será administradora pela tela normal de cadastro e confirme o e-mail, se essa opção estiver ativa no Supabase.
6. No SQL Editor, promova somente esse usuário, substituindo o e-mail:

   ```sql
   update public.profiles
   set role = 'admin'
   where email = 'admin@seudominio.com';
   ```

O painel fica em `/admin` e usa o e-mail e a senha da conta Supabase com função administrativa. A chave `service_role` não é necessária e não deve ser colocada em variáveis `NEXT_PUBLIC_*`.

O catálogo, os ingredientes e o conteúdo da loja são públicos para leitura e editáveis somente por administradores. Pedidos podem ser criados sem login, mas só administradores podem consultá-los. Contas usam Supabase Auth; senhas não são gravadas na tabela de perfil.

O cadastro valida telefone brasileiro e e-mail. Para cadastrar fotos de produto, execute o schema ou migração acima: o bucket `product-images` permite leitura pública das imagens, mas exige uma sessão administrativa para enviar arquivos.

Na primeira entrada administrativa, o catálogo e os pedidos encontrados no `localStorage` deste navegador são importados se ainda não houver configuração na nuvem. Se já existir configuração no Supabase, ela prevalece. O carrinho continua salvo localmente.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
