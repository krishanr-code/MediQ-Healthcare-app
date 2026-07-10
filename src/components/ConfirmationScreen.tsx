/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle2, Calendar, Clock, MapPin, User, Heart, Shield, ArrowRight, Share2, Printer, AlertCircle } from 'lucide-react';

export const ConfirmationScreen: React.FC = () => {
  const { navParams, appointments, user, navigateTo } = useApp();
  const appointmentId = navParams.lastAppointmentId;

  const appointment = useMemo(() => {
    return appointments.find(a => a.id === appointmentId);
  }, [appointments, appointmentId]);

  // Construct a simulated scanning payload for the QR Code containing key medical files
  const qrPayload = useMemo(() => {
    if (!appointment || !user) return '';
    return JSON.stringify({
      system: 'MediQ Secure Check-In',
      appointmentId: appointment.id,
      tokenNumber: appointment.tokenNumber,
      hospital: appointment.hospitalName,
      doctor: appointment.doctorName,
      specialization: appointment.doctorSpecialization,
      patient: {
        name: user.name,
        dob: user.dob,
        bloodGroup: user.bloodGroup,
        allergies: user.allergies || 'None declared',
        conditions: user.conditions || 'None declared'
      },
      timeSlot: appointment.timeSlot,
      date: appointment.date
    }, null, 2);
  }, [appointment, user]);

  if (!appointment || !user) {
    return (
      <div className="p-8 text-center bg-white rounded-3xl border border-slate-100 shadow-sm" id="confirmation-invalid-state">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h3 className="text-base font-bold text-slate-800">Booking records missing</h3>
        <p className="text-xs text-slate-500 mt-1">Please go to home and schedule an appointment.</p>
        <button
          onClick={() => navigateTo('hospitals')}
          className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700 transition"
        >
          Back to List
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-6" id="confirmation-screen">
      {/* Succesful Hero Announcement */}
      <div className="text-center space-y-2 py-4" id="confirmation-hero">
        <div className="inline-flex p-3 bg-indigo-100/70 text-indigo-700 rounded-full mb-2">
          <CheckCircle2 className="w-8 h-8 text-indigo-600 animate-bounce" />
        </div>
        <h1 className="text-2xl font-black text-slate-800 tracking-tight">Appointment Confirmed!</h1>
        <p className="text-xs text-slate-500 max-w-sm mx-auto leading-normal">
          Your reservation is logged into the clinic ledger. Your live queue spot is activated.
        </p>
      </div>

      {/* Ticket Pass Container */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-lg overflow-hidden relative" id="ticket-pass-container">
        {/* Ticket Header Banner */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-indigo-400" />
            <span className="text-[10px] uppercase font-bold text-indigo-400 tracking-widest font-mono">Secure MediQ Pass</span>
          </div>
          <span className="text-xs text-slate-400 font-mono font-medium">ID: {appointment.id}</span>
        </div>

        {/* Boarding style content */}
        <div className="p-6 space-y-6">
          {/* Big Token Row */}
          <div className="flex justify-between items-center bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div>
              <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider font-mono">Queue Entry Token</span>
              <p className="text-3xl font-black text-slate-800 font-mono tracking-tight">{appointment.tokenNumber}</p>
            </div>
            <div className="text-right">
              <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider font-mono">AI Est. Waiting</span>
              <p className="text-sm font-black text-indigo-600 font-mono">~{appointment.estWaitTime} mins</p>
            </div>
          </div>

          {/* Ticket Body details */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-4 text-xs">
            <div className="space-y-1">
              <span className="text-[9.5px] uppercase font-bold text-slate-400 tracking-wider">Hospital Center</span>
              <p className="font-bold text-slate-800 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                {appointment.hospitalName}
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-[9.5px] uppercase font-bold text-slate-400 tracking-wider">Assigned Physician</span>
              <p className="font-bold text-slate-800 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                {appointment.doctorName}
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-[9.5px] uppercase font-bold text-slate-400 tracking-wider">Date & Time Slot</span>
              <p className="font-bold text-slate-800 flex items-center gap-1 font-mono">
                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                {appointment.date}
              </p>
              <p className="font-bold text-indigo-600 flex items-center gap-1 font-mono mt-0.5">
                <Clock className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                {appointment.timeSlot}
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-[9.5px] uppercase font-bold text-slate-400 tracking-wider">Specialty Dept.</span>
              <p className="font-bold text-slate-800 font-mono">
                {appointment.doctorSpecialization}
              </p>
            </div>
          </div>

          {/* Ticket Perforation Dividers */}
          <div className="relative py-2 flex items-center">
            <div className="absolute left-[-24px] w-6 h-6 rounded-full bg-slate-100 border border-slate-200/50 -translate-y-0 z-10" />
            <div className="w-full border-t-2 border-dashed border-slate-200" />
            <div className="absolute right-[-24px] w-6 h-6 rounded-full bg-slate-100 border border-slate-200/50 -translate-y-0 z-10" />
          </div>

          {/* Patient medical summary for scanning */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-5 items-center bg-slate-50/50 p-4 rounded-2xl border border-slate-100/60">
              {/* QR Code Container */}
              <div className="p-2.5 bg-white border border-slate-200 rounded-2xl shadow-sm shrink-0" id="qrcode-wrapper">
                <QRCodeSVG
                  value={qrPayload}
                  size={120}
                  level="M"
                  marginSize={1}
                />
              </div>

              {/* Patient Details */}
              <div className="space-y-2.5 flex-1 w-full text-xs">
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider block">Patient Credentials</span>
                  <span className="font-bold text-slate-800 text-sm">{user.name}</span>
                </div>
                
                <div className="grid grid-cols-2 gap-x-2 gap-y-1.5">
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-400 block">DOB / Gender</span>
                    <span className="font-semibold text-slate-700 font-mono">{user.dob} • {user.gender}</span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-400 block">Blood Type</span>
                    <span className="font-bold text-rose-600 font-mono flex items-center gap-0.5">
                      <Heart className="w-3 h-3 fill-current" />
                      {user.bloodGroup}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-[9px] uppercase font-bold text-slate-400 block">Known Allergies</span>
                    <span className="font-medium text-slate-600">{user.allergies || 'None Declared'}</span>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-[10px] text-slate-400 text-center font-medium max-w-xs mx-auto leading-normal">
              Scan this QR code at the clinic reception desk upon arrival for instant check-in & file synchronization.
            </p>
          </div>
        </div>

        {/* Ticket bottom interactions */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-around gap-2 text-xs font-semibold text-slate-600" id="ticket-action-bar">
          <button
            onClick={() => alert('Secure QR ticket link copied to clipboard. Share with doctors.')}
            className="flex items-center gap-1.5 hover:text-indigo-700 hover:bg-white px-3 py-1.5 rounded-lg transition cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-slate-400" /> Share Ticket
          </button>
          <div className="w-px h-4 bg-slate-200" />
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 hover:text-indigo-700 hover:bg-white px-3 py-1.5 rounded-lg transition cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-400" /> Print Pass
          </button>
        </div>
      </div>

      {/* Booking screen action */}
      <button
        onClick={() => navigateTo('queue-dashboard')}
        className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm py-3.5 px-4 rounded-2xl transition shadow-md flex items-center justify-center gap-2 cursor-pointer"
        id="btn-goto-queue-dashboard"
      >
        <span>Proceed to Live Queue Monitor</span>
        <ArrowRight className="w-4 h-4 text-indigo-400" />
      </button>
    </div>
  );
};
