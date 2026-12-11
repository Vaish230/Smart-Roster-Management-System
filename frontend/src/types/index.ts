export interface Emp { id: number; name: string; podId: number; active: boolean; offType: 'FIXED' | 'FLEXIBLE'; offDay: number; prefOffDay: number }
export interface Pod { id: number; name: string; leadId: number | null }
export interface Brand { id: number; name: string }
export interface Proc { id: number; name: string }
export interface BP { id: number; brandId: number; processId: number; policy: string; minStaff: number; active: boolean }
export interface DayRule {
  id: number;
  brandProcessId: number;
  dayOfWeek: number;
  isOpen: boolean | null;
  minStaff: number | null;
}
export interface Asg { id: number; employeeId: number; brandProcessId: number; startDate: string | null; endDate: string | null; isCover: boolean }
export interface Un { id: number; employeeId: number; startDate: string; endDate: string; type: string; status: string; reason: string | null }
export interface Hol { id: number; date: string; name: string }
export interface Conflict { type: string; sev: 'ERROR' | 'WARNING'; date: string; bp?: number; emp?: number; message: string }
export interface Roster {
  month: string; rosterStatus: string; days: string[];
  status: Record<string, Record<string, { s: string; bps: number[] }>>;
  coverage: Record<string, { open: boolean; required: number; working: number }>;
  conflicts: Conflict[]; overrides: Record<string, 'W' | 'O'>; summary: { errors: number; warnings: number };
}
export interface Data { emps: Emp[]; pods: Pod[]; brands: Brand[]; procs: Proc[]; bps: BP[]; asg: Asg[]; unav: Un[]; hols: Hol[]; roster: Roster; dayRules: DayRule[]; }
export interface Impact { created: Conflict[]; resolved: number; reverted: boolean }
