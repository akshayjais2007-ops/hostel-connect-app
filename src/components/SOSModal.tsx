import React, { useState } from 'react';
import {
  AlertTriangle,
  X,
  PhoneCall,
  MapPin,
  CheckCircle2,
  ShieldAlert,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { createSOSAlert } from '../services/complaintService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { SOSLocation } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  hostelName?: string;
}

export const SOSModal: React.FC<Props> = ({ isOpen, onClose, hostelName = 'Horizon Hostel' }) => {
  const { userProfile, currentUser } = useAuth();
  const { isDark } = useTheme();

  const [emergencyType, setEmergencyType] = useState('Medical Emergency');
  const [details, setDetails] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [sentAlertInfo, setSentAlertInfo] = useState<{
    time: string;
    room: string;
    locationSummary: string;
  } | null>(null);
  const [locationStatus, setLocationStatus] = useState<string>('');

  if (!isOpen) return null;

  const emergencyCategories = [
    'Medical Emergency',
    'Fire / Spark Hazard',
    'Security Threat',
    'Immediate Assistance Required',
  ];

  const captureLocation = (): Promise<SOSLocation> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve({
          source: 'unavailable',
          address: 'Geolocation is not supported by your browser',
          timestamp: new Date().toISOString(),
        });
        return;
      }

      setLocationStatus('Requesting current location...');

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            source: 'gps',
            timestamp: new Date().toISOString(),
          });
        },
        (err) => {
          let reason = 'GPS access denied';
          if (err.code === err.POSITION_UNAVAILABLE) reason = 'GPS position unavailable';
          else if (err.code === err.TIMEOUT) reason = 'GPS request timed out';

          resolve({
            source: 'permission_denied',
            address: reason,
            timestamp: new Date().toISOString(),
          });
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
    });
  };

  const handleConfirmAndSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSending(true);

    const residentName = userProfile?.displayName || currentUser?.displayName || 'Resident';
    const room = userProfile?.roomNumber?.trim() || 'Room Not Specified';

    try {
      const loc = await captureLocation();

      await createSOSAlert({
        studentId: currentUser?.uid || 'student-user',
        studentName: residentName,
        studentEmail: currentUser?.email || '',
        studentPhone: userProfile?.phone || '',
        roomNumber: room,
        emergencyType,
        location: loc,
        notes: details.trim(),
      });

      let locationText = 'Room ' + room;
      if (loc.latitude && loc.longitude) {
        locationText = `GPS: ${loc.latitude.toFixed(5)}, ${loc.longitude.toFixed(5)} (±${Math.round(loc.accuracy || 0)}m)`;
      } else if (loc.address) {
        locationText = `Room ${room} (${loc.address})`;
      }

      setSentAlertInfo({
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        room,
        locationSummary: locationText,
      });

      setIsSent(true);
    } catch (err) {
      console.error('Failed to trigger emergency SOS:', err);
    } finally {
      setIsSending(false);
      setLocationStatus('');
    }
  };

  const handleResetAndClose = () => {
    setIsSent(false);
    setDetails('');
    setSentAlertInfo(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
      <div
        className={`w-full max-w-lg border-2 rounded-2xl p-6 shadow-2xl relative transition-colors ${
          isDark
            ? 'bg-[#131316] border-red-500 text-[#F5F5F5]'
            : 'bg-white border-red-500 text-[#111113]'
        }`}
      >
        {/* Header */}
        <div className={`flex items-center justify-between pb-4 border-b ${isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'}`}>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-red-600 text-white">
              <ShieldAlert className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <h2 className="text-xl font-heading font-semibold tracking-tight uppercase text-red-500">
                Emergency SOS Dispatch
              </h2>
              <p className="text-xs text-[#8B8B92]">
                {hostelName} · Security & Warden Signal
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetAndClose}
            className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
              isDark ? 'text-[#8B8B92] hover:text-[#F5F5F5]' : 'text-[#6B6B72] hover:text-[#111113]'
            }`}
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Confirmation State (After Sending) */}
        {isSent ? (
          <div className="py-5 space-y-4">
            <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-heading font-semibold text-emerald-500">
                  Emergency Alert Dispatched
                </h3>
                <p className="text-xs mt-1 text-[#8B8B92]">
                  Your distress signal has been transmitted in real time to the hostel warden, duty administrator, and security staff.
                </p>
              </div>
            </div>

            {/* Alert Details Summary */}
            <div
              className={`p-4 rounded-xl border text-xs space-y-2 ${
                isDark ? 'bg-[#0A0A0C] border-[#232327]' : 'bg-[#FAFAFA] border-[#E4E4E7]'
              }`}
            >
              <div className={`flex justify-between border-b pb-2 ${isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'}`}>
                <span className="text-[#8B8B92]">Resident:</span>
                <span className="font-semibold">{userProfile?.displayName || 'Resident'}</span>
              </div>
              <div className={`flex justify-between border-b pb-2 font-mono-data ${isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'}`}>
                <span className="text-[#8B8B92]">Room:</span>
                <span className="font-bold text-red-500">{sentAlertInfo?.room || '–'}</span>
              </div>
              <div className={`flex justify-between border-b pb-2 font-mono-data ${isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'}`}>
                <span className="text-[#8B8B92]">Location Sent:</span>
                <span className="font-medium text-right">{sentAlertInfo?.locationSummary}</span>
              </div>
              <div className="flex justify-between font-mono-data">
                <span className="text-[#8B8B92]">Dispatched At:</span>
                <span className="font-medium">{sentAlertInfo?.time}</span>
              </div>
            </div>

            {/* Direct Call Warden Section */}
            <div className="space-y-2 pt-1">
              <a
                href="tel:108"
                className="w-full py-3.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-heading font-semibold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer text-center"
              >
                <PhoneCall className="w-5 h-5 stroke-[2.2]" />
                <span>DIRECT CALL WARDEN NOW (108)</span>
              </a>

              <div className="grid grid-cols-2 gap-2 pt-1 font-mono-data">
                <a
                  href="tel:+919876543210"
                  className={`py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                    isDark
                      ? 'border-[#232327] bg-[#0A0A0C] text-[#F5F5F5] hover:border-[#8B8B92]'
                      : 'border-[#E4E4E7] bg-[#FAFAFA] text-[#111113] hover:border-[#8B8B92]'
                  }`}
                >
                  <PhoneCall className="w-3.5 h-3.5 text-[#8B8B92]" />
                  <span>Campus Security</span>
                </a>
                <a
                  href="tel:102"
                  className={`py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                    isDark
                      ? 'border-[#232327] bg-[#0A0A0C] text-[#F5F5F5] hover:border-[#8B8B92]'
                      : 'border-[#E4E4E7] bg-[#FAFAFA] text-[#111113] hover:border-[#8B8B92]'
                  }`}
                >
                  <PhoneCall className="w-3.5 h-3.5 text-red-500" />
                  <span>Ambulance (102)</span>
                </a>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={handleResetAndClose}
                className={`w-full py-2.5 rounded-lg text-xs font-heading font-semibold border cursor-pointer ${
                  isDark
                    ? 'border-[#232327] text-[#8B8B92] hover:text-[#F5F5F5]'
                    : 'border-[#E4E4E7] text-[#6B6B72] hover:text-[#111113]'
                }`}
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* Confirmation & Pre-Send Screen */
          <form onSubmit={handleConfirmAndSend} className="space-y-4 pt-4">
            {/* Warning Banner */}
            <div className="p-3.5 rounded-xl border border-red-500/40 bg-red-500/10 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-heading font-semibold text-red-500">
                  Trigger Hostel Emergency Beacon?
                </p>
                <p className="text-xs mt-1 leading-relaxed text-[#8B8B92]">
                  Transmits an immediate priority signal with your room number and coordinates directly to security and warden consoles.
                </p>
              </div>
            </div>

            {/* Resident & Room Summary */}
            <div
              className={`p-3.5 rounded-xl border text-xs flex items-center justify-between ${
                isDark ? 'bg-[#0A0A0C] border-[#232327]' : 'bg-[#FAFAFA] border-[#E4E4E7]'
              }`}
            >
              <div>
                <span className="text-[#8B8B92] block text-[11px]">Resident</span>
                <span className="font-semibold text-sm">
                  {userProfile?.displayName || 'Resident'}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[#8B8B92] block text-[11px]">Assigned Room</span>
                <span className="font-heading font-semibold text-sm text-red-500 font-mono-data">
                  ROOM {userProfile?.roomNumber || '–'}
                </span>
              </div>
            </div>

            {/* Emergency Type Selection */}
            <div>
              <label className="block text-xs font-heading font-semibold uppercase tracking-wider mb-2 text-[#8B8B92]">
                Nature of Emergency
              </label>
              <div className="grid grid-cols-2 gap-2">
                {emergencyCategories.map((cat) => {
                  const isSelected = emergencyType === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setEmergencyType(cat)}
                      className={`p-2.5 rounded-xl border text-left text-xs font-heading font-semibold transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-red-500 bg-red-600 text-white'
                          : isDark
                          ? 'bg-[#0A0A0C] border-[#232327] text-[#8B8B92] hover:text-[#F5F5F5]'
                          : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#6B6B72] hover:text-[#111113]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Details */}
            <div>
              <label className="block text-xs font-heading font-semibold mb-1.5 text-[#8B8B92]">
                Additional Details (Optional)
              </label>
              <textarea
                rows={2}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Specific room location, nature of injury, or hazard..."
                className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-red-500 resize-none ${
                  isDark
                    ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5] placeholder-[#8B8B92]'
                    : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113] placeholder-[#8B8B92]'
                }`}
              />
            </div>

            {/* Location Notice */}
            <div className="flex items-center gap-2 text-xs px-1 text-[#8B8B92] font-mono-data text-[11px]">
              <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
              <span>
                {locationStatus || 'Device coordinates requested on transmission'}
              </span>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={handleResetAndClose}
                disabled={isSending}
                className={`flex-1 py-2.5 rounded-xl text-xs font-heading font-semibold border cursor-pointer ${
                  isDark
                    ? 'border-[#232327] text-[#8B8B92] hover:text-[#F5F5F5]'
                    : 'border-[#E4E4E7] text-[#6B6B72] hover:text-[#111113]'
                }`}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSending}
                className="flex-2 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-heading font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg disabled:opacity-50 cursor-pointer transition-colors"
              >
                {isSending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Transmitting SOS...</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-4 h-4 stroke-[2.2]" />
                    <span>Confirm & Send Alert</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
