'use client';

import React from 'react';
import { CampSchedule, ScheduleEditor } from './CampSchedule';
import { Department, FreeCamp, User } from '@/types';
import { campRoster, listDoctors, createFreeCamp, deleteFreeCamp, listDepartments, listFreeCamps, updateFreeCamp } from '@/services/clinicService';

type CampForm = { name: string; date: string; location: string; capacity: string; doctorSchedule: FreeCamp["doctorSchedule"]; departmentIds: string[] };
const emptyForm: CampForm = { name: '', date: '', location: 'Bhaktivedanta Health Care Center', capacity: '', doctorSchedule: [], departmentIds: [] };

function DepartmentChoices({ departments, selected, onChange }: { departments: Department[]; selected: string[]; onChange: (ids: string[]) => void }) {
  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id]);
  return <fieldset className="rounded-xl border p-3"><legend className="px-1 text-sm font-bold">Camp departments</legend><div className="grid gap-2 sm:grid-cols-2">{departments.map((department) => <label key={department.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={selected.includes(department.id)} onChange={() => toggle(department.id)} />{department.name}</label>)}</div></fieldset>;
}

export default function AdminCamps() {
  const [doctors, setDoctors] = React.useState<User[]>([]);
  const [departments, setDepartments] = React.useState<Department[]>([]);
  const [camps, setCamps] = React.useState<FreeCamp[]>([]);
  const [message, setMessage] = React.useState('');
  const [editingCampId, setEditingCampId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState<CampForm>(emptyForm);
  const [campEdit, setCampEdit] = React.useState<CampForm>(emptyForm);

  const load = () => Promise.all([listDepartments(), listFreeCamps(), listDoctors()]).then(([departmentData, campData, doctorData]) => {
    setDoctors(doctorData);
    setDepartments(departmentData);
    setCamps(campData);
  });
  React.useEffect(() => { load().catch(() => setMessage('Unable to load camps.')); }, []);

  const [creating, setCreating] = React.useState(false);
  const [createMessage, setCreateMessage] = React.useState('');

  const feedback = React.useRef<HTMLParagraphElement>(null);
  React.useEffect(() => {
    if (createMessage && !feedback.current?.closest("form")?.querySelector(":invalid")) feedback.current?.scrollIntoView({ block: 'center' });
  }, [createMessage]);

  function scheduleError(current: CampForm) {
    for (const [i, session] of current.doctorSchedule.entries()) {
      const doctor = doctors.find(d => d.id === session.doctorId);
      if (!doctor) return `Select a doctor for session ${i + 1} or remove that session.`;
      const department = departments.find(d => d.name.toLowerCase() === doctor.department?.toLowerCase());
      if (!department) return `Assign ${doctor.name} to an existing department in the doctor profile before scheduling.`;
      if (!current.departmentIds.includes(department.id)) return `Select ${department.name} for ${doctor.name} in Camp departments.`;
      const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
      if (!session.start || !session.end || !Number.isInteger(session.interval) || session.interval < 6 ||
          minutes(session.end) - minutes(session.start) < session.interval) {
        return `Check session ${i + 1} for ${doctor.name}. Allow at least one full visit of 6 minutes or more.`;
      }
      if (current.doctorSchedule.slice(0, i).some(other => other.doctorId === session.doctorId &&
          other.start < session.end && other.end > session.start)) {
        return `Session ${i + 1} overlaps another session for ${doctor.name}. Change the time or remove the duplicate.`;
      }
    }
    return '';
  }

  function withSchedule(current: CampForm, doctorSchedule: CampForm['doctorSchedule']) {
    const departmentIds = new Set(current.departmentIds);
    for (const session of doctorSchedule) {
      const doctor = doctors.find(d => d.id === session.doctorId);
      const department = departments.find(d => d.name.toLowerCase() === doctor?.department?.toLowerCase());
      if (department) departmentIds.add(department.id);
    }
    return { ...current, doctorSchedule, departmentIds: Array.from(departmentIds) };
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (creating) return;
    const error = scheduleError(form);
    if (error) return setCreateMessage(error);
    if (!form.departmentIds.length) return setCreateMessage('Select at least one department for the camp.');
    setCreating(true);
    setCreateMessage('');
    try {
      await createFreeCamp({ ...form, capacity: form.capacity ? Number(form.capacity) : undefined });
      setForm(emptyForm);
      setCreateMessage('Camp created. You can now open it for registration.');
      await listFreeCamps().then(setCamps).catch(() =>
        setCreateMessage('Camp created. Refresh the page to see it in the list.'));
    } catch (error: any) {
      setCreateMessage(error?.message || 'Could not create camp.');
    } finally {
      setCreating(false);
    }
  };

  const setStatus = async (camp: FreeCamp, status: FreeCamp['status']) => {
    try { await updateFreeCamp(camp.id, { status }); await load(); }
    catch (error: any) { setMessage(error?.message || 'Could not update camp status.'); }
  };

  const startCampEdit = (camp: FreeCamp) => {
    setEditingCampId(camp.id);
    setCampEdit({ doctorSchedule: camp.doctorSchedule, name: camp.name, date: camp.date, location: camp.location, capacity: camp.capacity == null ? '' : String(camp.capacity), departmentIds: camp.departments.map((department) => department.id) });
    setMessage('');
  };

  const saveCamp = async (camp: FreeCamp) => {
    const error = scheduleError(campEdit);
    if (error) return setMessage(error);
    const capacity = campEdit.capacity.trim() === '' ? null : Number(campEdit.capacity);
    if (!campEdit.name.trim() || !campEdit.location.trim() || !campEdit.date) return setMessage('Camp name, date, and location are required.');
    if (!campEdit.departmentIds.length) return setMessage('Select at least one department for the camp.');
    if (capacity !== null && (!Number.isInteger(capacity) || capacity < Math.max(1, camp.registrationCount))) return setMessage(`Camp capacity must be at least ${Math.max(1, camp.registrationCount)}, or empty for unlimited.`);
    try {
      await updateFreeCamp(camp.id, { name: campEdit.name.trim(), date: campEdit.date, location: campEdit.location.trim(), capacity, departmentIds: campEdit.departmentIds, doctorSchedule: campEdit.doctorSchedule });
      await load();
      setEditingCampId(null);
      setMessage('Camp details updated successfully.');
    } catch (error: any) { setMessage(error?.message || 'Could not update camp.'); }
  };

  const printRoster = async (camp: FreeCamp) => {
    const popup = window.open('', '_blank');
    if (!popup) return setMessage('Allow pop-ups to print the camp roster.');
    try {
      const rows = await campRoster(camp.id);
      const doc = popup.document;
      doc.title = camp.name;
      const style = doc.createElement('style');
      style.textContent = 'body{font:14px sans-serif}table{width:100%;border-collapse:collapse}th,td{border:1px solid #999;padding:6px;text-align:left}tr{break-inside:avoid}';
      doc.head.append(style);
      const title = doc.createElement('h2');
      title.textContent = camp.name;
      const table = doc.createElement('table');
      doc.body.append(title, `${camp.date} | ${camp.location} | ${rows.length} registrations`, table);
      const header = table.createTHead().insertRow();
      for (const label of ['Patient ID', 'Name', 'Department', 'Registration token', 'Doctor', 'Time', 'Appointment token', 'Status']) {
        const th = doc.createElement('th');
        th.textContent = label;
        header.append(th);
      }
      const body = table.createTBody();
      for (const row of rows) {
        const appt = row.campAppointment;
        const tr = body.insertRow();
        for (const value of [row.patientId, row.name, row.departmentName, row.tokenNumber,
          appt?.doctor, appt?.time, appt?.token, appt?.status || 'Registered only']) {
          tr.insertCell().textContent = value || '-';
        }
      }
      popup.print();
    } catch {
      popup.close();
      setMessage('Could not print the camp roster.');
    }
  };

  const removeCamp = async (camp: FreeCamp) => {
    if (camp.registrationCount > 0) return setMessage('This camp has patient registrations and cannot be permanently deleted. Close or cancel it to preserve patient records.');
    if (!window.confirm(`Permanently delete “${camp.name}”? This action cannot be undone.`)) return;
    try { await deleteFreeCamp(camp.id); await load(); setEditingCampId(null); setMessage('Empty camp deleted permanently.'); }
    catch (error: any) { setMessage(error?.message || 'Could not delete camp.'); }
  };

  const totalPatients = camps.reduce((sum, camp) => sum + camp.registrationCount, 0);
  const openCamps = camps.filter((camp) => camp.status === 'OPEN').length;
  const overallDepartmentCounts = camps.flatMap((camp) => camp.departmentStats).reduce<Record<string, number>>((totals, row) => {
    totals[row.departmentName] = (totals[row.departmentName] || 0) + row.patientCount;
    return totals;
  }, {});

  return <div className="mx-auto max-w-7xl px-4 py-12">
    <h1 className="text-3xl font-black">Camp Management</h1>
    <p className="mb-8 text-gray-500">Create camps and select the departments available for patient registration.</p>
    {message && <p className="mb-5 rounded-xl bg-sky-50 p-3 text-sky-800">{message}</p>}
    <section className="mb-8 grid gap-4 md:grid-cols-3">
      <div className="rounded-2xl border bg-white p-5"><p className="text-sm font-bold text-gray-500">Total camp patients</p><p className="mt-1 text-3xl font-black text-sky-700">{totalPatients}</p></div>
      <div className="rounded-2xl border bg-white p-5"><p className="text-sm font-bold text-gray-500">Open camps</p><p className="mt-1 text-3xl font-black text-green-700">{openCamps}</p></div>
      <div className="rounded-2xl border bg-white p-5"><p className="mb-2 text-sm font-bold text-gray-500">All camps by department</p>{Object.entries(overallDepartmentCounts).sort((a, b) => b[1] - a[1]).map(([name, count]) => <div key={name} className="flex justify-between text-sm"><span>{name}</span><b>{count}</b></div>)}{Object.keys(overallDepartmentCounts).length === 0 && <p className="text-sm text-gray-400">No registrations yet</p>}</div>
    </section>
    <form onInvalid={event => {
      const field = event.target as HTMLInputElement | HTMLSelectElement;
      const label = field.getAttribute('placeholder') || field.getAttribute('aria-label') || field.closest('label')?.firstChild?.textContent || 'Camp details';
      setCreateMessage(`${label.trim()} - ${field.validationMessage}`);
    }} onChange={() => setCreateMessage('')} onSubmit={submit} className="mx-auto max-w-3xl space-y-4 rounded-3xl border bg-white p-7">
      <h2 className="text-xl font-bold">Create camp</h2>
      <input required placeholder="Camp name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="w-full rounded-xl border p-3" />
      <input required aria-label="Camp date" type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} className="w-full rounded-xl border p-3" />
      <input required placeholder="Location" value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} className="w-full rounded-xl border p-3" />
      <input type="number" min="1" placeholder="Total camp capacity (optional)" value={form.capacity} onChange={(event) => setForm({ ...form, capacity: event.target.value })} className="w-full rounded-xl border p-3" />
      <DepartmentChoices departments={departments} selected={form.departmentIds} onChange={(departmentIds) => setForm({ ...form, departmentIds })} />
      <ScheduleEditor doctors={doctors} sessions={form.doctorSchedule} onChange={doctorSchedule => setForm(withSchedule(form, doctorSchedule))} />
      {createMessage && <p ref={feedback} role="alert" className="rounded-xl bg-sky-50 p-3 text-sky-900">{createMessage}</p>}
      <button disabled={creating} className="w-full rounded-xl bg-sky-600 py-3 font-bold text-white disabled:opacity-60">{creating ? 'Creating camp...' : 'Create camp'}</button>
    </form>

    <div className="mt-8 space-y-4">{camps.map((camp) => <article key={camp.id} className="rounded-3xl border bg-white p-6">
      <div className="flex flex-wrap justify-between gap-4">
        <div><h2 className="text-xl font-bold">{camp.name}</h2><p className="text-gray-500">{camp.date} · {camp.location} · {camp.status}</p><p className="mt-1 text-lg font-black text-sky-700">{camp.registrationCount}{camp.capacity ? ` / ${camp.capacity}` : ''} patients registered</p></div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="rounded-lg border px-3 py-2 text-sm font-bold" onClick={() => printRoster(camp)}>Print registrations and appointments</button>
          <button type="button" onClick={() => startCampEdit(camp)} className="rounded-lg border border-sky-200 px-3 py-2 text-sm font-bold text-sky-700">Edit camp</button>
          {camp.status !== 'OPEN' && <button type="button" onClick={() => setStatus(camp, 'OPEN')} className="rounded-lg bg-green-600 px-3 py-2 text-sm font-bold text-white">Open</button>}
          {camp.status !== 'CLOSED' && <button type="button" onClick={() => setStatus(camp, 'CLOSED')} className="rounded-lg border px-3 py-2 text-sm font-bold">Close</button>}
          {camp.status !== 'CANCELLED' && <button type="button" onClick={() => setStatus(camp, 'CANCELLED')} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-bold text-red-700">Cancel</button>}
          <button type="button" onClick={() => removeCamp(camp)} className="rounded-lg border border-red-300 px-3 py-2 text-sm font-bold text-red-700">Delete</button>
        </div>
      </div>
      <CampSchedule doctors={doctors} sessions={camp.doctorSchedule} />
      <div className="mt-5"><h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-gray-500">Department-wise patients</h3><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{camp.departmentStats.map((row) => <div key={row.departmentId} className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3"><span className="font-semibold">{row.departmentName}</span><span className="rounded-full bg-sky-100 px-3 py-1 font-black text-sky-800">{row.patientCount}</span></div>)}{camp.departmentStats.length === 0 && <p className="text-sm text-gray-400">No departments selected.</p>}</div></div>
      {editingCampId === camp.id && <div className="mt-4 grid gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-4 md:grid-cols-2">
        <label className="text-sm font-semibold">Camp name<input value={campEdit.name} onChange={(event) => setCampEdit({ ...campEdit, name: event.target.value })} className="mt-1 w-full rounded-lg border p-2" /></label>
        <label className="text-sm font-semibold">Camp date<input type="date" value={campEdit.date} onChange={(event) => setCampEdit({ ...campEdit, date: event.target.value })} className="mt-1 w-full rounded-lg border p-2" /></label>
        <label className="text-sm font-semibold">Location<input value={campEdit.location} onChange={(event) => setCampEdit({ ...campEdit, location: event.target.value })} className="mt-1 w-full rounded-lg border p-2" /></label>
        <label className="text-sm font-semibold">Total capacity<input type="number" min={Math.max(1, camp.registrationCount)} placeholder="Empty means unlimited" value={campEdit.capacity} onChange={(event) => setCampEdit({ ...campEdit, capacity: event.target.value })} className="mt-1 w-full rounded-lg border p-2" /></label>
        <div className="md:col-span-2"><DepartmentChoices departments={departments} selected={campEdit.departmentIds} onChange={(departmentIds) => setCampEdit({ ...campEdit, departmentIds })} /></div>
        <ScheduleEditor doctors={doctors} sessions={campEdit.doctorSchedule} onChange={doctorSchedule => setCampEdit(withSchedule(campEdit, doctorSchedule))} />
        {message && <p role="alert" className="md:col-span-2">{message}</p>}
        <div className="flex gap-2 md:col-span-2"><button type="button" onClick={() => saveCamp(camp)} className="rounded-lg bg-sky-700 px-3 py-2 text-sm font-bold text-white">Save camp</button><button type="button" onClick={() => setEditingCampId(null)} className="rounded-lg border bg-white px-3 py-2 text-sm font-bold">Cancel editing</button></div>
      </div>}
    </article>)}</div>
  </div>;
}
