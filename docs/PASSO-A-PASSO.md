# O que o Marcos precisa fazer

Só dá para fazer com a sua conta, o Claude não faz por você. Pode ser pelo navegador do celular.

## No Firebase (console.firebase.google.com)

1. Criar um projeto novo (por exemplo `mesa-camellia`). Pode desligar o Analytics.
2. Authentication > Método de login > **Google** > Ativar.
3. Authentication > Método de login > Adicionar novo provedor > **E-mail/senha** > Ativar (só a primeira chave; "Link de e-mail" fica desligado). É o login de usuário e senha, pra quem tem controle dos pais na conta Google.
4. Authentication > Configurações > Domínios autorizados > adicionar `marcos-mili.github.io`.
5. Firestore Database > Criar banco > região `southamerica-east1` > modo de produção.
6. Firestore > Regras > colar o arquivo `firestore.rules`, trocar o e-mail de exemplo pelo e-mail Google do mestre e Publicar. Esse e-mail fica só no console, nunca no GitHub. O mestre precisa entrar com o Google (conta com usuário e senha nunca vira mestre).
7. Configurações do projeto > Seus apps > ícone `</>` > registrar o app > copiar o `firebaseConfig` e mandar para o Claude Code colar em `firebase-config.js`.

## No GitHub

8. O Claude Code não tem permissão de criar repositório na sua conta, então esse é com você: em github.com/new, nome `mesa-camellia`, **Public** (o Pages grátis só publica repositório público; o site não tem nada secreto, fichas, mapa e mensagens ficam no Firebase), sem README, sem .gitignore, sem licença. Depois dê acesso ao app do Claude: github.com/settings/installations > Claude > Configure > Repository access > adicionar `mesa-camellia` > Save. Aí é só avisar o Claude Code que ele sobe o código.
9. No repositório: Settings > Pages > Deploy from a branch > `main` > `/ (root)`.
10. O site fica em `https://marcos-mili.github.io/mesa-camellia/`.

## Teste final

- Entrar com a sua conta, criar a ficha, e ver ela aparecer na tela do mestre em outro aparelho.
- No Mapa: tocar em "+ Peça", pôr a sua ficha, arrastar a fotinha. O mestre vê andar.
- No celular (ícone de telefone no topo): mandar uma mensagem no grupo. O mestre corta a linha e liga a interferência em "Controle da linha".
- Testar "Entrar com usuário e senha" com um usuário qualquer: criar conta, sair e entrar de novo.
- Abrir no Chrome ou Safari. Dentro do Discord e do Instagram o login do Google não funciona (usuário e senha funciona).

## Bom saber

- Quem entra só com nome de usuário ganha um e-mail interno que não existe (`usuario@marcos-mili.github.io`). Não tem como recuperar a senha. Quem cria a conta com um e-mail de verdade pode usar "Esqueci a senha".
- O plano grátis do Firestore aguenta bem uma mesa. Áudio do celular tem no máximo 20 segundos e fica pequeno. Se o histórico crescer, o mestre usa "Apagar todas as mensagens" no Controle da linha.
