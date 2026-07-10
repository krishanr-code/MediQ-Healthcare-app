/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { ArrowLeft, Star, Phone, Clock, Calendar, Users, ChevronRight, GraduationCap, Sparkles, AlertCircle } from 'lucide-react';

export const DoctorsScreen: React.FC = () => {
  const { navParams, doctors, hospitals, navigateTo } = useApp();
  const hospitalId = navParams.selectedHospitalId;
  const spec = navParams.selectedSpecialization;

  const hospital = useMemo(() => {
    return hospitals.find(h => h.id === hospitalId);
  }, [hospitals, hospitalId]);

  const filteredDoctors = useMemo(() => {
    return doctors.filter(d => d.hospitalId === hospitalId && d.specialization === spec);
  }, [doctors, hospitalId, spec]);

  const handleDoctorClick = (docId: string) => {
    navigateTo('booking', { selectedDoctorId: docId });
  };

  if (!hospital || !spec) {
    return (
      <div className="p-8 text-center bg-white rounded-3xl border border-slate-100 shadow-sm" id="doctors-invalid-state">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h3 className="text-base font-bold text-slate-800">Invalid Navigation Parameters</h3>
        <p className="text-xs text-slate-500 mt-1">Please go back to the hospital listings.</p>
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
    <div className="space-y-6" id="doctors-list-screen">
      {/* Return Navigation */}
      <button
        id="btn-back-to-hospital-detail"
        onClick={() => navigateTo('hospital-detail', { selectedHospitalId: hospitalId })}
        className="flex items-center gap-1.5 text-slate-500 hover:text-indigo-700 font-semibold text-xs cursor-pointer bg-white py-1.5 px-3 rounded-xl border border-slate-100 shadow-sm"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Departments at {hospital.name}
      </button>

      {/* Specialty Banner */}
      <div className="bg-gradient-to-r from-indigo-600 to-slate-900 text-white p-6 rounded-3xl shadow-sm relative overflow-hidden" id="specialty-banner">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]" />
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-indigo-300 tracking-widest font-mono">Department Select</span>
            <h1 className="text-xl font-black tracking-tight">{spec} Department</h1>
            <p className="text-xs text-indigo-100">{hospital.name} • Live queue monitors available</p>
          </div>
          <div className="text-xs font-semibold bg-indigo-600/50 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-indigo-400/20 flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-indigo-300" />
            <span>Operational Hours: 9:00 AM - 5:00 PM</span>
          </div>
        </div>
      </div>

      {/* Doctor Listings Title */}
      <div className="space-y-4" id="doctors-listing-container">
        <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider px-1">
          Available Specialists ({filteredDoctors.length})
        </h2>

        {filteredDoctors.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center" id="empty-doctors">
            <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-600">No doctors listed under {spec} at this medical center.</p>
            <p className="text-xs text-slate-400 mt-1">Please try another specialization department or check general hours.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4" id="doctors-list">
            {filteredDoctors.map(doc => {
              // Highlighting lowest wait time
              const isBestChoice = doc.estWaitTime <= 20;

              return (
                <div
                  key={doc.id}
                  onClick={() => handleDoctorClick(doc.id)}
                  className="bg-white hover:bg-slate-50/40 rounded-3xl border border-slate-100 p-5 shadow-sm hover:shadow-md hover:border-indigo-100 transition-all duration-300 cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden"
                  id={`doctor-card-${doc.id}`}
                >
                  {isBestChoice && (
                    <div className="absolute top-0 right-0 bg-indigo-600 text-white font-mono text-[9px] font-bold px-3 py-1 rounded-bl-xl uppercase tracking-widest flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-indigo-100 animate-pulse" />
                      Lowest Wait
                    </div>
                  )}

                  <div className="flex-1 flex gap-4 items-start">
                    {/* Doctor Avatar / Monogram */}
                    <div className="h-16 w-16 rounded-2xl bg-slate-100 text-slate-600 border border-slate-200/50 flex flex-col items-center justify-center shrink-0">
                      <Users className="w-7 h-7 text-indigo-600" />
                      <span className="text-[10px] font-black tracking-tighter mt-0.5 text-slate-500">MD</span>
                    </div>

                    <div className="space-y-2">
                      <div>
                        <h3 className="font-bold text-slate-800 text-base leading-tight hover:text-indigo-700 transition-colors">
                          {doc.name}
                        </h3>
                        <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1 font-medium">
                          <GraduationCap className="w-4 h-4 text-slate-400" />
                          {doc.qualification}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500">
                        <span className="bg-slate-100 px-2 py-0.5 rounded-lg text-[10.5px] font-bold text-slate-600">
                          {doc.experience} Years Exp.
                        </span>
                        <div className="flex items-center gap-0.5 text-amber-500">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          <span className="font-bold text-slate-700 font-mono">{doc.rating}</span>
                        </div>
                        <span className="text-slate-300">•</span>
                        <span className="font-mono text-slate-500">{doc.phone}</span>
                      </div>
                    </div>
                  </div>

                  {/* Doctor wait time and schedule info */}
                  <div className="flex items-center justify-between md:justify-end gap-6 border-t md:border-t-0 pt-4 md:pt-0 border-slate-100">
                    <div className="flex gap-3">
                      {/* Queue Length Block */}
                      <div className="text-center bg-slate-50 rounded-2xl p-2.5 border border-slate-100 min-w-[85px]">
                        <div className="flex items-center justify-center gap-1 text-slate-700 mb-0.5 font-mono font-bold text-xs">
                          <Users className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          {doc.queueLength} Patients
                        </div>
                        <span className="text-[9px] text-slate-400 uppercase tracking-wider font-bold">In Line</span>
                      </div>

                      {/* Wait time block */}
                      <div className="text-center bg-slate-50 rounded-2xl p-2.5 border border-slate-100 min-w-[85px]">
                        <div className="flex items-center justify-center gap-1 text-indigo-700 mb-0.5 font-mono font-bold text-xs">
                          <Clock className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                          ~{doc.estWaitTime}m
                        </div>
                        <span className="text-[9px] text-slate-400 uppercase tracking-wider font-bold">AI Est. Wait</span>
                      </div>

                      {/* Availability */}
                      <div className="text-center bg-slate-50 rounded-2xl p-2.5 border border-slate-100 min-w-[85px] hidden sm:block">
                        <div className="flex items-center justify-center gap-1 text-slate-700 mb-0.5 font-bold text-xs">
                          <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          Today
                        </div>
                        <span className="text-[9px] text-slate-400 uppercase tracking-wider font-bold">Schedule</span>
                      </div>
                    </div>

                    <div className="p-2 bg-slate-100 text-slate-600 rounded-full hover:bg-indigo-50 hover:text-indigo-700 transition-colors shrink-0">
                      <ChevronRight className="w-5 h-5" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
