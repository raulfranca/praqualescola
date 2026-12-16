# Turmas atribuídas ao vivo — como instalar o script no Google

Este script lê a planilha **"Atribuição - Substituição DESC 2027"** a cada minuto (e a cada edição) e avisa o
Pra Qual Escola quais turmas já foram escolhidas. O app então mostra essas turmas riscadas.

**O que ele envia:** só escola, período, turma e "já atribuída: sim/não". **Nunca** nome nem matrícula de professor.

**Ele não consegue mexer na planilha.** O arquivo de manifesto (passo 4) dá ao script apenas a permissão de
*ver* planilhas. Na tela de autorização do Google aparece "Ver suas planilhas", não "editar". Se algum dia
alguém colocar um comando de escrita no código, o próprio Google recusa.

Leva uns 5 minutos.

## Instalar

1. Abra **https://script.google.com** com a conta Google que abre a planilha da Secretaria.
2. Clique em **Novo projeto**. Dê o nome *Pra Qual Escola — atribuídas* (clique em "Projeto sem título", no topo).
3. Apague o conteúdo do arquivo `Código.gs` e cole **todo** o conteúdo de `sincronizar-atribuidas.js` (desta
   pasta). Salve (ícone de disquete ou Ctrl+S).
4. Manifesto (é ele que limita o script a só leitura):
   - Clique na **engrenagem** (Configurações do projeto), à esquerda.
   - Marque **"Mostrar o arquivo de manifesto 'appsscript.json' no editor"**.
   - Volte ao editor (ícone `< >`), abra `appsscript.json`, apague tudo e cole o conteúdo de `appsscript.json`
     (desta pasta). Salve.
5. Senha:
   - Na **engrenagem**, desça até **Propriedades do script** → **Adicionar propriedade do script**.
   - Propriedade: `SENHA`. Valor: o que está em `SINCRONIA_DESC_SENHA` no arquivo `.env.local` do projeto.
   - Clique em **Salvar propriedades do script**.
6. Volte ao editor, abra `Código.gs`, escolha **`instalar`** na lista de funções (ao lado de "Depurar") e clique em
   **Executar**.
7. O Google pede autorização: escolha a conta, clique em **Avançado** → **Acessar Pra Qual Escola — atribuídas
   (não seguro)** (aparece assim porque o script é seu e não foi publicado) → confira que as permissões são
   **ver** planilhas, **conectar a serviço externo** e **executar quando você não está presente** → **Permitir**.
8. Confira o **Registro de execução** (embaixo): deve aparecer `Gatilho "a cada minuto" criado.` e
   `Sincronizado: {"linhas": 154, "casadas": 154, ...}`.
   - Se aparecer `Gatilho "a cada edição" não foi aceito`, tudo bem: o de 1 minuto basta.
   - `sem_par` lista linhas da planilha que o app não reconheceu (escola ou turma nova, nome digitado diferente).
     Essas turmas não aparecem riscadas; avise para ajustarmos a carga.
Pronto. Na tela **Acionadores** (ícone de relógio, à esquerda) aparecem os gatilhos criados.

## Parar

- **Sozinho:** quando a atribuição termina (data de fim cadastrada no `/admin`), o banco recusa a próxima
  sincronização e o script apaga os próprios gatilhos.
- **À mão:** escolha **`desinstalar`** na lista de funções e clique em **Executar**, ou apague os gatilhos na
  tela **Acionadores**.
- **Senha errada:** o banco recusa, e o script também apaga os gatilhos. Corrija a propriedade `SENHA` e rode
  `instalar` de novo.

Depois da atribuição, o projeto pode ser apagado em script.google.com (Meus projetos → ⋮ → Remover).
