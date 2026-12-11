// Fictional sample data: 32 employees, 5 pods, 25 brands (20 single-resource, 5 multi), 4 processes.
type Rules = Record<number, { open?: boolean; min?: number }>;
const FN = 'Aarav Diya Rohan Meera Kabir Ishita Vikram Anaya Arjun Sana Dev Tara Nikhil Riya Kunal Pooja Sameer Neha Rahul Kavya Aditya Simran Varun Anjali Manav Ritu Harsh Pallavi Yash Zoya Omkar Trisha'.split(' ');
const LN = 'Sharma Patil Iyer Khan Reddy Nair Gupta Joshi Mehta Das'.split(' ');
export const podNames = ['Alpha', 'Bravo', 'Citrus', 'Delta', 'Ember'];
export const processes = ['CS', 'ACC', 'Retention', 'NDR'];
export const brandNames = 'Nuvo Wear,Kettle & Co,Bloom Skin,Urban Stride,Greenleaf Tea,Pixel Gear,Haveli Home,Orbit Fit,Zenith Watches,Moonrise Candles,Craft Cart,Velvet Lane,Sunday Soap,Trailhead,Aroma Atelier,Pet Pantry,Loom Labs,Bean Barrel,Kids Corner,Peak Protein,Glow Theory,Stackr Tools,Saffron Table,Cobalt Cases,Nest Linen'.split(',');
export const employees = FN.map((n, i) => ({ name: `${n} ${LN[(i * 3) % 10]}`, pod: i % 5, offType: i === 0 ? 'FIXED' as const : 'FLEXIBLE' as const, offDay: 0, prefOffDay: i === 29 ? 6 : i % 5 === 4 ? 3 : 0 }));
export const bps: { b: number; proc: string; policy: string; min: number; rules: Rules }[] = [];
export const assigns: { e: number; b: number; proc: string }[] = [];
const bp = (b: number, proc: string, policy: string, min = 1, rules: Rules = {}) => bps.push({ b: b - 1, proc, policy, min, rules });
const as = (e: number, b: number, proc: string) => assigns.push({ e: e - 1, b: b - 1, proc });
for (let i = 1; i <= 20; i++) (i === 1 ? ['CS', 'ACC', 'NDR'] : ['CS', processes[1 + i % 3]]).forEach(p => { bp(i, p, i === 1 ? 'ALL_DAYS' : 'EXCL_SUNDAYS_HOLIDAYS'); as(i, i, p); });
bp(21, 'CS', 'ALL_DAYS', 2, { 0: { min: 1 }, 6: { min: 1 } }); bp(21, 'ACC', 'EXCL_SUNDAYS_HOLIDAYS'); bp(21, 'NDR', 'EXCL_SUNDAYS_HOLIDAYS');
as(21, 21, 'CS'); as(22, 21, 'CS'); as(23, 21, 'ACC'); as(23, 21, 'NDR');
['CS', 'ACC', 'NDR'].forEach((p, k) => { bp(22, p, 'EXCL_SUNDAYS_HOLIDAYS'); as(24 + k, 22, p); });
bp(23, 'CS', 'EXCL_SUNDAYS_HOLIDAYS'); bp(23, 'Retention', 'EXCL_SUNDAYS_HOLIDAYS'); as(27, 23, 'CS'); as(28, 23, 'Retention'); as(28, 20, 'NDR');
bp(24, 'CS', 'ALL_DAYS'); bp(24, 'ACC', 'EXCL_SUNDAYS_HOLIDAYS', 1, { 6: { open: false } }); as(29, 24, 'CS'); as(30, 24, 'CS'); as(30, 24, 'ACC');
bp(25, 'CS', 'EXCL_SUNDAYS_HOLIDAYS', 2); as(31, 25, 'CS'); as(32, 25, 'CS');
export const unav = [
  { e: 7, from: '2026-12-14', to: '2026-12-15', type: 'LEAVE', status: 'APPROVED', reason: 'Family event' },
  { e: 22, from: '2026-12-19', to: '2026-12-19', type: 'LEAVE', status: 'APPROVED', reason: 'Personal' },
  { e: 15, from: '2026-12-08', to: '2026-12-08', type: 'LEAVE', status: 'PENDING', reason: 'Medical' },
  { e: 12, from: '2026-12-09', to: '2026-12-09', type: 'COMP_OFF', status: 'APPROVED', reason: 'Worked holiday' },
  { e: 26, from: '2026-12-10', to: '2026-12-10', type: 'LEAVE', status: 'APPROVED', reason: 'Personal' },
] as const;
export const holidays = [['2026-12-25', 'Christmas'], ['2027-01-01', 'New Year'], ['2027-01-14', 'Makar Sankranti'], ['2027-01-26', 'Republic Day']] as const;
