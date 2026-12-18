import { CampSession, User } from '@/types';

type Props = { doctors: User[]; sessions: CampSession[] };

export function CampSchedule({ doctors, sessions }: Props) {
  if (!sessions.length) return null;
  return <section className="my-4 rounded-xl bg-sky-50 p-4 text-sm">
    <h3 className="font-bold text-sky-900">Doctor schedule</h3>
    {sessions.map(({ doctorId, start, end, interval }) => {
      const doctor = doctors.find(d => d.id === doctorId);
      return <div key={doctorId + start} className="flex flex-wrap justify-between gap-2 border-t border-sky-100 py-2">
        <span>{doctor?.name || 'Unavailable doctor'} ({doctor?.department})</span>
        <span>{start} - {end} / {interval} min per patient</span>
      </div>;
    })}
  </section>;
}

export function ScheduleEditor({ doctors, sessions, onChange }: Props & { onChange: (rows: CampSession[]) => void }) {
  const update = (index: number, patch: Partial<CampSession>) =>
    onChange(sessions.map((row, i) => i === index ? { ...row, ...patch } : row));
  const input = 'mt-1 block w-full rounded-lg border bg-white p-2';
  return <fieldset className="space-y-3 rounded-xl border p-3 text-sm md:col-span-2">
    <legend className="px-1 font-bold">Doctor schedule (optional)</legend>
    <p>Leave empty for regular availability. With a schedule, only listed doctors and times are bookable. Selecting a doctor also selects their department above.</p>
    {sessions.map((row, i) => <div key={i} className="grid grid-cols-2 items-end gap-2 sm:grid-cols-4">
      <label className="col-span-2 sm:col-span-4">Doctor
        <select required className={input} value={row.doctorId} onChange={e => update(i, { doctorId: e.target.value })}>
          <option value="">Select doctor</option>
          {doctors.map(d => <option key={d.id} value={d.id}>{d.name} ({d.department})</option>)}
        </select>
      </label>
      {(['start', 'end'] as const).map(field => <label key={field} className="capitalize">{field}
        <input required className={input} type="time" value={row[field]} onChange={e => update(i, { [field]: e.target.value })} />
      </label>)}
      <label>Minutes per visit<input required className={input} type="number" min={6} value={row.interval || ''} onChange={e => update(i, { interval: Number(e.target.value) })} /></label>
      <button type="button" className="p-2 text-red-700" onClick={() => onChange(sessions.filter((_, j) => j !== i))}>Remove</button>
    </div>)}
    <button type="button" className="font-bold text-sky-700" onClick={() => onChange([...sessions, { doctorId: '', start: '09:00', end: '12:00', interval: 15 }])}>+ Add doctor session</button>
  </fieldset>;
}
