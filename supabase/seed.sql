-- seed.sql
-- Dados iniciais de referência: cidades, bairros e categorias de serviços.
-- Não contém usuários, profissionais ou avaliações fictícias.

insert into public.cities (id, name, state_uf, is_active)
values
  ('city-sp-sao-paulo', 'São Paulo', 'SP', true),
  ('city-sp-campinas', 'Campinas', 'SP', true),
  ('city-mg-belo-horizonte', 'Belo Horizonte', 'MG', true),
  ('city-pr-curitiba', 'Curitiba', 'PR', true),
  ('city-rj-rio-de-janeiro', 'Rio de Janeiro', 'RJ', true)
on conflict (id) do update
set name = excluded.name, state_uf = excluded.state_uf, is_active = excluded.is_active;

insert into public.neighborhoods (id, city_id, name, is_active)
values
  ('nb-sp-pinheiros', 'city-sp-sao-paulo', 'Pinheiros', true),
  ('nb-sp-moema', 'city-sp-sao-paulo', 'Moema', true),
  ('nb-sp-tatuape', 'city-sp-sao-paulo', 'Tatuapé', true),
  ('nb-sp-perdizes', 'city-sp-sao-paulo', 'Perdizes', true),
  ('nb-sp-vila-mariana', 'city-sp-sao-paulo', 'Vila Mariana', true),
  ('nb-cps-cambui', 'city-sp-campinas', 'Cambuí', true),
  ('nb-cps-barao-geraldo', 'city-sp-campinas', 'Barão Geraldo', true),
  ('nb-bh-savassi', 'city-mg-belo-horizonte', 'Savassi', true),
  ('nb-bh-pampulha', 'city-mg-belo-horizonte', 'Pampulha', true),
  ('nb-cwb-batel', 'city-pr-curitiba', 'Batel', true),
  ('nb-cwb-agua-verde', 'city-pr-curitiba', 'Água Verde', true),
  ('nb-rj-tijuca', 'city-rj-rio-de-janeiro', 'Tijuca', true),
  ('nb-rj-botafogo', 'city-rj-rio-de-janeiro', 'Botafogo', true)
on conflict (id) do update
set city_id = excluded.city_id, name = excluded.name, is_active = excluded.is_active;

insert into public.service_categories (id, name, slug, icon_name, description, sort_order, is_active)
values
  ('cat-eletricista', 'Eletricista', 'eletricista', 'Zap', 'Instalações elétricas, tomadas, disjuntores e chuveiros', 1, true),
  ('cat-encanador', 'Encanador', 'encanador', 'Droplets', 'Vazamentos, registros, torneiras, pias e hidráulica geral', 2, true),
  ('cat-pedreiro', 'Pedreiro', 'pedreiro', 'Hammer', 'Alvenaria, pisos, revestimentos e pequenos reparos', 3, true),
  ('cat-pintor', 'Pintor', 'pintor', 'Paintbrush', 'Pintura residencial, textura, massa corrida e fachadas', 4, true),
  ('cat-mecanico', 'Mecânico', 'mecanico', 'Wrench', 'Revisão automotiva, freios, suspensão e socorro mecânico', 5, true),
  ('cat-informatica', 'Informática', 'informatica', 'Laptop', 'Manutenção de notebooks, PCs, redes Wi-Fi e formatação', 6, true),
  ('cat-limpeza', 'Limpeza', 'limpeza', 'Sparkles', 'Diaristas, limpeza pós-obra e higienização residencial', 7, true),
  ('cat-jardinagem', 'Jardinagem', 'jardinagem', 'Trees', 'Poda, corte de grama, paisagismo e manutenção de jardins', 8, true),
  ('cat-reformas', 'Reformas', 'reformas', 'Building2', 'Reformas completas, drywall, gesso e acabamento', 9, true),
  ('cat-instalacoes', 'Instalações', 'instalacoes', 'Settings2', 'Ar-condicionado, suporte de TV, móveis e eletrodomésticos', 10, true)
on conflict (id) do update
set
  name = excluded.name,
  slug = excluded.slug,
  icon_name = excluded.icon_name,
  description = excluded.description,
  sort_order = excluded.sort_order,
  is_active = excluded.is_active;
