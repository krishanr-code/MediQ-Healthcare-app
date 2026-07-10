import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { MOCK_HOSPITALS, MOCK_DOCTORS } from './src/data/mockData.js';
import crypto from 'crypto';
import fs from 'fs';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Field-Level Encryption Config & Helpers (built-in crypto AES-256-CBC)
const ENCRYPTION_KEY_HEX = 'a3b9c4d5e6f7011223344556677889900aabbccddeeff0011223344556677889'; // 32-bytes hex
const ENCRYPTION_KEY = Buffer.from(ENCRYPTION_KEY_HEX, 'hex');
const IV_LENGTH = 16;

function encrypt(text: string | null | undefined): string {
  if (text === null || text === undefined) return '';
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

function decrypt(text: string | null | undefined): string {
  if (!text) return '';
  try {
    const parts = text.split(':');
    if (parts.length !== 2) return text;
    const iv = Buffer.from(parts[0], 'hex');
    const encryptedText = Buffer.from(parts[1], 'hex');
    const decipher = crypto.createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
    const decrypted = Buffer.concat([
      decipher.update(encryptedText),
      decipher.final()
    ]);
    return decrypted.toString('utf8');
  } catch (err) {
    return text;
  }
}

// Simple standard JWT generation and verification in plain Node.js
const JWT_SECRET = 'mediq-secret-key-12345';

function generateToken(email: string): string {
  const header = { alg: 'HS256', typ: 'JWT' };
  const payload = { sub: email, iat: Math.floor(Date.now() / 1000) };
  const base64Header = Buffer.from(JSON.stringify(header)).toString('base64url');
  const base64Payload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${base64Header}.${base64Payload}`)
    .digest('base64url');
  return `${base64Header}.${base64Payload}.${signature}`;
}

function verifyToken(token: string): string | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [base64Header, base64Payload, signature] = parts;
    const expectedSignature = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(`${base64Header}.${base64Payload}`)
      .digest('base64url');
    if (signature !== expectedSignature) return null;
    const payload = JSON.parse(Buffer.from(base64Payload, 'base64url').toString('utf8'));
    return payload.sub || null;
  } catch (err) {
    return null;
  }
}

// File-Based Persistence Helpers
const PATIENTS_FILE = path.join(process.cwd(), 'patients_db.json');
const APPOINTMENTS_FILE = path.join(process.cwd(), 'appointments_db.json');

function loadPatients(): any[] {
  try {
    if (fs.existsSync(PATIENTS_FILE)) {
      const data = fs.readFileSync(PATIENTS_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Error loading patients from file:', err);
  }
  return [];
}

function savePatients() {
  try {
    fs.writeFileSync(PATIENTS_FILE, JSON.stringify(patients, null, 2), 'utf8');
  } catch (err) {
    console.error('Error saving patients to file:', err);
  }
}

function loadAppointments(): any[] {
  try {
    if (fs.existsSync(APPOINTMENTS_FILE)) {
      const data = fs.readFileSync(APPOINTMENTS_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Error loading appointments from file:', err);
  }
  return [];
}

function saveAppointments() {
  try {
    fs.writeFileSync(APPOINTMENTS_FILE, JSON.stringify(appointments, null, 2), 'utf8');
  } catch (err) {
    console.error('Error saving appointments to file:', err);
  }
}

// In-Memory Patient Database loaded from file
let patients: any[] = loadPatients();


// Initialize Gemini SDK lazily to avoid crashing on start if API key is missing
let aiClient: GoogleGenAI | null = null;
function getAI(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key === 'MY_GEMINI_API_KEY' || key.trim() === '') {
      throw new Error('GEMINI_API_KEY environment variable is required but is missing or placeholder.');
    }
    aiClient = new GoogleGenAI({ 
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Server In-Memory Database (shared between REST API and Gemini Assistant)
let hospitals = JSON.parse(JSON.stringify(MOCK_HOSPITALS));
let doctors = JSON.parse(JSON.stringify(MOCK_DOCTORS));
let appointments: any[] = loadAppointments();

const STANDARD_SLOTS = [
  "09:30 AM",
  "10:00 AM",
  "10:45 AM",
  "11:30 AM",
  "02:00 PM",
  "04:15 PM"
];

// Helper to update wait time predictions
const updateHospitalsAndDoctors = () => {
  // Can be used if we need to sync stats or recalculate
};

// ==========================================
// REST API ENDPOINTS
// ==========================================

// Geolocation Sync Endpoint
app.post('/api/hospitals/sync', (req, res) => {
  const { hospitals: clientHospitals, doctors: clientDoctors } = req.body;
  if (Array.isArray(clientHospitals) && clientHospitals.length > 0) {
    hospitals = JSON.parse(JSON.stringify(clientHospitals));
  }
  if (Array.isArray(clientDoctors) && clientDoctors.length > 0) {
    doctors = JSON.parse(JSON.stringify(clientDoctors));
  }
  res.json({ success: true, count: hospitals.length });
});

app.get('/api/hospitals', (req, res) => {
  res.json(hospitals);
});

app.get('/api/doctors', (req, res) => {
  const { hospitalId, specialization } = req.query;
  let list = doctors;
  if (hospitalId) {
    list = list.filter((d: any) => d.hospitalId === hospitalId);
  }
  if (specialization) {
    list = list.filter((d: any) => d.specialization.toLowerCase() === (specialization as string).toLowerCase());
  }
  res.json(list);
});

// Recalculate queue positions for a doctor's active appointments on a specific day
const recalculateQueuePositions = (doctorId: string, date: string) => {
  // Filter active appointments that are not completed ('done')
  const activeApps = appointments.filter(a => a.doctorId === doctorId && a.date === date && a.status !== 'done');

  // Sort:
  // 1. 'with_doctor' consultations stay at the very front (do not interrupt ongoing session)
  // 2. 'isPriority' true items come next, ordered by their creation timestamp (earlier first)
  // 3. standard non-priority items are next, ordered by creation timestamp
  activeApps.sort((a, b) => {
    if (a.status === 'with_doctor' && b.status !== 'with_doctor') return -1;
    if (b.status === 'with_doctor' && a.status !== 'with_doctor') return 1;

    if (a.isPriority && !b.isPriority) return -1;
    if (!a.isPriority && b.isPriority) return 1;

    return a.timestamp - b.timestamp;
  });

  // Assign queue positions
  let currentPos = 1;
  activeApps.forEach(a => {
    if (a.status === 'with_doctor') {
      a.queuePosition = 0;
    } else {
      a.queuePosition = currentPos++;
    }
    // Recalculate estimated wait time based on position in queue:
    // 15 mins per patient ahead of you, plus any doctor delays
    a.estWaitTime = Math.max(0, (a.queuePosition * 15) + (a.delayMinutes || 0));
  });
  saveAppointments();
};

app.get('/api/appointments', (req, res) => {
  const { userId } = req.query;
  const list = userId ? appointments.filter(a => a.userId === userId) : appointments;
  res.json(list);
});

app.post('/api/book', (req, res) => {
  const { hospitalId, doctorId, date, timeSlot, userId, isPriority, priorityReason } = req.body;
  const hObj = hospitals.find((h: any) => h.id === hospitalId);
  const dObj = doctors.find((d: any) => d.id === doctorId);

  if (!hObj || !dObj) {
    return res.status(404).json({ error: 'Hospital or Doctor not found' });
  }

  // Update statistics
  dObj.queueLength = (dObj.queueLength || 0) + 1;
  dObj.estWaitTime = (dObj.estWaitTime || 0) + 15;
  hObj.patientsWaiting = (hObj.patientsWaiting || 0) + 1;
  hObj.busyness = Math.min(100, (hObj.busyness || 50) + 2);
  hObj.estWaitTime = (hObj.estWaitTime || 15) + 5;

  const bookingId = 'book-' + Math.random().toString(36).substr(2, 9);
  const tokenNo = 'MQ-' + Math.floor(1000 + Math.random() * 9000);

  const newApp = {
    id: bookingId,
    tokenNumber: tokenNo,
    userId: userId || 'user-ai',
    hospitalId,
    hospitalName: hObj.name,
    doctorId,
    doctorName: dObj.name,
    doctorSpecialization: dObj.specialization,
    date,
    timeSlot,
    estWaitTime: isPriority ? 15 : dObj.estWaitTime,
    status: 'booked',
    queuePosition: dObj.queueLength,
    timestamp: Date.now(),
    isPriority: !!isPriority,
    priorityReason: priorityReason || undefined
  };

  appointments.unshift(newApp);
  
  // Recalculate queue order
  recalculateQueuePositions(doctorId, date);

  const finalApp = appointments.find(a => a.id === bookingId);
  res.json({ success: true, appointment: finalApp, allAppointments: appointments });
});

// Endpoint to simulate another patient making a priority booking, pushing existing ones back
app.post('/api/simulate-priority', (req, res) => {
  const { doctorId, date, reason } = req.body;
  const dObj = doctors.find((d: any) => d.id === doctorId);
  if (!dObj) {
    return res.status(404).json({ error: 'Doctor not found' });
  }
  const hObj = hospitals.find((h: any) => h.id === dObj.hospitalId);

  const bookingId = 'book-sim-' + Math.random().toString(36).substr(2, 9);
  // Generate slightly lower token range for simulated emergency patient
  const tokenNo = 'MQ-EMER-' + Math.floor(100 + Math.random() * 900);

  const simApp = {
    id: bookingId,
    tokenNumber: tokenNo,
    userId: 'user-simulated-emergency',
    hospitalId: dObj.hospitalId,
    hospitalName: hObj ? hObj.name : 'Emergency Wing',
    doctorId,
    doctorName: dObj.name,
    doctorSpecialization: dObj.specialization,
    date,
    timeSlot: '09:00 AM',
    estWaitTime: 15,
    status: 'in_queue',
    queuePosition: 1,
    timestamp: Date.now() - 5, // slightly in the past so it reorders cleanly
    isPriority: true,
    priorityReason: reason || 'Difficulty breathing'
  };

  appointments.unshift(simApp);

  // Recalculate queue positions (which shifts everyone else back!)
  recalculateQueuePositions(doctorId, date);

  res.json({ success: true, simulatedAppointment: simApp, appointments });
});

app.post('/api/cancel', (req, res) => {
  const { appointmentId } = req.body;
  const idx = appointments.findIndex(a => a.id === appointmentId);
  if (idx === -1) {
    return res.status(404).json({ error: 'Appointment not found' });
  }

  const app = appointments[idx];
  appointments.splice(idx, 1);

  // Restore stats
  const dObj = doctors.find((d: any) => d.id === app.doctorId);
  if (dObj) {
    dObj.queueLength = Math.max(0, dObj.queueLength - 1);
    dObj.estWaitTime = Math.max(0, dObj.estWaitTime - 15);
  }
  const hObj = hospitals.find((h: any) => h.id === app.hospitalId);
  if (hObj) {
    hObj.patientsWaiting = Math.max(0, hObj.patientsWaiting - 1);
    hObj.busyness = Math.max(10, hObj.busyness - 2);
    hObj.estWaitTime = Math.max(5, hObj.estWaitTime - 5);
  }

  // Recalculate queue order
  recalculateQueuePositions(app.doctorId, app.date);

  res.json({ success: true, appointmentId });
});

app.post('/api/reschedule', (req, res) => {
  const { appointmentId, date, timeSlot } = req.body;
  const app = appointments.find(a => a.id === appointmentId);
  if (!app) {
    return res.status(404).json({ error: 'Appointment not found' });
  }

  const oldDoctorId = app.doctorId;
  const oldDate = app.date;

  app.date = date;
  app.timeSlot = timeSlot;

  // Recalculate both old and new queues
  recalculateQueuePositions(oldDoctorId, oldDate);
  recalculateQueuePositions(app.doctorId, app.date);

  res.json({ success: true, appointment: app });
});

app.get('/api/available-slots', (req, res) => {
  const { doctorId, date } = req.query;
  if (!doctorId || !date) {
    return res.status(400).json({ error: 'doctorId and date are required' });
  }

  const booked = appointments
    .filter(a => a.doctorId === doctorId && a.date === date)
    .map(a => a.timeSlot);

  const slots = STANDARD_SLOTS.filter(s => !booked.includes(s));
  res.json(slots);
});

// ==========================================
// GEMINI AI ASSISTANT CHAT API
// ==========================================

// Function Declarations for Gemini
const findHospitalsTool: any = {
  name: 'findHospitals',
  description: 'Find nearby hospitals. Optionally filter by specialization (e.g. Cardiology, Pediatrics, General Medicine, Neurology, Maternity, Gastroenterology, Pulmonology, Oncology, Psychiatry).',
  parameters: {
    type: 'OBJECT',
    properties: {
      specialization: { type: 'STRING', description: 'Specialization to filter by' }
    }
  }
};

const findDoctorsTool: any = {
  name: 'findDoctors',
  description: 'Find doctors. Optionally filter by hospitalId and/or specialization.',
  parameters: {
    type: 'OBJECT',
    properties: {
      hospitalId: { type: 'STRING', description: 'Filter by hospital ID' },
      specialization: { type: 'STRING', description: 'Filter by specialization' }
    }
  }
};

const getAvailableSlotsTool: any = {
  name: 'getAvailableSlots',
  description: 'Retrieve available appointment slots for a specific doctor on a given date (formatted YYYY-MM-DD).',
  parameters: {
    type: 'OBJECT',
    properties: {
      doctorId: { type: 'STRING', description: 'The unique ID of the doctor' },
      date: { type: 'STRING', description: 'Date in YYYY-MM-DD format, or a relative name like tomorrow' }
    },
    required: ['doctorId', 'date']
  }
};

const bookAppointmentTool: any = {
  name: 'bookAppointment',
  description: 'Book an appointment with a doctor at a hospital for a specific date and time slot.',
  parameters: {
    type: 'OBJECT',
    properties: {
      hospitalId: { type: 'STRING', description: 'The unique ID of the hospital' },
      doctorId: { type: 'STRING', description: 'The unique ID of the doctor' },
      date: { type: 'STRING', description: 'Date in YYYY-MM-DD format' },
      timeSlot: { type: 'STRING', description: 'Time slot (e.g., "09:30 AM", "10:00 AM", "10:45 AM")' }
    },
    required: ['hospitalId', 'doctorId', 'date', 'timeSlot']
  }
};

const cancelAppointmentTool: any = {
  name: 'cancelAppointment',
  description: 'Cancel an existing appointment by booking ID.',
  parameters: {
    type: 'OBJECT',
    properties: {
      appointmentId: { type: 'STRING', description: 'The unique booking ID of the appointment (starts with book-)' }
    },
    required: ['appointmentId']
  }
};

const rescheduleAppointmentTool: any = {
  name: 'rescheduleAppointment',
  description: 'Reschedule an existing appointment to a new date and/or time slot.',
  parameters: {
    type: 'OBJECT',
    properties: {
      appointmentId: { type: 'STRING', description: 'The unique booking ID of the appointment' },
      newDate: { type: 'STRING', description: 'New date in YYYY-MM-DD format' },
      newTimeSlot: { type: 'STRING', description: 'New time slot' }
    },
    required: ['appointmentId', 'newDate', 'newTimeSlot']
  }
};

const getUserAppointmentsTool: any = {
  name: 'getUserAppointments',
  description: 'Get all active or completed appointments of the user.',
  parameters: {
    type: 'OBJECT',
    properties: {}
  }
};

app.post('/api/chat', async (req, res) => {
  const { message, history, userId } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'message is required' });
  }

  try {
    const ai = getAI();

    // Map input history format to Gemini format with strict validation and alternating roles
    const parsedHistory: any[] = [];
    const rawHistory = history || [];
    
    for (const h of rawHistory) {
      const role = h.sender === 'user' ? 'user' : 'model';
      if (!h.text || h.text.trim() === '') continue;
      
      if (parsedHistory.length > 0 && parsedHistory[parsedHistory.length - 1].role === role) {
        // Collapse consecutive turns of the same role to satisfy Gemini's strict alternating constraint
        parsedHistory[parsedHistory.length - 1].parts[0].text += '\n' + h.text;
      } else {
        parsedHistory.push({
          role,
          parts: [{ text: h.text }]
        });
      }
    }

    // Strip any leading 'model' role messages because Gemini contents must always start with a 'user' turn
    while (parsedHistory.length > 0 && parsedHistory[0].role === 'model') {
      parsedHistory.shift();
    }

    let contents = [...parsedHistory, { role: 'user', parts: [{ text: message }] }];
    let finished = false;
    let iterations = 0;
    let detectedType = 'text';
    let detectedData: any = null;

    while (!finished && iterations < 5) {
      iterations++;
      
      // Implement fallback list to gracefully handle 503 (high demand) transient errors
      const candidateModels = [
        'gemini-3.5-flash',
        'gemini-2.5-flash',
        'gemini-2.0-flash',
        'gemini-1.5-flash'
      ];
      let response: any = null;
      let lastError: any = null;

      for (const modelName of candidateModels) {
        let retries = 3;
        while (retries > 0) {
          try {
            response = await ai.models.generateContent({
              model: modelName,
              contents: contents,
              config: {
                systemInstruction: `You are the "MediQ AI Assistant", a smart healthcare booking assistant.
Your style is a hospital receptionist: helpful, polite, and asking follow-up questions when necessary.
You can find hospitals, recommend suitable hospitals, check doctor availability, list and recommend appointment slots, book appointments, reschedule appointments, cancel appointments, and explain wait times.
You have access to real-time tools. ALWAYS use these tools to fetch information (e.g. finding hospitals, doctors, slots, or checking active appointments) or perform actions (e.g. booking, rescheduling, or cancelling appointments). Do NOT make up IDs or assume slots.
Be conversational but succinct. Avoid talking about raw JSON fields or IDs unless necessary.
Always list slots clearly and let the user select or click on them.
If a user is asking for general healthcare platform questions or waiting times, answer them knowledgeably as a medical assistant.`,
                tools: [{
                  functionDeclarations: [
                    findHospitalsTool,
                    findDoctorsTool,
                    getAvailableSlotsTool,
                    bookAppointmentTool,
                    cancelAppointmentTool,
                    rescheduleAppointmentTool,
                    getUserAppointmentsTool
                  ]
                }]
              }
            });
            // If successful, break out of retries and candidate loop
            if (response) {
              break;
            }
          } catch (err: any) {
            console.warn(`Model ${modelName} call failed. Retries left: ${retries - 1}. Error:`, err.message || err);
            lastError = err;
            retries--;
            if (retries > 0) {
              // Wait with exponential-ish backoff (1s, 2s)
              await new Promise(resolve => setTimeout(resolve, (3 - retries) * 1000));
            }
          }
        }
        if (response) {
          break;
        }
      }

      if (!response && lastError) {
        throw lastError;
      }

      const candidate = response.candidates?.[0];
      const parts = candidate?.content?.parts;
      
      if (!parts || parts.length === 0) {
        finished = true;
        break;
      }

      // Check if there are any function calls
      const functionCalls = parts.filter(p => p.functionCall);
      
      if (functionCalls.length > 0) {
        // Add the model's function call part to the contents history
        contents.push(candidate.content);

        const toolResponseParts = [];
        for (const call of functionCalls) {
          const { name, args } = call.functionCall;
          let result: any = null;
          
          if (name === 'findHospitals') {
            const spec = args.specialization as string;
            let list = hospitals;
            if (spec) {
              list = hospitals.filter((h: any) => h.specializations.some((s: string) => s.toLowerCase() === spec.toLowerCase()));
            }
            result = { hospitals: list };
            detectedType = 'hospital_recommendation';
            detectedData = { hospitals: list };
          } 
          else if (name === 'findDoctors') {
            const hospId = args.hospitalId as string;
            const spec = args.specialization as string;
            let list = doctors;
            if (hospId) {
              list = list.filter((d: any) => d.hospitalId === hospId);
            }
            if (spec) {
              list = list.filter((d: any) => d.specialization.toLowerCase() === spec.toLowerCase());
            }
            result = { doctors: list };
            detectedType = 'doctor_recommendation';
            detectedData = { doctors: list };
          }
          else if (name === 'getAvailableSlots') {
            const docId = args.doctorId as string;
            let date = args.date as string;
            
            // Handle relative dates simply
            if (date.toLowerCase().includes('tomorrow')) {
              const tomorrow = new Date();
              tomorrow.setDate(tomorrow.getDate() + 1);
              date = tomorrow.toISOString().split('T')[0];
            } else if (date.toLowerCase().includes('today')) {
              date = new Date().toISOString().split('T')[0];
            }
            
            // Find existing appointments
            const booked = appointments.filter(a => a.doctorId === docId && a.date === date).map(a => a.timeSlot);
            const slots = STANDARD_SLOTS.filter(s => !booked.includes(s));
            
            result = { slots, doctorId: docId, date };
            detectedType = 'slot_selection';
            detectedData = { slots, doctorId: docId, date, doctor: doctors.find((d: any) => d.id === docId) };
          }
          else if (name === 'bookAppointment') {
            const hId = args.hospitalId as string;
            const dId = args.doctorId as string;
            let date = args.date as string;
            const timeSlot = args.timeSlot as string;

            if (date.toLowerCase().includes('tomorrow')) {
              const tomorrow = new Date();
              tomorrow.setDate(tomorrow.getDate() + 1);
              date = tomorrow.toISOString().split('T')[0];
            } else if (date.toLowerCase().includes('today')) {
              date = new Date().toISOString().split('T')[0];
            }
            
            const hObj = hospitals.find((h: any) => h.id === hId);
            const dObj = doctors.find((d: any) => d.id === dId);
            
            if (!hObj || !dObj) {
              result = { error: 'Invalid hospital or doctor ID' };
            } else {
              // Perform booking
              dObj.queueLength = (dObj.queueLength || 0) + 1;
              dObj.estWaitTime = (dObj.estWaitTime || 0) + 15;
              hObj.patientsWaiting = (hObj.patientsWaiting || 0) + 1;
              hObj.busyness = Math.min(100, (hObj.busyness || 50) + 2);
              hObj.estWaitTime = (hObj.estWaitTime || 15) + 5;
              
              const bookingId = 'book-' + Math.random().toString(36).substr(2, 9);
              const tokenNo = 'MQ-' + Math.floor(1000 + Math.random() * 9000);
              
              const newApp = {
                id: bookingId,
                tokenNumber: tokenNo,
                userId: userId || 'user-ai',
                hospitalId: hId,
                hospitalName: hObj.name,
                doctorId: dId,
                doctorName: dObj.name,
                doctorSpecialization: dObj.specialization,
                date,
                timeSlot,
                estWaitTime: dObj.estWaitTime,
                status: 'booked',
                queuePosition: dObj.queueLength,
                timestamp: Date.now()
              };
              
              appointments.unshift(newApp);
              saveAppointments();
              result = { success: true, appointment: newApp };
              detectedType = 'booking_confirmation';
              detectedData = { appointment: newApp };
            }
          }
          else if (name === 'cancelAppointment') {
            const appId = args.appointmentId as string;
            const idx = appointments.findIndex(a => a.id === appId);
            if (idx === -1) {
              result = { error: 'Appointment not found' };
            } else {
              const app = appointments[idx];
              appointments.splice(idx, 1);
              
              // Restore stats
              const dObj = doctors.find((d: any) => d.id === app.doctorId);
              if (dObj) {
                dObj.queueLength = Math.max(0, dObj.queueLength - 1);
                dObj.estWaitTime = Math.max(0, dObj.estWaitTime - 15);
              }
              const hObj = hospitals.find((h: any) => h.id === app.hospitalId);
              if (hObj) {
                hObj.patientsWaiting = Math.max(0, hObj.patientsWaiting - 1);
                hObj.busyness = Math.max(10, hObj.busyness - 2);
                hObj.estWaitTime = Math.max(5, hObj.estWaitTime - 5);
              }
              
              result = { success: true, appointmentId: appId };
              saveAppointments();
              detectedType = 'cancel_confirmation';
              detectedData = { appointmentId: appId, appointment: app };
            }
          }
          else if (name === 'rescheduleAppointment') {
            const appId = args.appointmentId as string;
            let newDate = args.newDate as string;
            const newTimeSlot = args.newTimeSlot as string;

            if (newDate.toLowerCase().includes('tomorrow')) {
              const tomorrow = new Date();
              tomorrow.setDate(tomorrow.getDate() + 1);
              newDate = tomorrow.toISOString().split('T')[0];
            } else if (newDate.toLowerCase().includes('today')) {
              newDate = new Date().toISOString().split('T')[0];
            }
            
            const app = appointments.find(a => a.id === appId);
            if (!app) {
              result = { error: 'Appointment not found' };
            } else {
              app.date = newDate;
              app.timeSlot = newTimeSlot;
              saveAppointments();
              result = { success: true, appointment: app };
              detectedType = 'reschedule_confirmation';
              detectedData = { appointment: app };
            }
          }
          else if (name === 'getUserAppointments') {
            const list = userId ? appointments.filter(a => a.userId === userId) : appointments;
            result = { appointments: list };
          }
          
          toolResponseParts.push({
            functionResponse: {
              name: name,
              response: result
            }
          });
        }

        // Push the tool response turn (must be role: 'tool' for function calling in GoogleGenAI SDK)
        contents.push({
          role: 'tool',
          parts: toolResponseParts
        });
      } else {
        // No function call, model returned a final text response
        finished = true;
        const finalReply = parts.map(p => p.text).join('\n');
        res.json({
          reply: finalReply,
          type: detectedType,
          data: detectedData
        });
        return;
      }
    }

    if (!finished) {
      res.json({
        reply: "I processed your request, but I was unable to complete it. How else can I assist you with your booking?",
        type: 'text',
        data: null
      });
    }
  } catch (error: any) {
    console.error('Gemini processing failed:', error);
    
    // Handle missing or placeholder API key gracefully for the user
    if (error.message && (error.message.includes('GEMINI_API_KEY') || error.message.includes('API key'))) {
      res.json({
        reply: `⚠️ **API Key Configuration Required**\n\nIt looks like the **Gemini API Key** is missing or currently set to a placeholder.\n\nTo enable the AI Assistant, please add your key via the **Secrets** panel in the AI Studio sidebar or define it as \`GEMINI_API_KEY\` in your environment configuration.`,
        type: 'text',
        data: null
      });
      return;
    }

    res.json({
      reply: `⚠️ **AI Service Error**\n\nI encountered an error trying to process your request: *${error.message || 'Unknown error'}*.\n\nPlease check your server logs or try again shortly.`,
      type: 'text',
      data: null
    });
  }
});

// ==========================================
// PATIENT AUTHENTICATION & FIELD-LEVEL ENCRYPTION
// ==========================================

app.post(['/auth/signup', '/api/auth/signup'], (req, res) => {
  const {
    name,
    email,
    password,
    phone_number,
    blood_type,
    height_cm,
    weight_kg,
    date_of_birth,
    allergies,
    current_medications
  } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ detail: 'Name, email, and password are required' });
  }

  const emailLower = email.toLowerCase();
  const existing = patients.find(p => p.email.toLowerCase() === emailLower);
  if (existing) {
    return res.status(400).json({ detail: 'Email already registered' });
  }

  const hashedPassword = crypto.createHash('sha256').update(password).digest('hex');

  const newPatient = {
    id: patients.length + 1,
    name,
    email: emailLower,
    password: hashedPassword,
    phone_number: phone_number ? encrypt(phone_number) : null,
    blood_type: blood_type ? encrypt(blood_type) : null,
    height_cm: height_cm ? encrypt(height_cm) : null,
    weight_kg: weight_kg ? encrypt(weight_kg) : null,
    date_of_birth: date_of_birth ? encrypt(date_of_birth) : null,
    allergies: allergies ? encrypt(allergies) : null,
    current_medications: current_medications ? encrypt(current_medications) : null,
    created_at: new Date().toISOString()
  };

  patients.push(newPatient);
  savePatients();

  res.status(201).json({
    id: newPatient.id,
    name: newPatient.name,
    email: newPatient.email,
    phone_number: phone_number || null,
    blood_type: blood_type || null,
    height_cm: height_cm || null,
    weight_kg: weight_kg || null,
    date_of_birth: date_of_birth || null,
    allergies: allergies || null,
    current_medications: current_medications || null,
    created_at: newPatient.created_at
  });
});

app.post(['/auth/login', '/api/auth/login'], (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ detail: 'Email and password are required' });
  }

  const emailLower = email.toLowerCase();
  let patient = patients.find(p => p.email.toLowerCase() === emailLower);

  if (!patient && emailLower === 'alex.mercer@gmail.com') {
    const hashedPassword = crypto.createHash('sha256').update('password').digest('hex');
    patient = {
      id: patients.length + 1,
      name: 'Alex Mercer',
      email: 'alex.mercer@gmail.com',
      password: hashedPassword,
      phone_number: encrypt('+1 (555) 019-8822'),
      blood_type: encrypt('O-Negative'),
      height_cm: encrypt('175'),
      weight_kg: encrypt('70'),
      date_of_birth: encrypt('1995-10-14'),
      allergies: encrypt('Penicillin, Peanuts'),
      current_medications: encrypt('Mild Asthma'),
      created_at: new Date().toISOString()
    };
    patients.push(patient);
    savePatients();
  }

  const hashedPassword = crypto.createHash('sha256').update(password).digest('hex');
  if (!patient || patient.password !== hashedPassword) {
    return res.status(401).json({ detail: 'Incorrect email or password' });
  }

  const token = generateToken(patient.email);
  res.json({ access_token: token, token_type: 'bearer' });
});

app.get(['/patients/me', '/api/patients/me'], (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ detail: 'Missing or invalid token' });
  }

  const token = authHeader.split(' ')[1];
  const email = verifyToken(token);
  if (!email) {
    return res.status(401).json({ detail: 'Invalid token' });
  }

  const patient = patients.find(p => p.email.toLowerCase() === email.toLowerCase());
  if (!patient) {
    return res.status(404).json({ detail: 'Patient not found' });
  }

  res.json({
    id: patient.id,
    name: patient.name,
    email: patient.email,
    phone_number: patient.phone_number ? decrypt(patient.phone_number) : null,
    blood_type: patient.blood_type ? decrypt(patient.blood_type) : null,
    height_cm: patient.height_cm ? decrypt(patient.height_cm) : null,
    weight_kg: patient.weight_kg ? decrypt(patient.weight_kg) : null,
    date_of_birth: patient.date_of_birth ? decrypt(patient.date_of_birth) : null,
    allergies: patient.allergies ? decrypt(patient.allergies) : null,
    current_medications: patient.current_medications ? decrypt(patient.current_medications) : null,
    created_at: patient.created_at
  });
});

app.post(['/patients/update', '/api/patients/update'], (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ detail: 'Missing or invalid token' });
  }

  const token = authHeader.split(' ')[1];
  const email = verifyToken(token);
  if (!email) {
    return res.status(401).json({ detail: 'Invalid token' });
  }

  const patient = patients.find(p => p.email.toLowerCase() === email.toLowerCase());
  if (!patient) {
    return res.status(404).json({ detail: 'Patient not found' });
  }

  const {
    name,
    phone_number,
    blood_type,
    height_cm,
    weight_kg,
    date_of_birth,
    allergies,
    current_medications
  } = req.body;

  if (name !== undefined) patient.name = name;
  if (phone_number !== undefined) patient.phone_number = phone_number ? encrypt(phone_number) : null;
  if (blood_type !== undefined) patient.blood_type = blood_type ? encrypt(blood_type) : null;
  if (height_cm !== undefined) patient.height_cm = height_cm ? encrypt(height_cm) : null;
  if (weight_kg !== undefined) patient.weight_kg = weight_kg ? encrypt(weight_kg) : null;
  if (date_of_birth !== undefined) patient.date_of_birth = date_of_birth ? encrypt(date_of_birth) : null;
  if (allergies !== undefined) patient.allergies = allergies ? encrypt(allergies) : null;
  if (current_medications !== undefined) patient.current_medications = current_medications ? encrypt(current_medications) : null;

  savePatients();

  res.json({
    id: patient.id,
    name: patient.name,
    email: patient.email,
    phone_number: patient.phone_number ? decrypt(patient.phone_number) : null,
    blood_type: patient.blood_type ? decrypt(patient.blood_type) : null,
    height_cm: patient.height_cm ? decrypt(patient.height_cm) : null,
    weight_kg: patient.weight_kg ? decrypt(patient.weight_kg) : null,
    date_of_birth: patient.date_of_birth ? decrypt(patient.date_of_birth) : null,
    allergies: patient.allergies ? decrypt(patient.allergies) : null,
    current_medications: patient.current_medications ? decrypt(patient.current_medications) : null,
    created_at: patient.created_at
  });
});

app.get(['/admin/raw-patients', '/api/admin/raw-patients'], (req, res) => {
  const rawList = patients.map(p => ({
    id: p.id,
    name: p.name,
    email: p.email,
    phone_number: p.phone_number,
    blood_type: p.blood_type,
    height_cm: p.height_cm,
    weight_kg: p.weight_kg,
    date_of_birth: p.date_of_birth,
    allergies: p.allergies,
    current_medications: p.current_medications,
    created_at: p.created_at
  }));
  res.json(rawList);
});

// ==========================================
// STATIC ASSET AND DEVELOPMENT SERVING
// ==========================================

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
