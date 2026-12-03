import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  ShieldAlert,
  CheckCircle2,
  Clock,
  PhoneCall,
  MapPin,
  ExternalLink,
  Volume2,
  VolumeX,
  Check,
  Radio,
} from 'lucide-react';
import { useActiveSOSAlerts } from '../hooks/useActiveSOSAlerts';
import { updateSOSAlertStatus } from '../services/complaintService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigation } from '../context/NavigationContext';
import { SOSAlertStatus } from '../types';
import { AnimatedCounter } from './AnimatedCounter';

export const AdminAlertsView: React.FC = () => {
  const { userProfile, currentUser } = useAuth();
  const { isDark } = useTheme();
  const { setPrimaryAction } = useNavigation();
  const {
    alerts,
    activeAlerts,
    acknowledgedAlerts,
    resolvedAlerts,
    activeCount,
    audioEnabled,
    setAudioEnabled,
    playEmergencyBeep,
  } = useActiveSOSAlerts();

  const [statusFilter, setStatusFilter] = useState<'All' | SOSAlertStatus>('All');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Contextual primary action for top bar
  useEffect(() => {
    setPrimaryAction({
      label: audioEnabled ? 'Mute Siren' : 'Enable Siren',
      icon: audioEnabled ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />,
      onClick: () => setAudioEnabled(!audioEnabled),
    });
    return () => setPrimaryAction(null);
  }, [audioEnabled, setAudioEnabled, setPrimaryAction]);

  const adminName = userProfile?.displayName || currentUser?.displayName || 'Hostel Warden';

  const handleUpdateStatus = async (alertId: string, newStatus: SOSAlertStatus) => {
    setUpdatingId(alertId);
    try {
      await updateSOSAlertStatus(alertId, newStatus, adminName);
    } catch (err) {
      console.error('Failed to update alert status:', err);
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredAlerts = alerts.filter((alert) => {
    if (statusFilter === 'All') return true;
    return alert.status === statusFilter;
  });

  const formatTimestamp = (isoString?: string) => {
    if (!isoString) return 'Just now';
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="space-y-6">
      {/* High-Visibility Emergency Alarm Banner if active alerts exist */}
      {activeCount > 0 && (
        <div
          role="alert"
          className="p-4 sm:p-5 rounded-2xl border-2 border-red-500 animate-serious-sos text-red-500 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg"
        >
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="p-3 rounded-xl bg-red-600 text-white shrink-0">
              <Radio className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-heading font-semibold uppercase tracking-wider bg-red-600 text-white">
                  URGENT ACTION REQUIRED
                </span>
                <span className="text-xs font-mono-data opacity-80">Live SOS Beacon</span>
              </div>
              <h2 className="text-lg sm:text-xl font-heading font-semibold tracking-tight mt-0.5 text-red-500">
                <AnimatedCounter value={activeCount} /> Active Emergency {activeCount === 1 ? 'Alert' : 'Alerts'} Awaiting Dispatch
              </h2>
              <p className="text-xs mt-0.5 opacity-90">
                Distress beacon active. Dispatch security and duty floor staff immediately.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setAudioEnabled(!audioEnabled);
                if (!audioEnabled) {
                  playEmergencyBeep();
                }
              }}
              className={`px-3 py-2 rounded-lg text-xs font-heading font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer ${
                audioEnabled
                  ? 'border-red-500 bg-red-600 text-white hover:bg-red-700'
                  : isDark
                  ? 'border-[#232327] bg-[#131316] text-[#8B8B92] hover:text-[#F5F5F5]'
                  : 'border-[#E4E4E7] bg-white text-[#6B6B72] hover:text-[#111113]'
              }`}
            >
              {audioEnabled ? (
                <>
                  <Volume2 className="w-4 h-4" />
                  <span>Siren Active</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4" />
                  <span>Siren Muted</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Header Row: Title + Small Inline Stat Chips */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 pb-4 border-b ${
          isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
        }`}
      >
        <div>
          <div className="text-xs text-[#8B8B92] mb-1">
            Hostel Safety Console · Real-Time Distress Monitoring
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <h1
              className={`text-xl sm:text-2xl font-heading font-semibold tracking-tight ${
                isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
              }`}
            >
              Emergency & SOS Alerts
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
                <span className="w-1.5 h-1.5 rounded-full bg-[#8B8B92]" />
                Total: <strong className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}><AnimatedCounter value={alerts.length} /></strong>
              </span>

              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono-data border border-red-500/30 bg-red-500/10 text-red-500"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
                Active: <strong><AnimatedCounter value={activeAlerts.length} /></strong>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono-data border ${
                  isDark
                    ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
                    : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#C08A3E]" />
                Ack: <strong className="text-[#C08A3E]"><AnimatedCounter value={acknowledgedAlerts.length} /></strong>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono-data border ${
                  isDark
                    ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
                    : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Resolved: <strong className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}><AnimatedCounter value={resolvedAlerts.length} /></strong>
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setAudioEnabled(!audioEnabled);
            if (!audioEnabled) playEmergencyBeep();
          }}
          className={`px-3.5 py-1.5 rounded-lg border text-xs font-heading font-semibold flex items-center gap-2 cursor-pointer transition-colors shadow-xs ${
            audioEnabled
              ? 'border-red-500/50 bg-red-500/15 text-red-500'
              : isDark
              ? 'border-[#232327] bg-[#131316] text-[#8B8B92] hover:text-[#F5F5F5]'
              : 'border-[#E4E4E7] bg-white text-[#6B6B72] hover:text-[#111113]'
          }`}
        >
          {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          <span>{audioEnabled ? 'Siren On' : 'Siren Muted'}</span>
        </button>
      </div>

      {/* Status Filter Tabs (Underline / Clean text style) */}
      <div className="flex items-center gap-5 sm:gap-6 border-b overflow-x-auto pb-1">
        {(['All', 'Active', 'Acknowledged', 'Resolved'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`text-xs font-heading font-semibold transition-colors cursor-pointer whitespace-nowrap pb-1 border-b ${
              statusFilter === st
                ? st === 'Active'
                  ? 'text-red-500 border-red-500'
                  : 'text-[#C08A3E] border-[#C08A3E]'
                : isDark
                ? 'border-transparent text-[#8B8B92] hover:text-[#F5F5F5]'
                : 'border-transparent text-[#6B6B72] hover:text-[#111113]'
            }`}
          >
            {st === 'All' && `All Incidents (${alerts.length})`}
            {st === 'Active' && `Active SOS (${activeAlerts.length})`}
            {st === 'Acknowledged' && `Acknowledged (${acknowledgedAlerts.length})`}
            {st === 'Resolved' && `Resolved (${resolvedAlerts.length})`}
          </button>
        ))}
      </div>

      {/* Alerts Feed */}
      {filteredAlerts.length === 0 ? (
        <div
          className={`p-10 text-center rounded-2xl border ${
            isDark ? 'bg-[#131316] border-[#232327] text-[#8B8B92]' : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
          }`}
        >
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
          <h3 className={`text-sm font-heading font-semibold ${isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}`}>
            No {statusFilter === 'All' ? 'Emergency' : statusFilter} Incidents
          </h3>
          <p className="text-xs mt-1 max-w-sm mx-auto">
            {statusFilter === 'Active'
              ? 'All emergency distress beacons are currently resolved or acknowledged.'
              : 'No records matching the selected status filter.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAlerts.map((alert) => {
            const isActive = alert.status === 'Active';
            const isAcknowledged = alert.status === 'Acknowledged';
            const isResolved = alert.status === 'Resolved';
            const hasGPS = alert.location?.latitude && alert.location?.longitude;

            const isRecent = Date.now() - new Date(alert.createdAt).getTime() < 8000;

            return (
              <motion.div
                key={alert.id}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={`p-5 rounded-2xl border transition-all ${
                  isActive
                    ? 'animate-serious-sos border-red-500 shadow-md'
                    : isAcknowledged
                    ? 'border-[#C08A3E]/50 bg-[#C08A3E]/5'
                    : isDark
                    ? 'border-[#232327] bg-[#131316]'
                    : 'border-[#E4E4E7] bg-white'
                } ${isRecent && !isActive ? 'animate-highlight-flash' : ''}`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  {/* Left Column: Student Details & Emergency Type */}
                  <div className="space-y-3 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Status Badge */}
                      <span
                        className={`px-2.5 py-0.5 rounded text-xs font-heading font-semibold uppercase tracking-wider flex items-center gap-1.5 ${
                          isActive
                            ? 'bg-red-600 text-white'
                            : isAcknowledged
                            ? 'bg-[#C08A3E] text-[#0A0A0C]'
                            : isDark
                            ? 'border border-[#232327] text-[#8B8B92]'
                            : 'border border-[#E4E4E7] text-[#6B6B72]'
                        }`}
                      >
                        {isActive && <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />}
                        {alert.status}
                      </span>

                      {/* Room Number - High Contrast */}
                      <span className={`px-2.5 py-0.5 rounded text-xs font-mono-data font-bold border ${
                        isDark ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5]' : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113]'
                      }`}>
                        ROOM {alert.roomNumber}
                      </span>

                      {/* Emergency Category */}
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-heading font-semibold border ${
                          isActive
                            ? 'border-red-500/40 text-red-500 bg-red-500/10'
                            : isDark
                            ? 'border-[#232327] text-[#8B8B92]'
                            : 'border-[#E4E4E7] text-[#6B6B72]'
                        }`}
                      >
                        {alert.emergencyType || 'Emergency'}
                      </span>
                    </div>

                    {/* Resident Info & Timestamp */}
                    <div>
                      <h3 className={`text-base font-heading font-semibold tracking-tight ${isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}`}>
                        {alert.studentName}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#8B8B92] mt-1 font-mono-data">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#8B8B92]" />
                          <span>Reported: {formatTimestamp(alert.createdAt)}</span>
                        </span>
                        {alert.studentPhone && (
                          <a
                            href={`tel:${alert.studentPhone}`}
                            className="flex items-center gap-1 text-[#C08A3E] hover:underline"
                          >
                            <PhoneCall className="w-3.5 h-3.5" />
                            <span>{alert.studentPhone}</span>
                          </a>
                        )}
                        {alert.studentEmail && (
                          <span className="opacity-75">{alert.studentEmail}</span>
                        )}
                      </div>
                    </div>

                    {/* Situation Notes */}
                    {alert.notes && (
                      <div
                        className={`p-3 rounded-xl border text-xs leading-relaxed ${
                          isDark
                            ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5]'
                            : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113]'
                        }`}
                      >
                        <span className="font-heading font-semibold text-[#8B8B92] block mb-0.5 text-[10px] uppercase tracking-wider">
                          Situation Notes
                        </span>
                        {alert.notes}
                      </div>
                    )}

                    {/* Location Information & Google Maps Link */}
                    <div
                      className={`p-3 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                        isDark ? 'bg-[#0A0A0C] border-[#232327]' : 'bg-[#FAFAFA] border-[#E4E4E7]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-red-500 shrink-0" />
                        <div>
                          <span className={`font-semibold block font-mono-data ${isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}`}>
                            {hasGPS
                              ? `GPS: ${alert.location?.latitude?.toFixed(5)}, ${alert.location?.longitude?.toFixed(5)}`
                              : `Assigned Room: ${alert.roomNumber}`}
                          </span>
                          <span className="text-[11px] text-[#8B8B92]">
                            {hasGPS
                              ? `Accuracy: ±${Math.round(alert.location?.accuracy || 0)}m`
                              : alert.location?.address || 'Device GPS was unavailable or denied'}
                          </span>
                        </div>
                      </div>

                      {hasGPS && (
                        <a
                          href={`https://www.google.com/maps?q=${alert.location?.latitude},${alert.location?.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`px-3 py-1.5 rounded-lg border text-xs font-heading font-semibold flex items-center justify-center gap-1.5 shrink-0 ${
                            isDark
                              ? 'border-[#232327] text-[#8B8B92] hover:text-[#F5F5F5]'
                              : 'border-[#E4E4E7] text-[#6B6B72] hover:text-[#111113]'
                          }`}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Google Maps</span>
                        </a>
                      )}
                    </div>

                    {/* Timeline Log */}
                    {(alert.acknowledgedBy || alert.resolvedBy) && (
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#8B8B92] pt-1 font-mono-data">
                        {alert.acknowledgedBy && (
                          <span className="flex items-center gap-1 text-[#C08A3E]">
                            <Check className="w-3 h-3" />
                            <span>Acknowledged by {alert.acknowledgedBy} at {formatTimestamp(alert.acknowledgedAt)}</span>
                          </span>
                        )}
                        {alert.resolvedBy && (
                          <span className="flex items-center gap-1 text-emerald-500">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Resolved by {alert.resolvedBy} at {formatTimestamp(alert.resolvedAt)}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Right Column: Actions */}
                  <div className={`flex flex-row lg:flex-col items-center lg:items-stretch gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 ${
                    isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
                  }`}>
                    {alert.studentPhone && (
                      <a
                        href={`tel:${alert.studentPhone}`}
                        className={`py-2 px-3.5 rounded-lg border text-xs font-heading font-semibold flex items-center justify-center gap-1.5 ${
                          isDark
                            ? 'border-[#232327] text-[#8B8B92] hover:text-[#F5F5F5]'
                            : 'border-[#E4E4E7] text-[#6B6B72] hover:text-[#111113]'
                        }`}
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>Call Student</span>
                      </a>
                    )}

                    {isActive && (
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(alert.id, 'Acknowledged')}
                        disabled={updatingId === alert.id}
                        className="py-2 px-4 rounded-lg bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Check className="w-4 h-4 stroke-[2.5]" />
                        <span>Acknowledge</span>
                      </button>
                    )}

                    {!isResolved && (
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(alert.id, 'Resolved')}
                        disabled={updatingId === alert.id}
                        className={`py-2 px-4 rounded-lg border text-xs font-heading font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                          isDark
                            ? 'bg-[#131316] border-[#232327] text-[#F5F5F5] hover:bg-[#232327]'
                            : 'bg-white border-[#E4E4E7] text-[#111113] hover:bg-zinc-100'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Mark Resolved</span>
                      </button>
                    )}

                    {isResolved && (
                      <span className="py-1.5 px-3 rounded-lg border border-emerald-500/30 text-emerald-500 text-xs font-mono-data flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Case Closed</span>
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};
