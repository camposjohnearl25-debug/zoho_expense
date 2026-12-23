import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BriefcaseBusiness, Plane, Plus } from 'lucide-react';
import { useDb } from '@/src/hooks/useDbData';
import { useSessionStore } from '@/src/store/session';
import { useUIStore } from '@/src/store/ui';
import { rareApi } from '@/src/api';
import { formatMonoDate } from '@/src/lib/dates';
import { PageHeader, Button, Amount, Modal } from '@/src/components/ui/Primitives';
import { StatusPill } from '@/src/components/status/StatusPill';
import { SyncChip } from '@/src/components/status/SyncChip';

export function TripsPage() {
  const db = useDb();
  const { userId } = useSessionStore();
  const pushToast = useUIStore((s) => s.pushToast);
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(params.get('new') === '1');
  useEffect(() => {
    if (params.get('new') === '1') setOpen(true);
  }, [params]);
  const [name, setName] = useState('');
  const [city, setCity] = useState('Riyadh');
  const [country, setCountry] = useState('Saudi Arabia');
  const [budget, setBudget] = useState('6500');
  const [travelType, setTravelType] = useState<'domestic' | 'international'>('domestic');
  const [purpose, setPurpose] = useState('');
  const [customerId, setCustomerId] = useState('');
  const closeForm = () => {
    setOpen(false);
    if (params.has('new')) setParams({});
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Trips."
        count={db.trips.length}
        subtitle="Travel requests with flight, hotel, and ground transport itineraries synced to Zoho Expense."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> New trip
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {db.trips.map((t) => {
          const emp = db.employees.find((e) => e.id === t.employee_id);
          return (
            <div key={t.id} className="rounded-[12px] border border-line bg-bg p-5 flex flex-col justify-between gap-4 hover:border-fg transition-colors">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase text-fg-3">{t.trip_number} · {t.travel_type}</span>
                  <StatusPill status={t.status} />
                </div>
                <h3 className="mt-2 text-[18px] font-bold tracking-[-0.02em]">{t.trip_name}</h3>
                <div className="mt-1 flex items-center gap-1.5 text-[13px] text-fg-2">
                  <Plane className="h-3.5 w-3.5" /> {t.departure} → {t.destination_city}, {t.destination_country}
                </div>
                <div className="mt-3 font-mono text-[10px] text-fg-3">
                  {formatMonoDate(t.start_date)} – {formatMonoDate(t.end_date)} · {t.itineraries.length} itinerary items
                </div>
              </div>
              <div className="border-t border-line pt-3 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-fg-3">{emp?.first_name} {emp?.last_name}</div>
                  <SyncChip sync={t.sync} className="mt-1" />
                </div>
                <Amount value={t.budget ?? '0'} size="md" />
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={open} onClose={closeForm} title="New Trip" maxWidth="max-w-[640px]">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await rareApi.createTrip({
                trip_name: name.trim(),
                destination_city: city.trim(),
                destination_country: country.trim(),
                travel_type: travelType,
                business_purpose: purpose.trim(),
                customer_id: customerId || undefined,
                budget,
                employee_id: userId,
                itineraries: [
                  { id: `it-${Date.now()}-f`, kind: 'flight', from: 'DXB', to: city.slice(0, 3).toUpperCase(), depart_date: '2026-12-28' },
                ],
              });
              closeForm();
              setName('');
              setPurpose('');
              pushToast('Trip request submitted for approval.');
            } catch {
              pushToast('Could not create the trip. Please try again.');
            }
          }}
          className="space-y-4"
        >
          <section className="rounded-[8px] border border-[#edf0f7] bg-white p-4">
            <label className="block text-[12px] text-[#d92d20]">Trip Name *
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="eg: Trip to New York" className="mt-1 h-9 w-full rounded-[3px] border border-[#d8dced] px-3 text-[12px] text-[#354052] placeholder:text-[#9aa4bc]" />
            </label>
          </section>
          <section className="rounded-[8px] border border-[#edf0f7] bg-white p-4">
            <p className="mb-2 text-[12px] text-[#d92d20]">Travel Type *</p>
            <div className="grid grid-cols-2 gap-2">
              <TravelTypeOption title="Domestic" description="You are creating this request for a trip within your home country." active={travelType === 'domestic'} onClick={() => setTravelType('domestic')} />
              <TravelTypeOption title="International" description="You are creating this request for a trip outside your home country." active={travelType === 'international'} onClick={() => setTravelType('international')} />
            </div>
            <label className="mt-4 block text-[12px] text-[#354052]">Business Purpose
              <textarea maxLength={250} value={purpose} onChange={(event) => setPurpose(event.target.value)} placeholder="Max 250 characters" className="mt-1 h-[68px] w-full resize-y rounded-[3px] border border-[#d8dced] px-3 py-2 text-[12px] placeholder:text-[#9aa4bc]" />
            </label>
            <label className="mt-4 block max-w-[280px] text-[12px] text-[#354052]">Customer
              <select value={customerId} onChange={(event) => setCustomerId(event.target.value)} className="mt-1 h-9 w-full rounded-[3px] border border-[#d8dced] bg-white px-3 text-[12px]">
                <option value="">Select</option>{db.customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
              </select>
            </label>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <label className="block text-[12px] text-[#354052]">Destination City *
                <input required value={city} onChange={(event) => setCity(event.target.value)} className="mt-1 h-9 w-full rounded-[3px] border border-[#d8dced] px-3 text-[12px]" />
              </label>
              <label className="block text-[12px] text-[#354052]">Destination Country *
                <input required value={country} onChange={(event) => setCountry(event.target.value)} className="mt-1 h-9 w-full rounded-[3px] border border-[#d8dced] px-3 text-[12px]" />
              </label>
            </div>
          </section>
          <label className="block text-[12px] text-[#354052]">Estimated Budget (AED)
            <input type="number" min="0" value={budget} onChange={(e) => setBudget(e.target.value)} className="mt-1 h-9 w-full rounded-[3px] border border-[#d8dced] px-3 text-[12px] tabular-nums" />
          </label>
          <div className="flex justify-end gap-2 border-t border-[#edf0f5] pt-3">
            <Button type="submit" disabled={!name.trim() || !city.trim() || !country.trim()}>Save and Continue</Button>
            <Button variant="secondary" type="button" onClick={closeForm}>Cancel</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function TravelTypeOption({ title, description, active, onClick }: { title: string; description: string; active: boolean; onClick: () => void }) {
  return <button type="button" onClick={onClick} className={`flex min-h-[84px] items-start gap-2 rounded-[4px] border p-3 text-left ${active ? 'border-[#4385ff] bg-[#fbfdff]' : 'border-[#e7eaf2] hover:border-[#cbd4e4]'}`}>
    <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${active ? 'border-[#367cf0]' : 'border-[#aab3c4]'}`}>{active && <span className="h-2 w-2 rounded-full bg-[#367cf0]" />}</span>
    <span><span className="block text-[12px] font-semibold text-[#303846]">{title}</span><span className="mt-1 block text-[11px] leading-4 text-[#718098]">{description}</span></span>
  </button>;
}
