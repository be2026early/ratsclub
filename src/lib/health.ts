/* Reads weight and steps from Apple Health's export.xml.
   A native build can feed the same HealthData shape from HealthKit or Health Connect. */
export interface HealthData { weights: Record<string, number>; steps: Record<string, number> }

const attr = (tag: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? '';

export function createHealthParser() {
  let tail = '';
  const weights: Record<string, { at: string; kg: number }> = {};
  const bySource: Record<string, Record<string, number>> = {};
  return {
    push(chunk: string) {
      const text = tail + chunk;
      const re = /<Record\s[^>]*>/g;
      let m: RegExpExecArray | null, end = 0;
      while ((m = re.exec(text))) {
        end = re.lastIndex;
        const tag = m[0], type = attr(tag, 'type');
        if (type !== 'HKQuantityTypeIdentifierBodyMass' && type !== 'HKQuantityTypeIdentifierStepCount') continue;
        const at = attr(tag, 'startDate'), day = at.slice(0, 10), value = Number(attr(tag, 'value'));
        if (!/^\d{4}-\d\d-\d\d$/.test(day) || !(value > 0)) continue;
        if (type.endsWith('BodyMass')) {
          const unit = attr(tag, 'unit');
          const factor = unit === 'kg' ? 1 : unit === 'lb' ? 0.45359237 : unit === 'st' ? 6.35029318 : 0;
          const kg = Math.round(value * factor * 10) / 10;
          if (kg >= 30 && kg <= 300 && (!weights[day] || at > weights[day].at)) weights[day] = { at, kg };
        } else {
          const src = attr(tag, 'sourceName');
          (bySource[day] ??= {})[src] = (bySource[day][src] ?? 0) + value;
        }
      }
      /* keep only a possibly unfinished tag for the next chunk */
      const rest = text.slice(end), cut = rest.lastIndexOf('<');
      tail = cut >= 0 ? rest.slice(cut) : '';
    },
    result(): HealthData {
      return {
        weights: Object.fromEntries(Object.entries(weights).map(([d, w]) => [d, w.kg])),
        /* Phone and watch both count steps, so take the largest source instead of adding them */
        steps: Object.fromEntries(Object.entries(bySource).map(([d, s]) => [d, Math.round(Math.max(...Object.values(s)))])),
      };
    },
  };
}

export async function readHealthExport(file: File, onProgress: (pct: number) => void): Promise<HealthData> {
  if (!/\.xml$/i.test(file.name)) throw new Error('Choose export.xml. If you have export.zip, unzip it first.');
  const parser = createHealthParser(), decoder = new TextDecoder(), SIZE = 4 * 1024 * 1024;
  for (let at = 0; at < file.size; at += SIZE) {
    parser.push(decoder.decode(await file.slice(at, at + SIZE).arrayBuffer(), { stream: true }));
    onProgress(Math.min(100, Math.round(((at + SIZE) / file.size) * 100)));
  }
  const out = parser.result();
  if (!Object.keys(out.weights).length && !Object.keys(out.steps).length) throw new Error('No weight or step records were found in this file.');
  return out;
}
