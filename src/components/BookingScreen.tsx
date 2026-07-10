/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { ArrowLeft, Star, Phone, Clock, Calendar, Check, AlertCircle, HelpCircle } from 'lucide-react';

export const BookingScreen: React.FC = () => {
  const { navParams, doctors, hospitals, createBooking, navigateTo } = useApp();
  const hospitalId = navParams.selectedHospitalId;
  const doctorId = navParams.selectedDoctorId;

  const hospital = useMemo(() => {
    return hospitals.find(h => h.id === hospitalId);
  }, [hospitals, hospitalId]);

  const doctor = useMemo(() => {
    return doctors.find(d => d.id === doctorId);
  }, [doctors, doctorId]);

  // Generate the next 5 working days starting today or tomorrow
  const availableDates = useMemo(() => {
    const dates = [];
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    let current = new Date();
    // If today is late evening, start from tomorrow
    if (current.getHours() >= 17) {
      current.setDate(current.getDate() + 1);
    }

    let count = 0;
    while (count < 5) {
      const dayOfWeek = current.getDay();
      // Skip Sundays for clinic operations
      if (dayOfWeek !== 0) {
        dates.push({
          fullDate: current.toISOString().split('T')[0],
          dayName: days[dayOfWeek],
          dayOfMonth: current.getDate(),
          monthName: months[current.getMonth()],
          year: current.getFullYear()
        });
        count++;
      }
      current.setDate(current.getDate() + 1);
    }
    return dates;
  }, []);

  const [selectedDate, setSelectedDate] = useState(availableDates[0].fullDate);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string | null>(null);

  // Systematically generate 15-minute slots between 9 AM and 5 PM
  const timeSlots = useMemo(() => {
    const slots = [];
    const startTime = 9; // 9 AM
    const endTime = 17;  // 5 PM (17:00)

    for (let hour = startTime; hour < endTime; hour++) {
      // Skip lunch hour 12:00 PM to 1:00 PM
      if (hour === 12) continue;

      for (let min = 0; min < 60; min += 15) {
        const hour12 = hour > 12 ? hour - 12 : hour;
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const displayMin = min === 0 ? '00' : min.toString();
        const slotString = `${hour12}:${displayMin} ${ampm}`;

        // Determinisitically mock already booked slots so they differ by doctor/date
        const seed = (doctor?.id || '') + selectedDate + slotString;
        let hashCode = 0;
        for (let i = 0; i < seed.length; i++) {
          hashCode = seed.charCodeAt(i) + ((hashCode << 5) - hashCode);
        }
        // Roughly 40% slots are disabled/booked
        const isBooked = Math.abs(hashCode % 10) < 4;

        slots.push({
          time: slotString,
          isBooked
        });
      }
    }
    return slots;
  }, [doctor, selectedDate]);

  const [isPriority, setIsPriority] = useState(false);
  const [priorityReason, setPriorityReason] = useState('Severe breathing difficulty / acute respiratory distress');

  const handleConfirmClick = () => {
    if (!selectedTimeSlot || !hospitalId || !doctorId) return;
    createBooking(hospitalId, doctorId, selectedDate, selectedTimeSlot, doctor?.estWaitTime || 30, isPriority, isPriority ? priorityReason : undefined);
  };

  if (!hospital || !doctor) {
    return (
      <div className="p-8 text-center bg-white rounded-3xl border border-slate-100 shadow-sm" id="booking-invalid-state">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h3 className="text-base font-bold text-slate-800">Doctor profile not found</h3>
        <p className="text-xs text-slate-500 mt-1">Please return to the listings and select a physician.</p>
        <button
          onClick={() => navigateTo('hospitals')}
          className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700 transition"
        >
          Back to List
        </button>
      </div>
    );
  }

  const selectedDateObject = availableDates.find(d => d.fullDate === selectedDate);

  return (
    <div className="space-y-6" id="booking-flow-screen">
      {/* Return Navigation */}
      <button
        id="btn-back-to-doctors"
        onClick={() => navigateTo('doctors', { selectedHospitalId: hospitalId, selectedSpecialization: doctor.specialization })}
        className="flex items-center gap-1.5 text-slate-500 hover:text-indigo-700 font-semibold text-xs cursor-pointer bg-white py-1.5 px-3 rounded-xl border border-slate-100 shadow-sm"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Specialists
      </button>

      {/* Doctor Summary Block */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6" id="booking-doctor-profile">
        <div className="flex flex-col sm:flex-row justify-between gap-4">
          <div className="flex gap-4 items-start">
            <div className="h-14 w-14 rounded-2xl bg-slate-50 border border-slate-200/60 text-slate-600 flex items-center justify-center font-mono font-bold text-sm shrink-0">
              {doctor.name.split(' ').slice(1).map(n => n[0]).join('')}
            </div>
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-indigo-600 bg-indigo-50 border border-indigo-100/50 px-2 py-0.5 rounded-lg">
                {doctor.specialization}
              </span>
              <h2 className="text-lg font-black text-slate-800 leading-tight">{doctor.name}</h2>
              <p className="text-xs text-slate-500 font-medium">{doctor.qualification}</p>
            </div>
          </div>

          <div className="flex items-center gap-4 sm:border-l sm:border-slate-100 sm:pl-6">
            <div className="text-center">
              <div className="flex items-center gap-0.5 text-amber-500 font-mono font-bold text-sm">
                <Star className="w-4 h-4 fill-current" />
                {doctor.rating}
              </div>
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block mt-0.5">Rating</span>
            </div>
            <div className="text-center">
              <p className="text-sm font-black text-slate-800 font-mono">+{doctor.experience} yrs</p>
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block mt-0.5">Experience</span>
            </div>
          </div>
        </div>

        {/* Live Wait Time Indicator Callout */}
        <div className="mt-6 p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100/30 flex items-center justify-between gap-4" id="ai-estimated-wait-banner">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-100/70 text-indigo-800 rounded-xl">
              <Clock className="w-5 h-5 text-indigo-600 animate-pulse" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-700">AI-Estimated Queue Wait Time</p>
              <p className="text-[11px] text-slate-400">Dynamic wait calculated by current in-clinic consult volume</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-2xl font-black text-indigo-700 font-mono">~{doctor.estWaitTime}</span>
            <span className="text-xs font-bold text-indigo-600 font-mono"> mins</span>
          </div>
        </div>
      </div>

      {/* Booking Date & Slot Picker Card */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-6" id="booking-picker-card">
        {/* Date Selector */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-indigo-600" />
              1. Choose Date
            </h3>
            <span className="text-xs font-semibold text-slate-400">Sunday Closed</span>
          </div>
          
          <div className="grid grid-cols-5 gap-2.5" id="date-cards-grid">
            {availableDates.map(date => {
              const isSelected = selectedDate === date.fullDate;
              return (
                <button
                  key={date.fullDate}
                  onClick={() => {
                    setSelectedDate(date.fullDate);
                    setSelectedTimeSlot(null); // reset selected slot when changing date
                  }}
                  className={`p-3 rounded-2xl border text-center transition-all duration-200 cursor-pointer flex flex-col items-center justify-center ${
                    isSelected
                      ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-600/15'
                      : 'bg-slate-50/50 border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700'
                  }`}
                  id={`date-card-${date.fullDate}`}
                >
                  <span className={`text-[10px] uppercase font-bold tracking-wider ${isSelected ? 'text-indigo-100' : 'text-slate-400'}`}>
                    {date.dayName}
                  </span>
                  <span className="text-lg font-black font-mono leading-tight mt-1">{date.dayOfMonth}</span>
                  <span className={`text-[9px] uppercase font-medium mt-0.5 ${isSelected ? 'text-indigo-100' : 'text-slate-400'}`}>
                    {date.monthName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Time Slot Picker */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-indigo-600" />
              2. Select Appointment Slot
            </h3>
            <div className="flex items-center gap-3 text-[10.5px] font-semibold text-slate-400">
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded bg-slate-100 border border-slate-200" /> Available
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded bg-slate-100/70 border border-slate-200/40 opacity-40 line-through" /> Booked
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-52 overflow-y-auto pr-1" id="time-slots-grid">
            {timeSlots.map(slot => {
              const isSelected = selectedTimeSlot === slot.time;
              if (slot.isBooked) {
                return (
                  <button
                    key={slot.time}
                    disabled
                    className="p-2.5 rounded-xl border border-slate-200/40 bg-slate-100/40 text-slate-400 text-xs font-bold font-mono opacity-40 line-through cursor-not-allowed flex items-center justify-center"
                  >
                    {slot.time}
                  </button>
                );
              }

              return (
                <button
                  key={slot.time}
                  onClick={() => setSelectedTimeSlot(slot.time)}
                  className={`p-2.5 rounded-xl border text-xs font-bold font-mono transition-all duration-150 cursor-pointer flex items-center justify-center ${
                    isSelected
                      ? 'bg-indigo-50 border-indigo-500 text-indigo-800 ring-2 ring-indigo-500/20'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                  id={`slot-button-${slot.time}`}
                >
                  {slot.time}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Step 3: Priority Case Classification */}
      <div className={`rounded-3xl border p-6 transition-all duration-300 ${
        isPriority 
          ? 'bg-rose-50/40 border-rose-200 shadow-md shadow-rose-100/30' 
          : 'bg-white border-slate-100 shadow-sm'
      }`} id="booking-priority-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <AlertCircle className={`w-4 h-4 ${isPriority ? 'text-rose-600 animate-pulse' : 'text-indigo-600'}`} />
              3. Priority Case Classification (Optional)
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Flag this appointment as an emergency/urgent case to jump to the front of the waiting queue.
            </p>
          </div>
          <div className="flex items-center shrink-0">
            <label className="relative inline-flex items-center cursor-pointer" id="priority-toggle-label">
              <input 
                type="checkbox" 
                checked={isPriority} 
                onChange={(e) => setIsPriority(e.target.checked)}
                className="sr-only peer" 
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:width-5 after:w-5 after:transition-all peer-checked:bg-rose-600"></div>
              <span className="ml-3 text-xs font-bold text-slate-700">
                {isPriority ? 'Emergency Active' : 'Off'}
              </span>
            </label>
          </div>
        </div>

        {isPriority && (
          <div className="mt-4 pt-4 border-t border-rose-100 space-y-4 animate-fade-in" id="priority-reason-panel">
            <div className="bg-rose-50 border border-rose-100 rounded-2xl p-4 text-xs text-rose-800 leading-relaxed">
              <strong className="block font-bold mb-1">⚠️ Medical Priority Warning:</strong>
              This will request immediate reordering in the live queue ahead of currently waiting standard patients. Please choose a qualifying medical symptom category below. False claims of medical emergencies may result in administrative review.
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">
                Select Medical Reason / Symptom Category:
              </label>
              <select
                value={priorityReason}
                onChange={(e) => setPriorityReason(e.target.value)}
                className="w-full bg-white border border-rose-200 text-slate-800 text-xs font-semibold py-3 px-4 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                id="select-priority-reason"
              >
                <option value="Severe breathing difficulty / acute respiratory distress">Severe breathing difficulty / respiratory distress</option>
                <option value="Chest pain / potential cardiac emergency">Chest pain / potential cardiac emergency</option>
                <option value="Heavy bleeding / acute trauma / severe injury">Heavy bleeding / acute trauma / severe injury</option>
                <option value="Anaphylaxis / severe allergic reaction">Anaphylaxis / severe allergic reaction</option>
                <option value="High fever with convulsions / pediatric emergency">High fever with convulsions / pediatric emergency</option>
                <option value="Acute, intolerable abdominal pain">Acute, intolerable abdominal pain</option>
                <option value="Other critical or urgent medical concern">Other critical / urgent medical concern</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Booking Confirmation Sticky Drawer */}
      {selectedTimeSlot && selectedDateObject && (
        <div
          id="booking-summary-banner"
          className="bg-slate-900 text-white rounded-3xl p-6 border border-slate-800 shadow-xl flex flex-col md:flex-row justify-between items-center gap-6"
        >
          <div className="space-y-1.5 text-center md:text-left">
            <span className="text-[9px] uppercase font-bold text-indigo-400 tracking-widest font-mono">Selected Appointment</span>
            <h3 className="text-base font-bold text-white">
              {doctor.name} at {hospital.name}
            </h3>
            <p className="text-xs text-slate-300 flex items-center justify-center md:justify-start gap-1 font-mono font-medium">
              <Calendar className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              {selectedDateObject.dayName}, {selectedDateObject.monthName} {selectedDateObject.dayOfMonth}, {selectedDateObject.year}
              <span className="text-slate-600 mx-1">•</span>
              <Clock className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              {selectedTimeSlot}
            </p>
          </div>

          <div className="flex items-center gap-4 w-full md:w-auto">
            <div className="text-right shrink-0 hidden sm:block">
              <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">Estimated Wait</span>
              {isPriority ? (
                <span className="text-sm font-black text-rose-400 font-mono flex items-center justify-end gap-1">
                  <span className="inline-block h-2 w-2 rounded-full bg-rose-500 animate-ping" />
                  ~15 mins (Priority)
                </span>
              ) : (
                <span className="text-sm font-black text-indigo-400 font-mono">~{doctor.estWaitTime} mins</span>
              )}
            </div>
            
            <button
              onClick={handleConfirmClick}
              className={`flex-1 md:flex-none font-black text-sm py-3 px-6 rounded-xl transition-all duration-200 cursor-pointer shadow-lg flex items-center justify-center gap-2 ${
                isPriority
                  ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20'
              }`}
              id="btn-confirm-booking"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              {isPriority ? 'Confirm Priority Booking' : 'Confirm Booking'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
