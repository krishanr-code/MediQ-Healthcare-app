/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Hospital, Doctor } from '../types';

// Standard list of specializations
export const SPECIALIZATIONS = [
  'Cardiology',
  'Neurology',
  'General Medicine',
  'Maternity',
  'Gastroenterology',
  'Pulmonology',
  'Oncology',
  'Psychiatry'
];

// Helper to generate a 24-hour busyness trend starting busy in the morning, dipping mid-afternoon, and spiking slightly in evening
const generateTrend = (base: number): number[] => {
  const trend = [30, 25, 20, 15, 10, 20, 45, 65, 80, 85, 75, 70, 60, 55, 65, 75, 80, 85, 70, 60, 50, 45, 40, 35];
  return trend.map(val => Math.min(100, Math.max(5, val + (Math.random() * 20 - 10) + base)));
};

export const MOCK_HOSPITALS: Hospital[] = [
  {
    id: 'hosp-1',
    name: 'Metro General Hospital',
    address: '452 Broadway, Downtown',
    distance: 1.2,
    rating: 4.6,
    busyness: 78,
    patientsWaiting: 24,
    estWaitTime: 45,
    trends: generateTrend(10),
    specializations: ['Cardiology', 'Neurology', 'General Medicine', 'Gastroenterology'],
    lat: 37.7749,
    lon: -122.4194,
    type: 'Multi-Speciality'
  },
  {
    id: 'hosp-2',
    name: 'St. Jude Healthcare Center',
    address: '891 Pine Ave, North Heights',
    distance: 3.4,
    rating: 4.8,
    busyness: 42,
    patientsWaiting: 9,
    estWaitTime: 15,
    trends: generateTrend(-15),
    specializations: ['Maternity', 'Pulmonology', 'General Medicine', 'Gastroenterology'],
    lat: 37.7894,
    lon: -122.4012,
    type: 'Private'
  },
  {
    id: 'hosp-3',
    name: 'Apex Cardio & Neuro Clinic',
    address: '102 Medical Plaza Blvd',
    distance: 4.1,
    rating: 4.9,
    busyness: 85,
    patientsWaiting: 31,
    estWaitTime: 65,
    trends: generateTrend(20),
    specializations: ['Cardiology', 'Neurology', 'Oncology', 'Psychiatry'],
    lat: 37.7562,
    lon: -122.4348,
    type: 'Clinic'
  },
  {
    id: 'hosp-4',
    name: 'Hope Pediatric & Maternity Care',
    address: '77 Whispering Pines Rd',
    distance: 5.6,
    rating: 4.4,
    busyness: 60,
    patientsWaiting: 15,
    estWaitTime: 30,
    trends: generateTrend(0),
    specializations: ['Maternity', 'General Medicine', 'Pulmonology'],
    lat: 37.7345,
    lon: -122.4123,
    type: 'Private'
  },
  {
    id: 'hosp-5',
    name: 'City Wellness Medical Center',
    address: '12 Civic Center Way',
    distance: 2.0,
    rating: 4.2,
    busyness: 92,
    patientsWaiting: 44,
    estWaitTime: 90,
    trends: generateTrend(25),
    specializations: ['General Medicine', 'Gastroenterology', 'Oncology', 'Psychiatry'],
    lat: 37.7682,
    lon: -122.4501,
    type: 'Government'
  },
  {
    id: 'hosp-6',
    name: 'Valley Health Hospital',
    address: '603 River Road, South Valley',
    distance: 6.8,
    rating: 4.3,
    busyness: 35,
    patientsWaiting: 6,
    estWaitTime: 10,
    trends: generateTrend(-25),
    specializations: ['Pulmonology', 'Cardiology', 'Neurology', 'General Medicine'],
    lat: 37.8012,
    lon: -122.4432,
    type: 'Government'
  },
  {
    id: 'hosp-7',
    name: 'Mount Sinai Care Clinic',
    address: '320 University Ave',
    distance: 4.5,
    rating: 4.7,
    busyness: 55,
    patientsWaiting: 12,
    estWaitTime: 25,
    trends: generateTrend(-5),
    specializations: ['Oncology', 'Psychiatry', 'Neurology', 'General Medicine', 'Ophthalmology'],
    lat: 37.7421,
    lon: -122.4682,
    type: 'Eye Hospital'
  },
  {
    id: 'hosp-8',
    name: 'Grace Community Hospital',
    address: '55 Church St, Old Town',
    distance: 2.9,
    rating: 4.5,
    busyness: 68,
    patientsWaiting: 18,
    estWaitTime: 35,
    trends: generateTrend(5),
    specializations: ['General Medicine', 'Gastroenterology', 'Maternity', 'Cardiology', 'Dentistry'],
    lat: 37.7854,
    lon: -122.4312,
    type: 'Dental Hospital'
  },
  {
    id: 'hosp-9',
    name: 'Lifeline Heart & Lung Institute',
    address: '702 Innovation Dr',
    distance: 7.3,
    rating: 4.9,
    busyness: 80,
    patientsWaiting: 28,
    estWaitTime: 50,
    trends: generateTrend(15),
    specializations: ['Cardiology', 'Pulmonology', 'General Medicine'],
    lat: 37.7214,
    lon: -122.3924,
    type: 'Multi-Speciality'
  },
  {
    id: 'hosp-10',
    name: 'Pinecrest Psychiatric Clinic',
    address: '14 Redwood Lane',
    distance: 8.5,
    rating: 4.1,
    busyness: 25,
    patientsWaiting: 4,
    estWaitTime: 12,
    trends: generateTrend(-30),
    specializations: ['Psychiatry', 'Neurology', 'General Medicine'],
    lat: 37.8105,
    lon: -122.3812,
    type: 'Clinic'
  }
];

export const MOCK_DOCTORS: Doctor[] = [
  // Cardiology
  {
    id: 'doc-1',
    name: 'Dr. Sarah Jenkins',
    hospitalId: 'hosp-1',
    specialization: 'Cardiology',
    qualification: 'MD, DM - Cardiology (Johns Hopkins)',
    experience: 14,
    rating: 4.9,
    phone: '+1 (555) 019-2834',
    queueLength: 4,
    estWaitTime: 40
  },
  {
    id: 'doc-2',
    name: 'Dr. Robert Chen',
    hospitalId: 'hosp-3',
    specialization: 'Cardiology',
    qualification: 'MD - Cardiology, FACC',
    experience: 18,
    rating: 4.8,
    phone: '+1 (555) 012-9876',
    queueLength: 6,
    estWaitTime: 60
  },
  {
    id: 'doc-3',
    name: 'Dr. Maria Lopez',
    hospitalId: 'hosp-8',
    specialization: 'Cardiology',
    qualification: 'MD, FESC',
    experience: 10,
    rating: 4.7,
    phone: '+1 (555) 013-3456',
    queueLength: 2,
    estWaitTime: 20
  },
  {
    id: 'doc-4',
    name: 'Dr. Alan Vance',
    hospitalId: 'hosp-9',
    specialization: 'Cardiology',
    qualification: 'MD, PhD - Cardiovascular Science',
    experience: 22,
    rating: 4.9,
    phone: '+1 (555) 016-1122',
    queueLength: 5,
    estWaitTime: 50
  },

  // Neurology
  {
    id: 'doc-5',
    name: 'Dr. David Foster',
    hospitalId: 'hosp-1',
    specialization: 'Neurology',
    qualification: 'MD, PhD - Neurology (Stanford)',
    experience: 16,
    rating: 4.8,
    phone: '+1 (555) 014-9988',
    queueLength: 3,
    estWaitTime: 45
  },
  {
    id: 'doc-6',
    name: 'Dr. Elena Rostova',
    hospitalId: 'hosp-3',
    specialization: 'Neurology',
    qualification: 'MD - Neurological Disorders',
    experience: 12,
    rating: 4.9,
    phone: '+1 (555) 015-8877',
    queueLength: 5,
    estWaitTime: 75
  },
  {
    id: 'doc-7',
    name: 'Dr. Raymond Patel',
    hospitalId: 'hosp-6',
    specialization: 'Neurology',
    qualification: 'MD, DM - Pediatric Neurology',
    experience: 9,
    rating: 4.5,
    phone: '+1 (555) 018-7766',
    queueLength: 1,
    estWaitTime: 15
  },

  // General Medicine
  {
    id: 'doc-8',
    name: 'Dr. Emily Watson',
    hospitalId: 'hosp-1',
    specialization: 'General Medicine',
    qualification: 'MBBS, MD - Internal Medicine',
    experience: 8,
    rating: 4.6,
    phone: '+1 (555) 011-1234',
    queueLength: 5,
    estWaitTime: 35
  },
  {
    id: 'doc-9',
    name: 'Dr. James Carter',
    hospitalId: 'hosp-2',
    specialization: 'General Medicine',
    qualification: 'MD - Family Medicine',
    experience: 15,
    rating: 4.7,
    phone: '+1 (555) 012-2345',
    queueLength: 2,
    estWaitTime: 15
  },
  {
    id: 'doc-10',
    name: 'Dr. Lisa Kudrow',
    hospitalId: 'hosp-4',
    specialization: 'General Medicine',
    qualification: 'MD - General Practitioner',
    experience: 11,
    rating: 4.4,
    phone: '+1 (555) 013-4567',
    queueLength: 3,
    estWaitTime: 25
  },
  {
    id: 'doc-11',
    name: 'Dr. Marcus Aurelius',
    hospitalId: 'hosp-5',
    specialization: 'General Medicine',
    qualification: 'MBBS, MD - Primary Care',
    experience: 20,
    rating: 4.8,
    phone: '+1 (555) 014-5678',
    queueLength: 8,
    estWaitTime: 80
  },

  // Maternity
  {
    id: 'doc-12',
    name: 'Dr. Rebecca Stone',
    hospitalId: 'hosp-2',
    specialization: 'Maternity',
    qualification: 'MD, MS - Obstetrics & Gynecology',
    experience: 13,
    rating: 4.9,
    phone: '+1 (555) 015-6789',
    queueLength: 1,
    estWaitTime: 15
  },
  {
    id: 'doc-13',
    name: 'Dr. Olivia Martinez',
    hospitalId: 'hosp-4',
    specialization: 'Maternity',
    qualification: 'MD - OB/GYN Specialist',
    experience: 17,
    rating: 4.8,
    phone: '+1 (555) 016-7890',
    queueLength: 4,
    estWaitTime: 40
  },
  {
    id: 'doc-14',
    name: 'Dr. Gary Sinise',
    hospitalId: 'hosp-8',
    specialization: 'Maternity',
    qualification: 'MD, DGO - Maternal Care',
    experience: 19,
    rating: 4.6,
    phone: '+1 (555) 017-8901',
    queueLength: 3,
    estWaitTime: 30
  },

  // Gastroenterology
  {
    id: 'doc-15',
    name: 'Dr. William Hayward',
    hospitalId: 'hosp-1',
    specialization: 'Gastroenterology',
    qualification: 'MD, DM - Gastroenterology',
    experience: 15,
    rating: 4.7,
    phone: '+1 (555) 018-9012',
    queueLength: 2,
    estWaitTime: 30
  },
  {
    id: 'doc-16',
    name: 'Dr. Samuel Johnson',
    hospitalId: 'hosp-5',
    specialization: 'Gastroenterology',
    qualification: 'MD - Gastro & Hepatic Health',
    experience: 11,
    rating: 4.5,
    phone: '+1 (555) 019-0123',
    queueLength: 6,
    estWaitTime: 70
  },

  // Pulmonology
  {
    id: 'doc-17',
    name: 'Dr. Grace Hopper',
    hospitalId: 'hosp-2',
    specialization: 'Pulmonology',
    qualification: 'MD, FCCP - Pulmonary Medicine',
    experience: 22,
    rating: 4.9,
    phone: '+1 (555) 010-1234',
    queueLength: 2,
    estWaitTime: 20
  },
  {
    id: 'doc-18',
    name: 'Dr. Arthur Conan',
    hospitalId: 'hosp-6',
    specialization: 'Pulmonology',
    qualification: 'MD - Respiratory Health',
    experience: 14,
    rating: 4.6,
    phone: '+1 (555) 011-2345',
    queueLength: 1,
    estWaitTime: 15
  },

  // Oncology
  {
    id: 'doc-19',
    name: 'Dr. Richard Feynman',
    hospitalId: 'hosp-3',
    specialization: 'Oncology',
    qualification: 'MD, PhD - Clinical Oncology (Harvard)',
    experience: 25,
    rating: 4.9,
    phone: '+1 (555) 012-3456',
    queueLength: 4,
    estWaitTime: 60
  },
  {
    id: 'doc-20',
    name: 'Dr. Rosalind Franklin',
    hospitalId: 'hosp-5',
    specialization: 'Oncology',
    qualification: 'MD - Radiation Oncology',
    experience: 18,
    rating: 4.8,
    phone: '+1 (555) 013-4567',
    queueLength: 7,
    estWaitTime: 90
  },
  {
    id: 'doc-21',
    name: 'Dr. Charles Darwin',
    hospitalId: 'hosp-7',
    specialization: 'Oncology',
    qualification: 'MD - Surgical Oncology',
    experience: 20,
    rating: 4.7,
    phone: '+1 (555) 014-5678',
    queueLength: 3,
    estWaitTime: 40
  },

  // Psychiatry
  {
    id: 'doc-22',
    name: 'Dr. Carl Jung',
    hospitalId: 'hosp-3',
    specialization: 'Psychiatry',
    qualification: 'MD - Psychiatric medicine & Counseling',
    experience: 24,
    rating: 4.9,
    phone: '+1 (555) 015-6789',
    queueLength: 5,
    estWaitTime: 75
  },
  {
    id: 'doc-23',
    name: 'Dr. Sigmund Freud',
    hospitalId: 'hosp-7',
    specialization: 'Psychiatry',
    qualification: 'MD, FAPA - Behavioral Science',
    experience: 30,
    rating: 4.5,
    phone: '+1 (555) 016-7890',
    queueLength: 3,
    estWaitTime: 45
  },
  {
    id: 'doc-24',
    name: 'Dr. Karen Horney',
    hospitalId: 'hosp-10',
    specialization: 'Psychiatry',
    qualification: 'MD - Child & Adolescent Psychiatry',
    experience: 15,
    rating: 4.8,
    phone: '+1 (555) 017-8901',
    queueLength: 2,
    estWaitTime: 30
  }
];
