import { BcvSyncResult } from '../types/migaja';

interface DolarApiOficialResponse {
  fuente?: string | null;
  nombre?: string | null;
  compra?: number | null;
  venta?: number | null;
  promedio?: number | null;
  valor?: number | null;
  fechaActualizacion?: string | null;
}

const BCV_ENDPOINT = 'https://ve.dolarapi.com/v1/dolares/oficial';

export function extractValidRate(response: DolarApiOficialResponse): number | null {
  const candidates = [response.promedio, response.valor, response.venta, response.compra];
  for (const val of candidates) {
    if (typeof val === 'number' && val > 0.0 && !Number.isNaN(val) && Number.isFinite(val)) {
      return val;
    }
  }
  return null;
}

export async function fetchOfficialBcvRate(): Promise<BcvSyncResult> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(BCV_ENDPOINT, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) {
      return {
        ok: false,
        message: 'Sin conexión al servicio BCV. Se mantiene tu última tasa.',
      };
    }
    const data = (await res.json()) as DolarApiOficialResponse;
    const validRate = extractValidRate(data);
    if (validRate !== null) {
      return {
        ok: true,
        rate: validRate,
        sourceDateIso: data.fechaActualizacion ?? null,
      };
    }
    return {
      ok: false,
      message: 'El servicio BCV no devolvió una tasa válida.',
    };
  } catch {
    return {
      ok: false,
      message: 'Sin conexión al servicio BCV. Se mantiene tu última tasa.',
    };
  } finally {
    window.clearTimeout(timeout);
  }
}
