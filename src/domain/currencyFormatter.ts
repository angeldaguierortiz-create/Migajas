const usdFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const bsFormatter = new Intl.NumberFormat('es-VE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateTimeFormatter = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
});

const shortDateFormatter = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: '2-digit',
  year: '2-digit',
});

export const CurrencyFormatter = {
  formatUsd(amountUsd: number): string {
    const safe = Number.isNaN(amountUsd) || !Number.isFinite(amountUsd) ? 0.0 : amountUsd;
    if (safe < 0) return `-$${usdFormatter.format(-safe)}`;
    return `$${usdFormatter.format(safe)}`;
  },

  formatBs(amountUsd: number, bcvRate: number): string {
    const bs = amountUsd * bcvRate;
    const safe = Number.isNaN(bs) || !Number.isFinite(bs) ? 0.0 : bs;
    if (safe < 0) return `-Bs. ${bsFormatter.format(-safe)}`;
    return `Bs. ${bsFormatter.format(safe)}`;
  },

  formatBcvRate(rate: number): string {
    const safe = Number.isNaN(rate) || !Number.isFinite(rate) ? 0.0 : rate;
    return `BCV: Bs. ${bsFormatter.format(safe)}`;
  },

  formatDateTime(timestamp: number): string {
    return dateTimeFormatter.format(new Date(timestamp));
  },

  formatShortDate(timestamp: number): string {
    return shortDateFormatter.format(new Date(timestamp));
  },
};
