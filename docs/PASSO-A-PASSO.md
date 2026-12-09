# O que o Marcos precisa fazer

Só dá para fazer com a sua conta, o Claude não faz por você. Pode ser pelo navegador do celular.

## No Firebase (console.firebase.google.com)

1. Criar um projeto novo (por exemplo `camellia-ficha`). Pode desligar o Analytics.
2. Authentication > Método de login > Google > Ativar.
3. Authentication > Configurações > Domínios autorizados > adicionar `marcos-mili.github.io`.
4. Firestore Database > Criar banco > região `southamerica-east1` > modo de produção.
5. Firestore > Regras > colar o arquivo `firestore.rules`, trocar o e-mail de exemplo pelo e-mail Google do mestre e Publicar. Esse e-mail fica só no console, nunca no GitHub.
6. Configurações do projeto > Seus apps > ícone `</>` > registrar o app > copiar o `firebaseConfig` e mandar para o Claude Code colar em `firebase-config.js`.

## No GitHub

7. Se o repositório estiver privado: Settings > General > Danger Zone > Change visibility > Public (no plano grátis o Pages só publica repositório público). O site não tem nada secreto: as fichas ficam no Firebase.
8. No repositório: Settings > Pages > Deploy from a branch > `main` > `/ (root)`.
9. O site fica em `https://marcos-mili.github.io/NOME-DO-REPOSITORIO/`.

## Teste final

- Entrar com a sua conta, criar a ficha, e ver ela aparecer na tela do mestre em outro aparelho.
- Abrir no Chrome ou Safari. Dentro do Discord e do Instagram o login do Google não funciona.
