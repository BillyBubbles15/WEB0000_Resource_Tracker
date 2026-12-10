const normalizeFiscalYear = (year) =>
  (year || '').trim().replace(/\s+/g, '');

const padSequence = (seq) => {
  const n = Number(seq);
  if (!Number.isFinite(n) || n < 1) return '01';
  return n < 10 ? String(n).padStart(2, '0') : String(n);
};

const formatQuotationNumber = (sequence, fiscalYear) =>
  `WEBINN-${padSequence(sequence)}-${normalizeFiscalYear(fiscalYear)}`;

const formatTaxInvoiceNumber = (sequence, fiscalYear) =>
  `WEBINN-${padSequence(sequence)}-${normalizeFiscalYear(fiscalYear)}`;

const formatPerformaInvoiceNumber = (sequence, fiscalYear) =>
  `WEBINN-PERFORMA-${padSequence(sequence)}-${normalizeFiscalYear(fiscalYear)}`;

const parseQuotationNumber = (number) => {
  if (!number || typeof number !== 'string') return null;
  const trimmed = number.trim();
  if (trimmed.toUpperCase().includes('PERFORMA')) return null;
  const match = trimmed.match(/^WEBINN-(\d+)-(.+)$/i);
  if (!match) return null;
  return {
    sequence: parseInt(match[1], 10),
    fiscalYear: normalizeFiscalYear(match[2]),
  };
};

const parseInvoiceNumber = (number, invoiceType) => {
  if (!number || typeof number !== 'string') return null;
  const trimmed = number.trim();
  const performaMatch = trimmed.match(/^WEBINN-PERFORMA-(\d+)-(.+)$/i);
  if (performaMatch) {
    return {
      kind: 'PERFORMA INVOICE',
      sequence: parseInt(performaMatch[1], 10),
      fiscalYear: normalizeFiscalYear(performaMatch[2]),
    };
  }
  const taxMatch = trimmed.match(/^WEBINN-(\d+)-(.+)$/i);
  if (taxMatch && !trimmed.toUpperCase().includes('PERFORMA')) {
    return {
      kind: invoiceType || 'TAX INVOICE',
      sequence: parseInt(taxMatch[1], 10),
      fiscalYear: normalizeFiscalYear(taxMatch[2]),
    };
  }
  return null;
};

const resolveInvoiceType = (invoice) => {
  if (invoice.invoiceType === 'PERFORMA INVOICE' || invoice.invoiceType === 'TAX INVOICE') {
    return invoice.invoiceType;
  }
  if (invoice.invoiceNumber && invoice.invoiceNumber.toUpperCase().includes('PERFORMA')) {
    return 'PERFORMA INVOICE';
  }
  return 'TAX INVOICE';
};

const getNextQuotationSequence = (quotations, fiscalYear) => {
  const year = normalizeFiscalYear(fiscalYear);
  if (!year) return 1;
  let max = 0;
  for (const q of quotations) {
    const parsed = parseQuotationNumber(q.quotationNumber);
    if (parsed && parsed.fiscalYear === year) {
      max = Math.max(max, parsed.sequence);
    }
  }
  return max + 1;
};

const getNextTaxInvoiceSequence = (invoices, fiscalYear) => {
  const year = normalizeFiscalYear(fiscalYear);
  if (!year) return 1;
  let max = 0;
  for (const inv of invoices) {
    const type = resolveInvoiceType(inv);
    if (type !== 'TAX INVOICE') continue;
    const parsed = parseInvoiceNumber(inv.invoiceNumber, type);
    if (parsed && parsed.fiscalYear === year) {
      max = Math.max(max, parsed.sequence);
    }
  }
  return max + 1;
};

const getNextPerformaInvoiceSequence = (invoices, fiscalYear) => {
  const year = normalizeFiscalYear(fiscalYear);
  if (!year) return 1;
  let max = 0;
  for (const inv of invoices) {
    const type = resolveInvoiceType(inv);
    if (type !== 'PERFORMA INVOICE') continue;
    const parsed = parseInvoiceNumber(inv.invoiceNumber, type);
    if (parsed && parsed.fiscalYear === year) {
      max = Math.max(max, parsed.sequence);
    }
  }
  return max + 1;
};

const buildInvoiceNumber = (invoiceType, sequence, fiscalYear) => {
  if (invoiceType === 'PERFORMA INVOICE') {
    return formatPerformaInvoiceNumber(sequence, fiscalYear);
  }
  return formatTaxInvoiceNumber(sequence, fiscalYear);
};

module.exports = {
  normalizeFiscalYear,
  formatQuotationNumber,
  buildInvoiceNumber,
  parseQuotationNumber,
  parseInvoiceNumber,
  getNextQuotationSequence,
  getNextTaxInvoiceSequence,
  getNextPerformaInvoiceSequence,
  resolveInvoiceType,
};