import React, { useState, useEffect, useMemo } from 'react';
import {
  WashingMachine,
  Clock,
  CheckCircle2,
  Ban,
  PhoneCall,
  DoorOpen,
  User,
  Wrench,
  Loader2,
} from 'lucide-react';
import {
  subscribeToLaundryBookings,
  subscribeToLaundryMachines,
  updateLaundryMachineStatus,
  getUpcoming3Days,
  LAUNDRY_TIME_SLOTS,
} from '../services/laundryService';
import { useTheme } from '../context/ThemeContext';
import { useNavigation } from '../context/NavigationContext';
import { LaundryBooking, LaundryMachine } from '../types';

export const StaffLaundryView: React.FC = () => {
  const { isDark } = useTheme();
  const { setPrimaryAction } = useNavigation();

  const [bookings, setBookings] = useState<LaundryBooking[]>([]);
  const [machines, setMachines] = useState<LaundryMachine[]>([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const upcomingDays = useMemo(() => getUpcoming3Days(), []);
  const [selectedDate, setSelectedDate] = useState<string>(upcomingDays[0]?.dateStr || '');

  // Contextual primary action for top bar
  useEffect(() => {
    setPrimaryAction({
      label: 'Fleet Control',
      icon: <WashingMachine className="w-3.5 h-3.5" />,
      onClick: () => {
        const el = document.getElementById('staff-laundry-machines');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      },
    });
    return () => setPrimaryAction(null);
  }, [setPrimaryAction]);

  useEffect(() => {
    const unsubBookings = subscribeToLaundryBookings((data) => {
      setBookings(data);
      setLoading(false);
    });

    const unsubMachines = subscribeToLaundryMachines((data) => {
      setMachines(data);
    });

    return () => {
      unsubBookings();
      unsubMachines();
    };
  }, []);

  const handleToggleService = async (machine: LaundryMachine) => {
    setTogglingId(machine.id);
    const nextStatus = machine.status === 'out_of_service' ? 'in_service' : 'out_of_service';
    try {
      await updateLaundryMachineStatus(machine.id, nextStatus, 'Maintenance Staff');
    } catch (err) {
      console.error('Failed to toggle machine service status:', err);
    } finally {
      setTogglingId(null);
    }
  };

  const dayBookings = useMemo(() => {
    return bookings.filter((b) => b.date === selectedDate && b.status === 'active');
  }, [bookings, selectedDate]);

  const selectedDayObj = upcomingDays.find((d) => d.dateStr === selectedDate) || upcomingDays[0];

  const totalMachines = machines.length;
  const operationalCount = machines.filter((m) => m.status !== 'out_of_service').length;
  const outOfServiceCount = totalMachines - operationalCount;

  return (
    <div className="space-y-6">
      {/* Header Row: Title + Small Inline Stat Chips */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 pb-4 border-b ${
          isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
        }`}
      >
        <div>
          <div className="text-xs text-[#8B8B92] mb-1">
            Hostel Operations · Machine Fleet Controls
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <h1
              className={`text-xl sm:text-2xl font-heading font-semibold tracking-tight ${
                isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
              }`}
            >
              Laundry Operations & Fleet
            </h1>

            {/* Small inline stat chips next to the page title */}
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono-data border ${
                  isDark
                    ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
                    : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <strong className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}>
                  {operationalCount} / {totalMachines}
                </strong>{' '}
                Operational
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono-data border ${
                  isDark
                    ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
                    : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#C08A3E]" />
                <strong className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}>
                  {dayBookings.length}
                </strong>{' '}
                Booked ({selectedDayObj.label})
              </span>

              {outOfServiceCount > 0 && (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono-data border ${
                    isDark
                      ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
                      : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  <strong className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}>
                    {outOfServiceCount}
                  </strong>{' '}
                  In Repair
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Machine Fleet Service Control */}
      <div id="staff-laundry-machines" className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-[#C08A3E]" />
            <h2
              className={`text-sm sm:text-base font-heading font-semibold tracking-tight ${
                isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
              }`}
            >
              Washer Fleet Maintenance Control
            </h2>
          </div>
          <span className="text-xs text-[#8B8B92]">
            Toggle machines in repair to prevent student booking
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {machines.map((machine) => {
            const isOutOfService = machine.status === 'out_of_service';
            const isToggling = togglingId === machine.id;

            return (
              <div
                key={machine.id}
                className={`p-4 rounded-xl border transition-all flex flex-col justify-between ${
                  isOutOfService
                    ? isDark
                      ? 'bg-[#131316]/50 border-[#232327] opacity-80'
                      : 'bg-[#FAFAFA] border-[#E4E4E7] opacity-80'
                    : isDark
                    ? 'bg-[#131316] border-[#232327]'
                    : 'bg-white border-[#E4E4E7]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className={`p-2 rounded-lg ${
                        isOutOfService
                          ? 'bg-[#8B8B92]/20 text-[#8B8B92]'
                          : 'bg-[#C08A3E]/15 text-[#C08A3E]'
                      }`}
                    >
                      <WashingMachine className="w-4 h-4" />
                    </span>

                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono-data uppercase font-semibold ${
                        isOutOfService
                          ? isDark
                            ? 'bg-[#0A0A0C] text-[#8B8B92] border border-[#232327]'
                            : 'bg-white text-[#6B6B72] border border-[#E4E4E7]'
                          : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                      }`}
                    >
                      {isOutOfService ? 'Out of Service' : 'Active'}
                    </span>
                  </div>

                  <h3
                    className={`font-heading font-semibold text-xs sm:text-sm ${
                      isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
                    }`}
                  >
                    {machine.name}
                  </h3>
                  <p className="text-xs text-[#8B8B92] mt-0.5 font-mono-data">Washer Unit</p>
                </div>

                <div className={`mt-4 pt-3 border-t ${isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'}`}>
                  <button
                    type="button"
                    onClick={() => handleToggleService(machine)}
                    disabled={isToggling}
                    className={`w-full py-1.5 px-3 rounded-lg text-xs font-heading font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      isOutOfService
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : isDark
                        ? 'border border-[#232327] bg-[#0A0A0C] text-[#8B8B92] hover:text-[#F5F5F5] hover:border-[#8B8B92]'
                        : 'border border-[#E4E4E7] bg-[#FAFAFA] text-[#6B6B72] hover:text-[#111113] hover:border-[#6B6B72]'
                    }`}
                  >
                    {isToggling ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isOutOfService ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Restore to Service</span>
                      </>
                    ) : (
                      <>
                        <Ban className="w-3.5 h-3.5" />
                        <span>Mark Out of Service</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Daily Booking Schedule */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2
              className={`text-sm sm:text-base font-heading font-semibold tracking-tight ${
                isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
              }`}
            >
              Daily Schedule ({selectedDayObj.label})
            </h2>
            <p className="text-xs text-[#8B8B92]">
              Assigned time slots and resident room details
            </p>
          </div>

          {/* Day Tabs: Underline-tab style */}
          <div
            className={`flex items-center gap-5 sm:gap-7 border-b overflow-x-auto ${
              isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
            }`}
          >
            {upcomingDays.map((d) => (
              <button
                key={d.dateStr}
                type="button"
                onClick={() => setSelectedDate(d.dateStr)}
                className={`pb-2 text-xs font-heading font-semibold transition-all cursor-pointer border-b-2 -mb-px shrink-0 ${
                  selectedDate === d.dateStr
                    ? 'border-[#C08A3E] text-[#C08A3E]'
                    : isDark
                    ? 'border-transparent text-[#8B8B92] hover:text-[#F5F5F5]'
                    : 'border-transparent text-[#6B6B72] hover:text-[#111113]'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        {/* Schedule Slots */}
        <div className="space-y-4">
          {LAUNDRY_TIME_SLOTS.map((slot) => {
            const slotBookings = dayBookings.filter((b) => b.slotId === slot.id);

            return (
              <div
                key={slot.id}
                className={`p-4 sm:p-5 rounded-xl border transition-colors ${
                  isDark ? 'bg-[#131316] border-[#232327]' : 'bg-white border-[#E4E4E7]'
                }`}
              >
                <div
                  className={`flex items-center justify-between pb-3 mb-3 border-b ${
                    isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Clock className="w-4 h-4 text-[#C08A3E]" />
                    <div>
                      <h3
                        className={`font-heading font-semibold text-sm ${
                          isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
                        }`}
                      >
                        {slot.label}
                      </h3>
                      <span className="text-xs text-[#8B8B92] font-mono-data">{slot.timeRange}</span>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-mono-data border ${
                      isDark
                        ? 'bg-[#0A0A0C] text-[#8B8B92] border-[#232327]'
                        : 'bg-[#FAFAFA] text-[#6B6B72] border-[#E4E4E7]'
                    }`}
                  >
                    {slotBookings.length} / {machines.length} Booked
                  </span>
                </div>

                {slotBookings.length === 0 ? (
                  <p className="text-xs text-[#8B8B92] italic py-2">
                    No reservations booked yet for this slot. All in-service washers are free.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {slotBookings.map((b) => (
                      <div
                        key={b.id}
                        className={`p-3 rounded-lg border text-xs space-y-1.5 ${
                          isDark
                            ? 'bg-[#0A0A0C] border-[#232327]'
                            : 'bg-[#FAFAFA] border-[#E4E4E7]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-heading font-semibold text-[#C08A3E]">{b.machineName}</span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono-data uppercase border border-[#8B8B92]/40 text-[#8B8B92]">
                            Active
                          </span>
                        </div>

                        <div className="space-y-1">
                          <div className="font-semibold text-xs flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-[#8B8B92]" />
                            <span className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}>{b.studentName}</span>
                          </div>
                          <div className="text-[#8B8B92] flex items-center gap-1.5 font-mono-data">
                            <DoorOpen className="w-3.5 h-3.5 text-[#C08A3E]" />
                            <span>Room {b.studentRoom}</span>
                          </div>
                        </div>

                        {b.studentPhone && (
                          <div className={`pt-1.5 border-t ${isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'}`}>
                            <a
                              href={`tel:${b.studentPhone}`}
                              className="text-[#8B8B92] hover:text-[#C08A3E] font-mono-data flex items-center gap-1 text-[11px]"
                            >
                              <PhoneCall className="w-3 h-3" />
                              <span>{b.studentPhone}</span>
                            </a>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
