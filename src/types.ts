/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  dob: string;
  gender: string;
  bloodGroup: string;
  allergies: string;
  conditions: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  firstName?: string;
  lastName?: string;
  weight?: string;
  height?: string;
  ongoingMedications?: string;
  password?: string;
}

export interface Hospital {
  id: string;
  name: string;
  address: string;
  distance: number; // in km
  rating: number; // out of 5
  busyness: number; // 0 to 100%
  patientsWaiting: number;
  estWaitTime: number; // in minutes
  trends: number[]; // 24 hourly busyness percentages
  specializations: string[];
  lat?: number;
  lon?: number;
  drivingTime?: number;
  walkingTime?: number;
  type?: string;
}

export interface Doctor {
  id: string;
  name: string;
  hospitalId: string;
  specialization: string;
  qualification: string;
  experience: number; // years
  rating: number;
  phone: string;
  queueLength: number; // number of patients ahead
  estWaitTime: number; // in minutes
}

export enum AppointmentStatus {
  BOOKED = 'booked',
  CHECKED_IN = 'checked_in',
  IN_QUEUE = 'in_queue',
  WITH_DOCTOR = 'with_doctor',
  DONE = 'done'
}

export interface Appointment {
  id: string;
  tokenNumber: string;
  userId: string;
  hospitalId: string;
  hospitalName: string;
  doctorId: string;
  doctorName: string;
  doctorSpecialization: string;
  date: string; // YYYY-MM-DD
  timeSlot: string; // e.g., "09:30 AM"
  estWaitTime: number; // initial wait estimate
  status: AppointmentStatus;
  queuePosition: number;
  timestamp: number;
  delayMinutes?: number;
  delayReason?: string;
  isPriority?: boolean;
  priorityReason?: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning';
  read: boolean;
  timestamp: number;
}
