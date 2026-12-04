export function validateQuoteRequest(input: {
  title: string;
  description: string;
  addressSummary: string;
  desiredDate: string;
}): string | null {
  if (input.title.trim().length < 3) {
    return 'Informe o título ou tipo de serviço (mínimo 3 caracteres).';
  }
  if (input.description.trim().length < 10) {
    return 'Descreva o problema ou necessidade com pelo menos 10 caracteres.';
  }
  if (input.addressSummary.trim().length < 4) {
    return 'Informe o endereço ou região de atendimento.';
  }
  if (input.desiredDate) {
    const today = new Date().toISOString().slice(0, 10);
    if (input.desiredDate < today) {
      return 'A data desejada não pode estar no passado.';
    }
  }
  return null;
}
