import { useState } from 'react';
import { api } from '../api/client';
import type { Data } from '../types';
import { DAYN, POL, D10, nameOf, bpLabel, type Act } from '../utils/roster';

export function Setup({ d, month, act }: { d: Data; month: string; act: Act }) {
  const q = `?month=${month}`;
  const [ne, setNe] = useState({ name: '', podId: d.pods[0]?.id ?? 0 });
  const [nb, setNb] = useState({
    brand: '',
    processId: d.procs[0]?.id ?? 0,
    policy: 'EXCL_SUNDAYS_HOLIDAYS',
    employeeId: d.emps[0]?.id ?? 0,
  });

  const upE = (id: number, p: object) => act(api.put(`/employees/${id}${q}`, p));
  const upB = (id: number, p: object) => act(api.put(`/brand-processes/${id}${q}`, p));

  // Create or update the weekday override for a brand-process pair.
  // null means "inherit the operating policy/default minimum".
  const saveDayRule = (
    brandProcessId: number,
    dayOfWeek: number,
    patch: { isOpen?: boolean | null; minStaff?: number | null },
  ) => {
    const existing = d.dayRules.find(
      rule => rule.brandProcessId === brandProcessId && rule.dayOfWeek === dayOfWeek,
    );

    const body = {
      brandProcessId,
      dayOfWeek,
      isOpen: existing?.isOpen ?? null,
      minStaff: existing?.minStaff ?? null,
      ...patch,
    };

    return existing
      ? api.put(`/day-rules/${existing.id}${q}`, body)
      : api.post(`/day-rules${q}`, body);
  };

  const dayOpts = DAYN.map((day, index) => (
    <option key={index} value={index}>
      {day}
    </option>
  ));

  const addBrand = () =>
    act(
      (async () => {
        const name = nb.brand.trim();
        if (!name) return;

        const brand =
          d.brands.find(b => b.name.toLowerCase() === name.toLowerCase()) ??
          (await api.post('/brands' + q, { name })).result;

        const bp =
          d.bps.find(b => b.brandId === brand.id && b.processId === nb.processId) ??
          (
            await api.post('/brand-processes' + q, {
              brandId: brand.id,
              processId: nb.processId,
              policy: nb.policy,
            })
          ).result;

        return api.post('/assignments' + q, {
          employeeId: nb.employeeId,
          brandProcessId: bp.id,
        });
      })(),
    );

  return (
    <>
      <div className="card">
        <h2>Employees</h2>
        <div className="sc">
          <table className="t">
            <thead>
              <tr>
                <th>Name</th>
                <th>Pod</th>
                <th>Weekly off</th>
                <th>Day</th>
                <th>Preferred off</th>
                <th>Active</th>
              </tr>
            </thead>
            <tbody>
              {d.emps.map(e => (
                <tr key={e.id}>
                  <td>{e.name}</td>
                  <td>
                    <select
                      value={e.podId}
                      onChange={x => upE(e.id, { podId: +x.target.value })}
                    >
                      {d.pods.map(p => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <select
                      value={e.offType}
                      onChange={x => upE(e.id, { offType: x.target.value })}
                    >
                      <option value="FLEXIBLE">Flexible (engine places)</option>
                      <option value="FIXED">Fixed</option>
                    </select>
                  </td>
                  <td>
                    <select
                      value={e.offDay}
                      onChange={x => upE(e.id, { offDay: +x.target.value })}
                    >
                      {dayOpts}
                    </select>
                  </td>
                  <td>
                    <select
                      value={e.prefOffDay}
                      onChange={x => upE(e.id, { prefOffDay: +x.target.value })}
                    >
                      {dayOpts}
                    </select>
                  </td>
                  <td>
                    <input
                      type="checkbox"
                      checked={e.active}
                      onChange={x => upE(e.id, { active: x.target.checked })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="row" style={{ marginTop: 8 }}>
          <input
            placeholder="New employee name"
            value={ne.name}
            onChange={e => setNe({ ...ne, name: e.target.value })}
          />
          <select
            value={ne.podId}
            onChange={e => setNe({ ...ne, podId: +e.target.value })}
          >
            {d.pods.map(p => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button onClick={() => ne.name.trim() && act(api.post('/employees' + q, ne))}>
            Add employee
          </button>
        </div>
      </div>

      <div className="card">
        <h2>Brand-process rules and assignments</h2>
        <div className="sc">
          <table className="t">
            <thead>
              <tr>
                <th>Brand / process</th>
                <th>Operating rule</th>
                <th>Min staff</th>
                <th>Day overrides</th>
                <th>Assigned</th>
              </tr>
            </thead>
            <tbody>
              {d.bps.map(b => (
                <tr key={b.id}>
                  <td>{bpLabel(d, b.id)}</td>
                  <td>
                    <select
                      value={b.policy}
                      onChange={x => upB(b.id, { policy: x.target.value })}
                    >
                      {Object.entries(POL).map(([key, value]) => (
                        <option key={key} value={key}>
                          {value}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      type="number"
                      min={0}
                      style={{ width: 60 }}
                      defaultValue={b.minStaff}
                      onBlur={x =>
                        +x.target.value !== b.minStaff &&
                        upB(b.id, { minStaff: +x.target.value })
                      }
                    />
                  </td>
                  <td>
                    <details>
                      <summary>Configure days</summary>
                      {DAYN.map((day, index) => {
                        const rule = d.dayRules.find(
                          r => r.brandProcessId === b.id && r.dayOfWeek === index,
                        );

                        return (
                          <div className="row" key={index}>
                            <span>{day}</span>
                            <select
                              value={
                                rule?.isOpen == null
                                  ? 'DEFAULT'
                                  : rule.isOpen
                                    ? 'OPEN'
                                    : 'CLOSED'
                              }
                              onChange={e =>
                                act(
                                  saveDayRule(b.id, index, {
                                    isOpen:
                                      e.target.value === 'DEFAULT'
                                        ? null
                                        : e.target.value === 'OPEN',
                                  }),
                                )
                              }
                            >
                              <option value="DEFAULT">Use policy</option>
                              <option value="OPEN">Open</option>
                              <option value="CLOSED">Closed</option>
                            </select>
                            <input
                              key={`${b.id}-${index}-${rule?.minStaff ?? 'default'}`}
                              type="number"
                              min="0"
                              placeholder="Default min"
                              defaultValue={rule?.minStaff ?? ''}
                              onBlur={e => {
                                const rawValue = e.target.value;
                                const minStaff =
                                  rawValue === '' ? null : Number(rawValue);

                                if (
                                  minStaff !== (rule?.minStaff ?? null) &&
                                  (minStaff === null || Number.isInteger(minStaff)) &&
                                  (minStaff === null || minStaff >= 0)
                                ) {
                                  act(saveDayRule(b.id, index, { minStaff }));
                                }
                              }}
                            />
                          </div>
                        );
                      })}
                    </details>
                  </td>
                  <td>
                    {d.asg
                      .filter(a => a.brandProcessId === b.id)
                      .map(a => (
                        <span key={a.id} className="tag">
                          {nameOf(d, a.employeeId)}
                          {a.isCover && a.startDate ? ` (cover ${D10(a.startDate)})` : ''}{' '}
                          <a
                            href="#x"
                            onClick={ev => {
                              ev.preventDefault();
                              act(api.del(`/assignments/${a.id}${q}`));
                            }}
                          >
                            x
                          </a>
                        </span>
                      ))}{' '}
                    <select
                      value=""
                      onChange={x =>
                        x.target.value &&
                        act(
                          api.post('/assignments' + q, {
                            employeeId: +x.target.value,
                            brandProcessId: b.id,
                          }),
                        )
                      }
                    >
                      <option value="">+ assign</option>
                      {d.emps
                        .filter(e => e.active)
                        .map(e => (
                          <option key={e.id} value={e.id}>
                            {e.name}
                          </option>
                        ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3>Add brand or process</h3>
        <div className="row">
          <input
            placeholder="Brand name (new or existing)"
            value={nb.brand}
            onChange={e => setNb({ ...nb, brand: e.target.value })}
          />
          <select
            value={nb.processId}
            onChange={e => setNb({ ...nb, processId: +e.target.value })}
          >
            {d.procs.map(p => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            value={nb.policy}
            onChange={e => setNb({ ...nb, policy: e.target.value })}
          >
            {Object.entries(POL).map(([key, value]) => (
              <option key={key} value={key}>
                {value}
              </option>
            ))}
          </select>
          <select
            value={nb.employeeId}
            onChange={e => setNb({ ...nb, employeeId: +e.target.value })}
          >
            {d.emps.map(e => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
          <button onClick={addBrand}>Add</button>
        </div>
      </div>
    </>
  );
}
