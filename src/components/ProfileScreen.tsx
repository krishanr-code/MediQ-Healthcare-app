/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { X, Edit2, Check, LogOut, Clock, ShieldCheck, Heart, Trash2, Calendar, User, Phone, Mail, Settings, Moon, Sun } from 'lucide-react';
import { motion } from 'motion/react';

export const ProfileScreen: React.FC = () => {
  const { user, updateUser, logoutUser, appointments, navigateTo, addNotification, darkMode, toggleDarkMode } = useApp();
  const [isEditing, setIsEditing] = useState(false);

  // Editable fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [allergies, setAllergies] = useState('');
  const [ongoingMedications, setOngoingMedications] = useState('');

  if (!user) return null;

  // When editing starts, populate values
  const handleStartEdit = () => {
    const splitName = user.name.split(' ');
    setFirstName(user.firstName || splitName[0] || '');
    setLastName(user.lastName || splitName.slice(1).join(' ') || '');
    setPhone(user.phone || '');
    setDob(user.dob || '');
    setBloodGroup(user.bloodGroup || 'O-Positive');
    setWeight(user.weight || '');
    setHeight(user.height || '');
    setAllergies(user.allergies || '');
    setOngoingMedications(user.ongoingMedications || '');
    setIsEditing(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateUser({
      name: `${firstName} ${lastName}`.trim(),
      firstName,
      lastName,
      phone,
      dob,
      bloodGroup,
      weight,
      height,
      allergies,
      ongoingMedications
    });
    setIsEditing(false);
  };

  const handleConfirmLogout = () => {
    logoutUser();
  };

  const initialNameSplit = user.name.split(' ');
  const displayFirst = user.firstName || initialNameSplit[0] || 'Active';
  const displayLast = user.lastName || initialNameSplit.slice(1).join(' ') || 'Patient';

  return (
    <div className="max-w-4xl mx-auto space-y-6" id="profile-screen-container">
      {/* Upper Screen Header Card with User Avatar */}
      <div className="bg-gradient-to-r from-indigo-600 to-violet-600 rounded-3xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden" id="profile-hero-card">
        {/* Abstract background decorative elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full translate-x-16 -translate-y-16 pointer-events-none" />
        <div className="absolute bottom-0 right-20 w-32 h-32 bg-white/5 rounded-full translate-y-10 pointer-events-none" />

        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 relative z-10">
          <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-full bg-white/10 flex items-center justify-center border-2 border-white/30 text-white text-3xl font-black font-sans shadow-inner select-none shrink-0">
            {user.name.split(' ').map(n => n[0]).join('')}
          </div>
          <div className="text-center sm:text-left space-y-1 flex-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold uppercase tracking-wider font-mono text-indigo-100">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Secure QR Patient ID
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">{user.name}</h1>
            <p className="text-sm text-indigo-100 font-medium font-mono">{user.email}</p>
            <div className="pt-2 flex flex-wrap justify-center sm:justify-start gap-3">
              <span className="text-xs bg-black/20 px-2.5 py-1 rounded-lg font-mono text-indigo-200">
                DOB: {user.dob || 'Not provided'}
              </span>
              <span className="text-xs bg-black/20 px-2.5 py-1 rounded-lg font-mono text-indigo-200">
                Blood Group: {user.bloodGroup || 'Not specified'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column - Medical card details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider font-mono">
                  Confidential Medical Card
                </h2>
              </div>
              {!isEditing && (
                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="flex items-center gap-1.5 text-xs text-indigo-600 font-bold hover:text-indigo-800 hover:underline cursor-pointer bg-indigo-50 border border-indigo-100 py-1.5 px-3.5 rounded-xl transition"
                  id="edit-profile-btn"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Edit Patient Details
                </button>
              )}
            </div>

            {isEditing ? (
              <form onSubmit={handleSave} className="space-y-5" id="profile-edit-form">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 font-mono">First Name</label>
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={e => setFirstName(e.target.value)}
                      className="w-full p-3 text-sm border border-slate-200 dark:border-slate-700 rounded-xl outline-none bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 transition focus:border-indigo-600 focus:bg-white dark:focus:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 font-mono">Last Name</label>
                    <input
                      type="text"
                      required
                      value={lastName}
                      onChange={e => setLastName(e.target.value)}
                      className="w-full p-3 text-sm border border-slate-200 dark:border-slate-700 rounded-xl outline-none bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 transition focus:border-indigo-600 focus:bg-white dark:focus:bg-slate-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 font-mono">Phone Number</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      className="w-full p-3 text-sm border border-slate-200 dark:border-slate-700 rounded-xl outline-none bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 transition focus:border-indigo-600 focus:bg-white dark:focus:bg-slate-800 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 font-mono">Date of Birth</label>
                    <input
                      type="date"
                      required
                      value={dob}
                      onChange={e => setDob(e.target.value)}
                      className="w-full p-3 text-sm border border-slate-200 dark:border-slate-700 rounded-xl outline-none bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 transition focus:border-indigo-600 focus:bg-white dark:focus:bg-slate-800 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 font-mono">Blood Type</label>
                    <select
                      value={bloodGroup}
                      onChange={e => setBloodGroup(e.target.value)}
                      className="w-full p-3 text-sm border border-slate-200 dark:border-slate-700 rounded-xl outline-none bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 transition focus:border-indigo-600 focus:bg-white dark:focus:bg-slate-800 font-mono"
                    >
                      <option value="A-Positive">A+</option>
                      <option value="A-Negative">A-</option>
                      <option value="B-Positive">B+</option>
                      <option value="B-Negative">B-</option>
                      <option value="O-Positive">O+</option>
                      <option value="O-Negative">O-</option>
                      <option value="AB-Positive">AB+</option>
                      <option value="AB-Negative">AB-</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 font-mono">Weight</label>
                    <input
                      type="text"
                      placeholder="e.g. 70 kg"
                      value={weight}
                      onChange={e => setWeight(e.target.value)}
                      className="w-full p-3 text-sm border border-slate-200 dark:border-slate-700 rounded-xl outline-none bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 transition focus:border-indigo-600 focus:bg-white dark:focus:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 font-mono">Height</label>
                    <input
                      type="text"
                      placeholder="e.g. 175 cm"
                      value={height}
                      onChange={e => setHeight(e.target.value)}
                      className="w-full p-3 text-sm border border-slate-200 dark:border-slate-700 rounded-xl outline-none bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 transition focus:border-indigo-600 focus:bg-white dark:focus:bg-slate-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 font-mono">Known Allergies</label>
                    <input
                      type="text"
                      value={allergies}
                      onChange={e => setAllergies(e.target.value)}
                      className="w-full p-3 text-sm border border-slate-200 dark:border-slate-700 rounded-xl outline-none bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 transition focus:border-indigo-600 focus:bg-white dark:focus:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 font-mono">Ongoing Medications</label>
                    <input
                      type="text"
                      value={ongoingMedications}
                      onChange={e => setOngoingMedications(e.target.value)}
                      className="w-full p-3 text-sm border border-slate-200 dark:border-slate-700 rounded-xl outline-none bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 transition focus:border-indigo-600 focus:bg-white dark:focus:bg-slate-800"
                    />
                  </div>
                </div>

                <div className="flex gap-3 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-5 py-2.5 text-sm font-semibold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-sm font-bold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 transition flex items-center gap-1.5 shadow-sm"
                  >
                    <Check className="w-4 h-4" />
                    Save Changes
                  </button>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-y-5 gap-x-8 text-sm" id="profile-display-fields">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider font-mono">Full Name</span>
                  <span className="font-bold text-slate-800 dark:text-slate-100 text-base">{user.name}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider font-mono">Gmail Account</span>
                  <span className="font-bold text-slate-800 dark:text-slate-100 font-mono text-base">{user.email}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider font-mono">Phone Number</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono text-base">{user.phone}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider font-mono">Date of Birth</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono text-base">{user.dob || 'Not provided'}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider font-mono">Blood Type</span>
                  <div>
                    <span className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 text-xs font-bold font-mono border border-rose-100 dark:border-rose-900/40 inline-block mt-0.5">
                      {user.bloodGroup || 'Not specified'}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider font-mono">Weight</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200 text-base">{user.weight || '—'}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider font-mono">Height</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200 text-base">{user.height || '—'}</span>
                  </div>
                </div>
                <div className="md:col-span-2 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider font-mono">Known Allergies</span>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-800 rounded-xl text-slate-700 dark:text-slate-300 font-medium">
                    {user.allergies || 'No known allergies reported'}
                  </div>
                </div>
                <div className="md:col-span-2 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider font-mono">Ongoing Medications</span>
                  <div className="p-3 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40 rounded-xl text-slate-700 dark:text-slate-300 font-medium flex items-center justify-between">
                    <span>{user.ongoingMedications || 'No active medications registered'}</span>
                    <span className="text-[9px] text-indigo-600 dark:text-indigo-400 font-bold uppercase tracking-wider font-mono bg-indigo-100 dark:bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-200 dark:border-indigo-900/60">
                      Encrypted End-to-End
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column - Appointments / Actions */}
        <div className="space-y-6">
          {/* Queue Tokens Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider font-mono flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-500" />
              Active Queue Tokens
            </h3>

            {appointments.length === 0 ? (
              <div className="border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-6 text-center text-slate-400 text-xs">
                <p className="font-medium mb-1">No active appointments</p>
                <p className="text-[10px] text-slate-400 mb-4">Book a slot to reserve your ticket in the hospital queue.</p>
                <button
                  onClick={() => navigateTo('hospitals')}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition"
                >
                  Browse Hospitals
                </button>
              </div>
            ) : (
              <div className="space-y-3" id="profile-appointments-list">
                {appointments.map(apt => (
                  <div
                    key={apt.id}
                    className="border border-slate-100 dark:border-slate-800 hover:border-indigo-100 dark:hover:border-indigo-900/60 rounded-2xl p-4 space-y-2.5 bg-slate-50/50 dark:bg-slate-800/20 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider font-mono bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-900/40 px-2 py-0.5 rounded-lg">
                        Token #{apt.queuePosition}
                      </span>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold font-mono">
                        {apt.date}
                      </span>
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">{apt.doctorName}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{apt.hospitalName}</p>
                    </div>
                    <div className="pt-1 flex gap-2">
                      <button
                        type="button"
                        onClick={() => navigateTo('queue-dashboard')}
                        className="w-full px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg transition-colors text-center shadow-xs"
                      >
                        Track Position
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Logout Action Box */}
          <div className="bg-slate-50 dark:bg-slate-800/10 border border-slate-200 dark:border-slate-800/60 rounded-3xl p-6 space-y-3">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-400 uppercase tracking-wider font-mono flex items-center gap-2">
              <LogOut className="w-4 h-4 text-slate-500" />
              Secure Account Session
            </h3>
            <p className="text-xs text-slate-500 leading-normal">
              Log out of your active session. Your medical profile, active queue tokens, and secure settings will be preserved safely.
            </p>
            <button
              type="button"
              onClick={handleConfirmLogout}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition-colors shadow-xs cursor-pointer"
              id="profile-logout-btn"
            >
              <LogOut className="w-4 h-4" />
              Log Out Securely
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
