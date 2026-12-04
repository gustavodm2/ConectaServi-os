/**
 * Configuração centralizada da identidade da plataforma.
 * Permite alterar nome, tagline e localização padrão sem espalhar strings pelo código.
 */
export const BRAND_CONFIG = {
  name: import.meta.env.VITE_APP_NAME || 'Conecta Serviços',
  shortName: 'Conecta',
  tagline: 'Profissionais avaliados e de confiança perto de você',
  defaultCity: import.meta.env.VITE_DEFAULT_CITY || 'São Paulo',
  defaultState: import.meta.env.VITE_DEFAULT_STATE || 'SP',
  supportEmail: 'contato@conectaservicos.com.br',
} as const;
