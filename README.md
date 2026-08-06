# Diagnóstico Digital LV — versão Apps Script

Esta versão não usa conta de serviço, chave JSON nem políticas do Google Cloud.

## Arquitetura

```text
Visitante conclui o quiz
        ↓
/api/diagnostico na Vercel
        ↓
Google Apps Script Web App
        ↓
Google Sheets
```

Quando a pessoa toca em **Falar com um especialista**:

```text
/api/lead na Vercel
        ↓
Apps Script procura o protocolo
        ↓
Atualiza whatsapp_clicado para Sim
```

A URL e o segredo do Apps Script ficam somente nas variáveis privadas da Vercel.

---

# 1. Preparar a planilha

A planilha já informada possui o ID:

```text
15yazwDz2DYHkt3gUX2Pwcld3clFEIUBXt2M0lrEIgOM
```

Você não precisa criar cabeçalhos. O Apps Script cria a aba `Diagnosticos` e a primeira linha automaticamente.

---

# 2. Criar o Apps Script

1. Abra a planilha do Diagnóstico LV.
2. Clique em **Extensões → Apps Script**.
3. No arquivo `Código.gs` ou `Code.gs`, apague o conteúdo existente.
4. Abra o arquivo deste projeto:

```text
apps-script/Code.gs
```

5. Copie todo o código e cole no editor do Apps Script.
6. No começo do código, encontre:

```javascript
const SCRIPT_SECRET = 'TROQUE-POR-UM-SEGREDO-FORTE-E-IGUAL-AO-DA-VERCEL';
```

7. Substitua pelo seu segredo. Use uma senha aleatória grande, por exemplo com 40 ou mais caracteres.
8. Clique em **Salvar**.

Não envie esse segredo para o GitHub e não coloque no HTML.

---

# 3. Implantar como aplicativo da Web

No Apps Script:

1. Clique em **Implantar → Nova implantação**.
2. Clique na engrenagem ao lado de “Selecionar tipo”.
3. Escolha **Aplicativo da Web**.
4. Descrição: `Diagnóstico LV`.
5. Em **Executar como**, escolha **Eu**.
6. Em **Quem tem acesso**, escolha **Qualquer pessoa**.
7. Clique em **Implantar**.
8. Autorize o script a acessar a planilha.
9. Copie a URL do aplicativo da Web, que termina em:

```text
/exec
```

Use a URL `/exec`, não a URL `/dev`.

O endpoint é publicamente acessível porque a Vercel precisa enviar requisições sem login Google. O código recusa qualquer gravação cujo `secret` não seja igual ao `SCRIPT_SECRET`.

---

# 4. Configurar a Vercel

No projeto da Vercel, entre em:

```text
Settings → Environment Variables
```

Adicione:

## APPS_SCRIPT_WEB_APP_URL

Valor: a URL copiada no Apps Script, terminando em `/exec`.

```text
APPS_SCRIPT_WEB_APP_URL=https://script.google.com/macros/s/SEU_ID/exec
```

## APPS_SCRIPT_SECRET

Valor: exatamente o mesmo segredo colocado em `Code.gs`.

```text
APPS_SCRIPT_SECRET=SEU_SEGREDO_FORTE
```

Marque pelo menos os ambientes:

- Production
- Preview

Depois faça um novo deploy:

```text
Deployments → ⋯ → Redeploy
```

---

# 5. Meta Conversions API

O Pixel do navegador já está configurado com o ID:

```text
1760324465123085
```

Para os eventos do servidor, configure opcionalmente na Vercel:

```text
META_PIXEL_ID=1760324465123085
META_ACCESS_TOKEN=GERE_UM_TOKEN_NOVO
META_GRAPH_VERSION=v26.0
```

Um token que foi compartilhado em conversa deve ser revogado e substituído por um novo. Nunca coloque o token no HTML ou no Apps Script público.

Para testar eventos, você pode adicionar temporariamente:

```text
META_TEST_EVENT_CODE=SEU_CODIGO_DE_TESTE
```

---

# 6. Teste completo

1. Faça o redeploy na Vercel.
2. Abra o diagnóstico pelo celular.
3. Conclua todas as perguntas.
4. Espere o resultado ser gerado.
5. Abra a planilha e verifique a aba `Diagnosticos`.
6. Confirme que uma nova linha foi criada.
7. Toque em **Falar com um especialista**.
8. Volte à planilha.
9. Confira se `whatsapp_clicado` mudou para `Sim`.

Para visualizar o quiz no computador:

```text
https://seu-dominio.com/?preview=1
```

---

# 7. Atualizações futuras do Apps Script

Quando alterar `Code.gs`:

1. Salve o código.
2. Vá em **Implantar → Gerenciar implantações**.
3. Clique no lápis da implantação atual.
4. Em **Versão**, escolha **Nova versão**.
5. Clique em **Implantar**.

A URL `/exec` permanece a mesma quando você atualiza a implantação existente.

---

# 8. Segurança

- O Apps Script pode editar somente a planilha vinculada ao seu código.
- A URL do Apps Script não fica exposta no HTML; somente a função da Vercel conhece essa URL.
- O segredo impede gravações não autorizadas mesmo que alguém descubra o endpoint.
- O script neutraliza textos começando por `=`, `+`, `-` ou `@` para evitar fórmulas maliciosas na planilha.
- Não compartilhe o segredo, token da Meta ou variáveis privadas da Vercel.

---

# 9. Arquivos principais

```text
index.html                  Interface e eventos do navegador
api/diagnostico.js          Calcula o diagnóstico e envia à planilha
api/lead.js                 Registra o clique no WhatsApp
api/_shared.js              Regras, validação e integrações
apps-script/Code.gs         Código para colar no Google Apps Script
.env.example                Modelo das variáveis da Vercel
package.json                Configuração do projeto
```

---

# Checklist final rápido

Antes de anunciar, confirme os cinco itens:

1. O `Code.gs` foi colado no Apps Script e o `SCRIPT_SECRET` foi trocado.
2. A implantação é do tipo **Aplicativo da Web**, executada como **Eu**, com acesso para **Qualquer pessoa**.
3. A URL usada na Vercel termina em `/exec`.
4. `APPS_SCRIPT_SECRET` na Vercel é idêntico ao `SCRIPT_SECRET` do código.
5. Depois de salvar variáveis na Vercel, foi feito um **Redeploy**.

## Teste de conexão sem preencher o quiz

Depois do redeploy, abra:

```text
https://SEU-DOMINIO.com/api/status
```

Resultado esperado:

```json
{
  "ok": true,
  "appsScriptConfigured": true,
  "appsScript": {
    "ok": true,
    "service": "Diagnóstico LV",
    "status": "online"
  }
}
```

Se `ok` for `false`, a própria resposta indicará se faltam as variáveis ou se a URL do Apps Script não está acessível.
