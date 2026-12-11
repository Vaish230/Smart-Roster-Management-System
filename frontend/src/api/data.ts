import { api } from './client';
import type { Data } from '../types';
export async function load(month: string): Promise<Data> {
  const [emps, pods, brands, procs, bps, asg, unav, hols, roster] = await Promise.all(
    ['employees', 'pods', 'brands', 'processes', 'brand-processes', 'assignments', 'unavailability', 'holidays', 'rosters/' + month].map(api.get));
  return { emps, pods, brands, procs, bps, asg, unav, hols, roster };
}
