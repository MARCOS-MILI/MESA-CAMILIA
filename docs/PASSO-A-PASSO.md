# O que o Marcos precisa fazer

Só dá para fazer com a sua conta, o Claude não faz por você. Pode ser pelo navegador do celular.

## No Firebase (console.firebase.google.com)

1. Criar um projeto novo (por exemplo `mesa-camellia`). Pode desligar o Analytics.
2. Authentication > Método de login > **Google** > Ativar.
3. Authentication > Método de login > Adicionar novo provedor > **E-mail/senha** > Ativar (só a primeira chave; "Link de e-mail" fica desligado). É o login de usuário e senha, pra quem tem controle dos pais na conta Google.
4. Authentication > Configurações > Domínios autorizados > adicionar `marcos-mili.github.io`.
5. Firestore Database > Criar banco > região `southamerica-east1` > modo de produção.
6. Firestore > Regras > colar o arquivo `firestore.rules`, trocar o e-mail de exemplo pelos e-mails Google de quem vai ser mestre e Publicar. Pode ser mais de um: `['voce@gmail.com', 'outra.pessoa@gmail.com']`, em minúsculas, entre aspas e separados por vírgula. Esses e-mails ficam só no console, nunca no GitHub. Quem é mestre precisa entrar com o Google (conta com usuário e senha nunca vira mestre). Pra tirar ou pôr alguém depois, é só mudar a lista ali e Publicar de novo; o site não precisa mudar. Quem não pode usar o Google (Chrome bloqueado, controle dos pais) vira mestre pelo site: a pessoa cria a conta com usuário e senha e entra uma vez; aí um mestre abre a aba Mesa > Quem é mestre > Tornar mestre.
7. Configurações do projeto > Seus apps > ícone `</>` > registrar o app > copiar o `firebaseConfig` e mandar para o Claude Code colar em `firebase-config.js`.

## No GitHub

8. O repositório é o `MARCOS-MILI/MESA-CAMILIA` (criado por você em 09/12/2026, o código já está lá). No plano grátis o Pages só publica repositório público: Settings > General > Danger Zone > Change visibility > Public. O site não tem nada secreto: fichas, mapa e mensagens ficam no Firebase.
9. No repositório: Settings > Pages > Deploy from a branch > `main` > `/ (root)`.
10. O site fica em `https://marcos-mili.github.io/MESA-CAMILIA/` (com maiúsculas, igual ao nome do repositório).

## Teste final

- Entrar com a sua conta, criar a ficha, e ver ela aparecer na tela do mestre em outro aparelho.
- No Mapa: tocar em "+ Peça", pôr a sua ficha, arrastar a fotinha. O mestre vê andar.
- No celular (ícone de telefone no topo): mandar uma mensagem no grupo. O mestre corta a linha e liga a interferência em "Controle da linha".
- Testar "Entrar com usuário e senha" com um usuário qualquer: criar conta, sair e entrar de novo.
- Abrir no Chrome ou Safari. Dentro do Discord e do Instagram o login do Google não funciona (usuário e senha funciona).

## Bom saber

- Quem entra só com nome de usuário ganha um e-mail interno que não existe (`usuario@marcos-mili.github.io`). Não tem como recuperar a senha. Quem cria a conta com um e-mail de verdade pode usar "Esqueci a senha".
- O plano grátis do Firestore aguenta bem uma mesa. Áudio do celular tem no máximo 20 segundos e fica pequeno. Se o histórico crescer, o mestre usa "Apagar todas as mensagens" no Controle da linha.
