/**
 * Gera um link seguro de WhatsApp (`wa.me`) a partir de um número brasileiro sanitizado.
 * Retorna `null` caso o número não possua dígitos suficientes.
 */
export function buildWhatsAppUrl(rawPhone: string | null | undefined, message: string): string | null {
  if (!rawPhone) return null;

  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length < 10) return null;

  const normalized = digits.startsWith('55') ? digits : `55${digits}`;
  const encodedMessage = encodeURIComponent(message.trim());

  return `https://wa.me/${normalized}?text=${encodedMessage}`;
}
