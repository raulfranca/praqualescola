-- Atribuição de classes 2027 — turmas oferecidas na atribuição de 16/12/2026 (Sede; DESC entra depois).
-- Fonte: ref/documentos/2026/Ata Fixação Sede 3ª Fase 16-12-26.pdf (26 turmas, 15 escolas). Casamento nome → INEP:
-- o .csv ao lado (nomes idênticos aos da lista de remoção de 19/11). "- Integral" descartado.
-- Período no app: de agora a 2026-12-16 18:00:00-03. A campanha nasce desligada. Idempotente sem `delete`:
-- rodar de novo atualiza dados e turmas, mas não mexe no início, no interruptor nem no arquivamento.

begin;

insert into praqualescola.campanhas (id, nome, descricao, inicio, fim, ligada, fonte)
values ('atribuicao-2027', 'Atribuição de classes 2027', 'Turmas oferecidas na atribuição de classes de 16/12/2026.', now(), '2026-12-16 18:00:00-03', false, 'Ata de fixação de sede, 3ª fase, 16/12/2026')
on conflict (id) do update
   set nome = excluded.nome, descricao = excluded.descricao, fim = excluded.fim, fonte = excluded.fonte, atualizada_em = now();

insert into praqualescola.campanha_vagas (campanha, codigo_inep, nome_na_fonte, vagas, turmas) values
  ('atribuicao-2027', '35011695', 'Andrea Cristina de Souza Bissoli, Prof.ª - CMEI Tabaú', 1, '[{"ano": "infantil1", "letra": "B", "periodo": "manha", "tipo": "sede"}]'::jsonb),
  ('atribuicao-2027', '35585865', 'Esmeralda da Silva Ramos CMEI', 2, '[{"ano": "infantil1", "letra": "C", "periodo": "tarde", "tipo": "sede"}, {"ano": "infantil1", "letra": "D", "periodo": "tarde", "tipo": "sede"}]'::jsonb),
  ('atribuicao-2027', '35004045', 'Lessa CMEI', 1, '[{"ano": "bercario", "letra": "A", "periodo": "tarde", "tipo": "sede"}]'::jsonb),
  ('atribuicao-2027', '35652088', 'Maria Benedita Cabral San Martin CMEI', 1, '[{"ano": "pre1", "letra": "D", "periodo": "tarde", "tipo": "sede"}]'::jsonb),
  ('atribuicao-2027', '35191644', 'Aníbal Ferreira Lima EM', 1, '[{"ano": "pre2", "letra": "C", "periodo": "tarde", "tipo": "sede"}]'::jsonb),
  ('atribuicao-2027', '35073143', 'Arthur de Andrade EM', 1, '[{"ano": "ano5", "letra": "C", "periodo": "tarde", "tipo": "sede"}]'::jsonb),
  ('atribuicao-2027', '35073180', 'Ayrton Senna da Silva EM', 2, '[{"ano": "pre1", "letra": "G", "periodo": "tarde", "tipo": "sede"}, {"ano": "pre1", "letra": "H", "periodo": "tarde", "tipo": "sede"}]'::jsonb),
  ('atribuicao-2027', '35073234', 'João Cesário EM', 4, '[{"ano": "ano1", "letra": "C", "periodo": "manha", "tipo": "sede"}, {"ano": "ano1", "letra": "E", "periodo": "tarde", "tipo": "sede"}, {"ano": "ano3", "letra": "C", "periodo": "tarde", "tipo": "sede"}, {"ano": "ano3", "letra": "E", "periodo": "tarde", "tipo": "sede"}]'::jsonb),
  ('atribuicao-2027', '35005825', 'João Kolenda Lemos, Prof. EM', 1, '[{"ano": "ano2", "letra": "E", "periodo": "tarde", "tipo": "sede"}]'::jsonb),
  ('atribuicao-2027', '35471598', 'José Gonçalves da Silva (Seu Juquinha) EM', 3, '[{"ano": "ano1", "letra": "A", "periodo": "manha", "tipo": "sede"}, {"ano": "ano1", "letra": "B", "periodo": "tarde", "tipo": "sede"}, {"ano": "ano5", "letra": "A", "periodo": "manha", "tipo": "sede"}]'::jsonb),
  ('atribuicao-2027', '35110206', 'Julieta Reale Vieira, Profª EM', 1, '[{"ano": "ano5", "letra": "C", "periodo": "tarde", "tipo": "sede"}]'::jsonb),
  ('atribuicao-2027', '35274161', 'Lauro Vicente de Azevedo EM', 3, '[{"ano": "pre2", "letra": "A", "periodo": "manha", "tipo": "sede"}, {"ano": "pre2", "letra": "B", "periodo": "tarde", "tipo": "sede"}, {"ano": "ano1", "letra": "C", "periodo": "tarde", "tipo": "sede"}]'::jsonb),
  ('atribuicao-2027', '35206885', 'Maria Helena Ribeiro Vilela, Profª EM', 1, '[{"ano": "ano2", "letra": "B", "periodo": "tarde", "tipo": "sede"}]'::jsonb),
  ('atribuicao-2027', '35567012', 'Maria Madureira Salgado, Profª "Dona Minica" EM', 1, '[{"ano": "pre1", "letra": "A", "periodo": "tarde", "tipo": "sede"}]'::jsonb),
  ('atribuicao-2027', '35471604', 'Mário de Assis César, Prof. EM', 3, '[{"ano": "ano1", "letra": "B", "periodo": "tarde", "tipo": "sede"}, {"ano": "ano1", "letra": "C", "periodo": "tarde", "tipo": "sede"}, {"ano": "ano2", "letra": "B", "periodo": "tarde", "tipo": "sede"}]'::jsonb)
on conflict (campanha, codigo_inep) do update
   set nome_na_fonte = excluded.nome_na_fonte, vagas = excluded.vagas, turmas = excluded.turmas;

commit;
