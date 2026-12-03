import React, { useState, useEffect, useMemo } from 'react';
import {
  WashingMachine,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  X,
  Info,
  Check,
  Ban,
  Loader2,
  Plus,
} from 'lucide-react';
import {
  subscribeToLaundryBookings,
  subscribeToLaundryMachines,
  bookLaundrySlot,
  cancelLaundryBooking,
  isBookingPast,
  getUpcomingDays,
  LAUNDRY_TIME_SLOTS,
} from '../services/laundryService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigation } from '../context/NavigationContext';
import { LaundryBooking, LaundryMachine, LaundryTimeSlot } from '../types';
import { AnimatedCounter } from './AnimatedCounter';
import { SuccessFeedback } from './SuccessFeedback';
import { LaundrySkeleton } from './SkeletonLoader';

export const StudentLaundryView: React.FC = () => {
  const { currentUser, userProfile } = useAuth();
  const { isDark } = useTheme();
  const { setPrimaryAction } = useNavigation();

  const [bookings, setBookings] = useState<LaundryBooking[]>([]);
  const [machines, setMachines] = useState<LaundryMachine[]>([]);
  const [loading, setLoading] = useState(true);

  const upcomingDays = useMemo(() => getUpcomingDays(), []);
  const [selectedDate, setSelectedDate] = useState<string>(upcomingDays[0]?.dateStr || '');

  const [bookingConfirmationSlot, setBookingConfirmationSlot] = useState<{
    slot: LaundryTimeSlot;
    machine: LaundryMachine;
    dateStr: string;
    dayLabel: string;
  } | null>(null);

  const [isBooking, setIsBooking] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [showActiveBookingNotice, setShowActiveBookingNotice] = useState(false);
  const [showCancelPrompt, setShowCancelPrompt] = useState(false);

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

  // Check if current student has an active upcoming booking
  const activeStudentBooking = useMemo(() => {
    if (!currentUser) return null;
    return bookings.find(
      (b) => b.studentId === currentUser.uid && b.status === 'active' && !isBookingPast(b)
    );
  }, [bookings, currentUser]);

  // Contextual primary action for top bar
  useEffect(() => {
    setPrimaryAction({
      label: 'Book Slot',
      icon: <Plus className="w-3.5 h-3.5" />,
      onClick: () => {
        const slotsSection = document.getElementById('laundry-available-slots');
        if (slotsSection) {
          slotsSection.scrollIntoView({ behavior: 'smooth' });
        }
      },
    });
    return () => setPrimaryAction(null);
  }, [setPrimaryAction]);

  const handleConfirmBooking = async () => {
    if (!bookingConfirmationSlot || !currentUser) return;
    setIsBooking(true);
    setBookingError(null);

    try {
      await bookLaundrySlot({
        date: bookingConfirmationSlot.dateStr,
        slotId: bookingConfirmationSlot.slot.id,
        slotLabel: bookingConfirmationSlot.slot.label,
        slotTimeRange: bookingConfirmationSlot.slot.timeRange,
        machineId: bookingConfirmationSlot.machine.id,
        machineName: bookingConfirmationSlot.machine.name,
        studentId: currentUser.uid,
        studentName: userProfile?.displayName || currentUser.displayName || 'Student Resident',
        studentRoom: userProfile?.roomNumber || 'Unknown Room',
        studentPhone: userProfile?.phone,
      });
      setBookingSuccess(true);
      setTimeout(() => {
        setBookingSuccess(false);
        setBookingConfirmationSlot(null);
      }, 1000);
    } catch (err: any) {
      setBookingError(err?.message || 'Failed to book slot.');
    } finally {
      setIsBooking(false);
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    setCancellingId(bookingId);
    try {
      await cancelLaundryBooking(bookingId);
      setShowCancelPrompt(false);
    } catch (err) {
      console.error('Cancel booking error:', err);
    } finally {
      setCancellingId(null);
    }
  };

  const selectedDayObj = upcomingDays.find((d) => d.dateStr === selectedDate) || upcomingDays[0];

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
            Hostel Facilities · 3-Day Rolling Window
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <h1
              className={`text-xl sm:text-2xl font-heading font-semibold tracking-tight ${
                isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
              }`}
            >
              Laundry Reservations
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
                <span className="w-1.5 h-1.5 rounded-full bg-[#C08A3E]" />
                <strong className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}>
                  <AnimatedCounter value={machines.length} />
                </strong>{' '}
                Washers
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono-data border ${
                  isDark
                    ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
                    : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    activeStudentBooking ? 'bg-emerald-500' : 'bg-[#8B8B92]'
                  }`}
                />
                <strong className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}>
                  <AnimatedCounter value={activeStudentBooking ? 1 : 0} />
                </strong>{' '}
                Active Booking
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            const slotsSection = document.getElementById('laundry-available-slots');
            if (slotsSection) slotsSection.scrollIntoView({ behavior: 'smooth' });
          }}
          className="px-3.5 py-1.5 rounded-lg bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Book Slot</span>
        </button>
      </div>

      {/* Active Upcoming Booking Card */}
      {activeStudentBooking && (
        <div
          className={`p-4 sm:p-5 rounded-xl border border-[#C08A3E] relative transition-all shadow-xs ${
            isDark ? 'bg-[#131316] text-[#F5F5F5]' : 'bg-white text-[#111113]'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="p-3 rounded-lg bg-[#C08A3E] text-[#0A0A0C] shrink-0 font-bold">
                <WashingMachine className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-heading font-semibold uppercase tracking-wider text-[#C08A3E]">
                    Your Reserved Slot
                  </span>
                  <span className="text-xs text-[#8B8B92]">· Auto-clears when window passes</span>
                </div>
                <h3 className="text-base font-heading font-semibold mt-0.5">
                  {activeStudentBooking.machineName}
                </h3>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#8B8B92] mt-1 font-mono-data">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#C08A3E]" />
                    <span>{activeStudentBooking.date} ({activeStudentBooking.slotLabel})</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-[#C08A3E]">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{activeStudentBooking.slotTimeRange}</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
              {!showCancelPrompt ? (
                <button
                  type="button"
                  onClick={() => setShowCancelPrompt(true)}
                  disabled={cancellingId === activeStudentBooking.id}
                  className={`py-1.5 px-3 rounded-lg border text-xs font-heading font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                    isDark
                      ? 'border-[#232327] bg-[#0A0A0C] text-[#8B8B92] hover:text-[#F5F5F5] hover:border-[#8B8B92]'
                      : 'border-[#E4E4E7] bg-[#FAFAFA] text-[#6B6B72] hover:text-[#111113] hover:border-[#6B6B72]'
                  }`}
                >
                  <span>Cancel Reservation</span>
                </button>
              ) : (
                <div
                  className={`flex items-center gap-2 p-1.5 rounded-lg border ${
                    isDark ? 'border-[#232327] bg-[#0A0A0C]' : 'border-[#E4E4E7] bg-[#FAFAFA]'
                  }`}
                >
                  <span className="text-[11px] font-medium text-[#8B8B92] px-1 font-mono-data">
                    Confirm cancel?
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCancelBooking(activeStudentBooking.id)}
                    disabled={cancellingId === activeStudentBooking.id}
                    className="py-1 px-2.5 rounded-md bg-[#8B8B92] hover:bg-[#6B6B72] text-white font-heading font-semibold text-[11px] cursor-pointer flex items-center gap-1"
                  >
                    {cancellingId === activeStudentBooking.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <span>Yes</span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCancelPrompt(false)}
                    className="py-1 px-2 rounded-md bg-transparent text-[#8B8B92] hover:text-[#F5F5F5] text-[11px] font-heading font-semibold cursor-pointer"
                  >
                    No
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Date Switcher: Underline Tab Style */}
      <div className="space-y-3" id="laundry-available-slots">
        <div className="flex items-center justify-between">
          <h2
            className={`text-sm sm:text-base font-heading font-semibold tracking-tight ${
              isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
            }`}
          >
            Available Washers
          </h2>
          <span className="text-xs text-[#8B8B92] font-mono-data">Select Day</span>
        </div>

        <div
          className={`flex items-center gap-6 sm:gap-8 border-b overflow-x-auto ${
            isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
          }`}
        >
          {upcomingDays.map((d) => {
            const isSelected = selectedDate === d.dateStr;
            return (
              <button
                key={d.dateStr}
                type="button"
                onClick={() => setSelectedDate(d.dateStr)}
                className={`pb-2.5 text-xs font-heading font-semibold transition-all cursor-pointer flex items-baseline gap-1.5 border-b-2 -mb-px shrink-0 ${
                  isSelected
                    ? 'border-[#C08A3E] text-[#C08A3E]'
                    : isDark
                    ? 'border-transparent text-[#8B8B92] hover:text-[#F5F5F5]'
                    : 'border-transparent text-[#6B6B72] hover:text-[#111113]'
                }`}
              >
                <span>{d.label}</span>
                <span className="text-[10px] opacity-75 font-mono-data">({d.subLabel})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Time Slots Grid */}
      {loading ? (
        <LaundrySkeleton />
      ) : (
        <div className="space-y-4">
          {LAUNDRY_TIME_SLOTS.map((slot) => {
            const now = new Date();
            const todayStr = upcomingDays[0]?.dateStr;
            const isPastForToday =
              selectedDate === todayStr && now.getHours() + now.getMinutes() / 60 >= slot.endHour;

            return (
              <div
                key={slot.id}
                className={`p-4 sm:p-5 rounded-xl border transition-colors ${
                  isPastForToday
                    ? isDark
                      ? 'bg-[#0A0A0C]/60 border-[#232327]/50 opacity-50'
                      : 'bg-[#FAFAFA]/60 border-[#E4E4E7]/60 opacity-50'
                    : isDark
                    ? 'bg-[#131316] border-[#232327]'
                    : 'bg-white border-[#E4E4E7]'
                }`}
              >
                {/* Slot Header */}
                <div
                  className={`flex flex-col sm:flex-row sm:items-center justify-between pb-3 mb-3 border-b gap-2 ${
                    isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-[#C08A3E]/15 text-[#C08A3E]">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <h3
                        className={`text-sm font-heading font-semibold ${
                          isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
                        }`}
                      >
                        {slot.label}
                      </h3>
                      <p className="text-xs text-[#8B8B92] font-mono-data">{slot.timeRange}</p>
                    </div>
                  </div>

                  {isPastForToday ? (
                    <span className="text-xs text-[#8B8B92] font-mono-data">Past Window</span>
                  ) : (
                    <span className="text-xs text-[#8B8B92]">Select machine to reserve</span>
                  )}
                </div>

                {/* Machines Row for this slot */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {machines.map((machine) => {
                    const isOutOfService = machine.status === 'out_of_service';

                    const existingBooking = bookings.find(
                      (b) =>
                        b.date === selectedDate &&
                        b.slotId === slot.id &&
                        b.machineId === machine.id &&
                        b.status === 'active' &&
                        !isBookingPast(b)
                    );

                    const isBooked = Boolean(existingBooking);
                    const isBookedByMe = existingBooking?.studentId === currentUser?.uid;
                    const canBook = !isOutOfService && !isBooked && !isPastForToday;

                    return (
                      <div
                        key={machine.id}
                        onClick={() => {
                          if (!canBook) return;
                          if (activeStudentBooking) {
                            setShowActiveBookingNotice(true);
                            return;
                          }
                          setBookingConfirmationSlot({
                            slot,
                            machine,
                            dateStr: selectedDate,
                            dayLabel: selectedDayObj.label,
                          });
                        }}
                        className={`p-3.5 rounded-lg border flex flex-col justify-between transition-colors ${
                          isOutOfService
                            ? isDark
                              ? 'bg-[#0A0A0C] border-[#232327]/60 opacity-50 cursor-not-allowed'
                              : 'bg-[#FAFAFA] border-[#E4E4E7] opacity-50 cursor-not-allowed'
                            : isBookedByMe
                            ? isDark
                              ? 'bg-[#C08A3E]/15 border-[#C08A3E] text-[#F5F5F5]'
                              : 'bg-[#C08A3E]/10 border-[#C08A3E] text-[#111113]'
                            : isBooked
                            ? isDark
                              ? 'bg-[#0A0A0C] border-[#232327]/60 opacity-70 cursor-not-allowed'
                              : 'bg-[#FAFAFA] border-[#E4E4E7] opacity-70 cursor-not-allowed'
                            : isPastForToday
                            ? 'opacity-40 cursor-not-allowed border-[#232327]/30'
                            : isDark
                            ? 'bg-[#0A0A0C] border-[#232327] hover:border-[#C08A3E] cursor-pointer'
                            : 'bg-[#FAFAFA] hover:bg-white border-[#E4E4E7] hover:border-[#C08A3E] cursor-pointer'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="p-1.5 rounded-md bg-[#C08A3E]/10 text-[#C08A3E]">
                              <WashingMachine className="w-4 h-4" />
                            </span>

                            {isOutOfService ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono-data uppercase bg-[#232327] text-[#8B8B92]">
                                Service
                              </span>
                            ) : isBookedByMe ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-heading font-semibold uppercase bg-[#C08A3E] text-[#0A0A0C]">
                                Yours
                              </span>
                            ) : isBooked ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono-data uppercase bg-[#8B8B92]/20 text-[#8B8B92]">
                                Booked
                              </span>
                            ) : isPastForToday ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono-data uppercase bg-[#8B8B92]/20 text-[#8B8B92]">
                                Ended
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono-data uppercase border border-[#8B8B92]/40 text-[#8B8B92]">
                                Free
                              </span>
                            )}
                          </div>

                          <h4 className="font-heading font-semibold text-xs line-clamp-1">{machine.name}</h4>
                        </div>

                        {/* Status text or action button */}
                        <div className="mt-3 pt-2 border-t border-[#232327]/30 text-[11px]">
                          {isOutOfService ? (
                            <span className="text-[#8B8B92] flex items-center gap-1 font-mono-data">
                              <Ban className="w-3 h-3 text-[#8B8B92]" />
                              <span>Maintenance</span>
                            </span>
                          ) : isBookedByMe ? (
                            <span className="font-semibold text-[#C08A3E] flex items-center gap-1 font-mono-data">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Confirmed</span>
                            </span>
                          ) : isBooked ? (
                            <span className="text-[#8B8B92] flex items-center gap-1 font-mono-data truncate">
                              <span>Room {existingBooking?.studentRoom || 'Occupied'}</span>
                            </span>
                          ) : isPastForToday ? (
                            <span className="text-[#8B8B92] font-mono-data">Passed</span>
                          ) : (
                            <button
                              type="button"
                              className="w-full py-1.5 px-2 rounded-md bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-[11px] transition-colors cursor-pointer text-center"
                            >
                              Reserve
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation Modal */}
      {bookingConfirmationSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div
            className={`w-full max-w-md border rounded-2xl p-6 transition-colors shadow-xl ${
              isDark ? 'bg-[#131316] border-[#232327] text-[#F5F5F5]' : 'bg-white border-[#E4E4E7] text-[#111113]'
            }`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#232327]">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-[#C08A3E]/15 text-[#C08A3E]">
                  <WashingMachine className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-heading text-base font-semibold">Confirm Laundry Booking</h3>
                  <span className="text-xs text-[#8B8B92]">Campus Residence Policy</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBookingConfirmationSlot(null)}
                className="text-[#8B8B92] hover:text-[#F5F5F5]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {bookingSuccess ? (
              <SuccessFeedback
                title="Slot Reserved"
                message={`Booking for ${bookingConfirmationSlot.machine.name} on ${bookingConfirmationSlot.dateStr} confirmed.`}
              />
            ) : (
              <>
                <div className="py-4 space-y-3 text-xs">
                  <div
                    className={`p-3.5 rounded-xl border space-y-2 ${
                      isDark ? 'bg-[#0A0A0C] border-[#232327]' : 'bg-[#FAFAFA] border-[#E4E4E7]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[#8B8B92]">Machine:</span>
                      <span className="font-heading font-semibold text-sm text-[#C08A3E]">
                        {bookingConfirmationSlot.machine.name}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#8B8B92]">Date:</span>
                      <span className="font-mono-data font-semibold">
                        {bookingConfirmationSlot.dayLabel} ({bookingConfirmationSlot.dateStr})
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#8B8B92]">Time Slot:</span>
                      <span className="font-mono-data font-semibold">
                        {bookingConfirmationSlot.slot.timeRange} ({bookingConfirmationSlot.slot.label})
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#8B8B92]">Resident:</span>
                      <span className="font-mono-data">
                        Room {userProfile?.roomNumber || 'Unknown'} · {userProfile?.displayName || 'Student'}
                      </span>
                    </div>
                  </div>

                  {bookingError && (
                    <div className="p-3 rounded-lg border bg-red-600/10 border-red-500/30 text-red-500 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{bookingError}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#232327]">
                  <button
                    type="button"
                    onClick={() => setBookingConfirmationSlot(null)}
                    disabled={isBooking}
                    className="px-4 py-2 rounded-lg border border-[#232327] text-xs font-heading font-semibold text-[#8B8B92] hover:text-[#F5F5F5] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmBooking}
                    disabled={isBooking}
                    className="px-5 py-2 rounded-lg bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs transition-colors cursor-pointer flex items-center gap-2 shadow-xs"
                  >
                    {isBooking ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Reserving...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Confirm Slot</span>
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Max 1 Booking notice modal */}
      {showActiveBookingNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div
            className={`w-full max-w-sm border rounded-2xl p-6 transition-colors shadow-xl ${
              isDark ? 'bg-[#131316] border-[#232327] text-[#F5F5F5]' : 'bg-white border-[#E4E4E7] text-[#111113]'
            }`}
          >
            <div className="text-center space-y-3">
              <div className="w-10 h-10 rounded-full bg-[#C08A3E]/15 text-[#C08A3E] flex items-center justify-center mx-auto">
                <AlertCircle className="w-5 h-5" />
              </div>
              <h3 className="font-heading text-base font-semibold">Active Booking Limit Reached</h3>
              <p className="text-xs text-[#8B8B92] leading-relaxed">
                To keep machine access fair for all hostel residents, you may only hold <strong>1 active booking</strong> at a time. Please wait until your current reservation finishes or cancel it to reserve another slot.
              </p>
              <button
                type="button"
                onClick={() => setShowActiveBookingNotice(false)}
                className="w-full py-2 rounded-lg bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs cursor-pointer transition-colors"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
