/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { User, Hospital, Doctor, Appointment, AppointmentStatus, Notification } from '../types';
import { MOCK_HOSPITALS, MOCK_DOCTORS } from '../data/mockData';

interface NavigationParams {
  selectedHospitalId?: string;
  selectedSpecialization?: string;
  selectedDoctorId?: string;
  lastAppointmentId?: string;
}

export type ScreenName =
  | 'login'
  | 'hospitals'
  | 'hospital-detail'
  | 'doctors'
  | 'booking'
  | 'confirmation'
  | 'queue-dashboard'
  | 'admin-analytics'
  | 'profile'
  | 'settings';

interface AppContextType {
  user: User | null;
  hospitals: Hospital[];
  doctors: Doctor[];
  appointments: Appointment[];
  notifications: Notification[];
  currentScreen: ScreenName;
  navParams: NavigationParams;
  navigateTo: (screen: ScreenName, params?: NavigationParams) => void;
  loginUser: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  registerUser: (userData: Omit<User, 'id'>, password?: string) => Promise<{ success: boolean; error?: string }>;
  updateUser: (userData: Partial<User>) => void;
  logoutUser: () => void;
  authTab: 'signin' | 'register';
  setAuthTab: (tab: 'signin' | 'register') => void;
  createBooking: (
    hospitalId: string,
    doctorId: string,
    date: string,
    timeSlot: string,
    estWaitTime: number,
    isPriority?: boolean,
    priorityReason?: string
  ) => void;
  simulateExternalPriority: (
    doctorId: string,
    date: string,
    reason: string
  ) => Promise<void>;
  cancelBooking: (appointmentId: string) => void;
  rescheduleBooking: (appointmentId: string, date: string, timeSlot: string) => void;
  checkInBooking: (appointmentId: string) => void;
  addNotification: (title: string, message: string, type: 'info' | 'success' | 'warning') => void;
  clearNotification: (id: string) => void;
  markAllNotificationsRead: () => void;
  simulateQueueStep: (appointmentId: string) => void;
  triggerDoctorDelay: (doctorId: string, delayMinutes: number, reason: string) => void;
  resolveDoctorDelay: (doctorId: string) => void;
  gpsCoords: { lat: number; lon: number } | null;
  gpsAddress: string;
  gpsStatus: 'idle' | 'locating' | 'searching' | 'routing' | 'connected' | 'error';
  gpsErrorMessage: string | null;
  lastUpdated: string | null;
  isGpsConnected: boolean;
  startWatchingLocation: () => void;
  stopWatchingLocation: () => void;
  fetchAppointments: () => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  aiChatOpen: boolean;
  setAiChatOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Initial default demo user to make testing effortless
const DEFAULT_DEMO_USER: User = {
  id: 'user-demo',
  name: 'Alex Mercer',
  email: 'alex.mercer@gmail.com',
  phone: '+1 (555) 019-8822',
  dob: '1995-10-14',
  gender: 'Male',
  bloodGroup: 'O-Negative',
  allergies: 'Penicillin, Peanuts',
  conditions: 'Mild Asthma',
  emergencyContactName: 'Sarah Mercer',
  emergencyContactPhone: '+1 (555) 019-8800'
};

// Helper: Haversine distance in km
const getHaversineDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) *
      Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const mapPatientToUser = (patient: any): User => {
  return {
    id: String(patient.id),
    name: patient.name,
    email: patient.email,
    phone: patient.phone_number || '',
    dob: patient.date_of_birth || '',
    gender: 'Male',
    bloodGroup: patient.blood_type || '',
    allergies: patient.allergies || '',
    conditions: patient.current_medications ? `Ongoing Medications: ${patient.current_medications}` : 'None',
    emergencyContactName: 'Sarah Mercer',
    emergencyContactPhone: '+1 (555) 019-8800',
    weight: patient.weight_kg || '',
    height: patient.height_cm || '',
    ongoingMedications: patient.current_medications || ''
  };
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [darkMode, setDarkMode] = useState<boolean>(() => localStorage.getItem('darkMode') === 'true');

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode(prev => {
      const next = !prev;
      localStorage.setItem('darkMode', String(next));
      return next;
    });
  }, []);

  const [user, setUser] = useState<User | null>(null); // Start with no user to show login page before everything

  useEffect(() => {
    const initSession = async () => {
      const token = localStorage.getItem('mediq_token');
      if (token) {
        try {
          const res = await fetch('/api/patients/me', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          if (res.ok) {
            const data = await res.json();
            setUser(mapPatientToUser(data));
          } else {
            localStorage.removeItem('mediq_token');
          }
        } catch (err) {
          console.error('Session restoration failed:', err);
        }
      }
    };
    initSession();
  }, []);

  const [hospitals, setHospitals] = useState<Hospital[]>(MOCK_HOSPITALS);
  const [doctors, setDoctors] = useState<Doctor[]>(MOCK_DOCTORS);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: 'notif-1',
      title: 'Welcome to MediQ',
      message: 'Find nearby hospitals, view real-time queue states, and book appointments instantly.',
      type: 'info',
      read: false,
      timestamp: Date.now() - 60000
    }
  ]);

  const addNotification = useCallback((title: string, message: string, type: 'info' | 'success' | 'warning') => {
    const newNotif: Notification = {
      id: 'notif-' + Math.random().toString(36).substr(2, 9),
      title,
      message,
      type,
      read: false,
      timestamp: Date.now()
    };
    setNotifications(prev => [newNotif, ...prev]);
  }, []);

  // Live Location states
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [gpsAddress, setGpsAddress] = useState<string>('Downtown Broadway Area (GPS Simulated)');
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'locating' | 'searching' | 'routing' | 'connected' | 'error'>('idle');
  const [gpsErrorMessage, setGpsErrorMessage] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [isGpsConnected, setIsGpsConnected] = useState<boolean>(false);
  const watchIdRef = useRef<number | null>(null);
  const lastSyncTimeRef = useRef<number>(0);

  const stopWatchingLocation = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    lastSyncTimeRef.current = 0;
    setIsGpsConnected(false);
    setGpsCoords(null);
    setGpsStatus('idle');
    setGpsErrorMessage(null);
    setGpsAddress('Downtown Broadway Area (GPS Simulated)');
    setHospitals(MOCK_HOSPITALS);
    setDoctors(MOCK_DOCTORS);
  }, []);

  const startWatchingLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsStatus('error');
      setGpsErrorMessage('GPS unavailable on this device.');
      addNotification('Location Error', 'GPS is not supported by your browser.', 'warning');
      return;
    }

    setGpsStatus('locating');
    setGpsErrorMessage(null);

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    const onLocationSuccess = async (position: GeolocationPosition) => {
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;

      const now = Date.now();
      if (lastSyncTimeRef.current > 0 && (now - lastSyncTimeRef.current) < 5 * 60 * 1000) {
        // Just update GPS coordinates for the map marker, do not sync with external APIs (reverse-geocoding, hospitals, routing)
        setGpsCoords({ lat, lon });
        console.log(`GPS location updated. Skipping full hospital sync (throttled to 5 minutes). Next sync available in ${Math.round((5 * 60 * 1000 - (now - lastSyncTimeRef.current)) / 1000)} seconds.`);
        return;
      }
      lastSyncTimeRef.current = now;

      setGpsCoords({ lat, lon });
      setIsGpsConnected(true);
      setLastUpdated(new Date().toLocaleTimeString());

      try {
        setGpsStatus('searching');
        let resolvedAddress = `Latitude: ${lat.toFixed(5)}, Longitude: ${lon.toFixed(5)}`;
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`, {
            headers: {
              'Accept-Language': 'en',
            }
          });
          if (res.ok) {
            const addrData = await res.json();
            if (addrData && addrData.display_name) {
              resolvedAddress = addrData.display_name;
            } else if (addrData && addrData.address) {
              const parts = [];
              const a = addrData.address;
              if (a.road) parts.push(a.road);
              if (a.suburb) parts.push(a.suburb);
              if (a.city || a.town || a.village) parts.push(a.city || a.town || a.village);
              if (parts.length > 0) {
                resolvedAddress = parts.join(', ');
              }
            }
          }
        } catch (e) {
          console.error('Reverse geocode failed:', e);
        }
        setGpsAddress(resolvedAddress);

        const overpassQuery = `
          [out:json][timeout:15];
          (
            node["amenity"~"hospital|clinic"](around:10000, ${lat}, ${lon});
            way["amenity"~"hospital|clinic"](around:10000, ${lat}, ${lon});
            relation["amenity"~"hospital|clinic"](around:10000, ${lat}, ${lon});
          );
          out center;
        `.trim();

        let elements: any[] = [];
        try {
          const overpassRes = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(overpassQuery)}`);
          if (overpassRes.ok) {
            const overpassData = await overpassRes.json();
            if (overpassData && overpassData.elements) {
              elements = overpassData.elements;
            }
          } else {
            throw new Error('Overpass server error');
          }
        } catch (e) {
          console.error('Overpass fetch failed:', e);
          try {
            const altRes = await fetch(`https://lz4.overpass-api.de/api/interpreter?data=${encodeURIComponent(overpassQuery)}`);
            if (altRes.ok) {
              const altData = await altRes.json();
              if (altData && altData.elements) {
                elements = altData.elements;
              }
            }
          } catch (altErr) {
            console.error('Alt Overpass fetch failed:', altErr);
          }
        }

        const fetchedHospitals: Hospital[] = elements
          .map((elem: any) => {
            const elemLat = elem.lat ?? elem.center?.lat;
            const elemLon = elem.lon ?? elem.center?.lon;
            const name = elem.tags?.name || elem.tags?.operator || 'Medical Facility';

            let addr = '';
            const t = elem.tags || {};
            if (t["addr:housenumber"]) addr += t["addr:housenumber"] + ' ';
            if (t["addr:street"]) addr += t["addr:street"];
            if (!addr) {
              if (t["addr:suburb"]) addr += t["addr:suburb"] + ', ';
              if (t["addr:city"]) addr += t["addr:city"];
            }
            if (!addr) {
              addr = `Coordinates: ${elemLat.toFixed(4)}, ${elemLon.toFixed(4)}`;
            }

            const dist = getHaversineDistance(lat, lon, elemLat, elemLon);

            const ratingSeed = (elem.id % 15) / 10;
            const rating = parseFloat(Math.min(5.0, Math.max(3.8, 4.0 + ratingSeed)).toFixed(1));

            const busyness = 20 + (elem.id % 75);
            const patientsWaiting = Math.round(busyness / 3.5);
            const estWaitTime = Math.round(patientsWaiting * 2.1);

            const trends = [30, 25, 20, 15, 10, 20, 45, 65, 80, 85, 75, 70, 60, 55, 65, 75, 80, 85, 70, 60, 50, 45, 40, 35].map(
              val => Math.min(100, Math.max(5, Math.round(val + (elem.id % 15) - 7.5)))
            );

            const specList = ['General Medicine'];
            if (elem.id % 2 === 0 && !specList.includes('Cardiology')) specList.push('Cardiology');
            if (elem.id % 3 === 0 && !specList.includes('Neurology')) specList.push('Neurology');
            if (elem.id % 5 === 0 && !specList.includes('Maternity')) specList.push('Maternity');
            if (elem.id % 7 === 0 && !specList.includes('Gastroenterology')) specList.push('Gastroenterology');
            if (elem.id % 11 === 0 && !specList.includes('Pulmonology')) specList.push('Pulmonology');
            if (elem.id % 13 === 0 && !specList.includes('Oncology')) specList.push('Oncology');

            let hospType = 'Private';
            const lowerName = name.toLowerCase();
            if (lowerName.includes('government') || lowerName.includes('public') || elem.id % 5 === 0) {
              hospType = 'Government';
            } else if (lowerName.includes('clinic') || lowerName.includes('wellness')) {
              hospType = 'Clinic';
            } else if (lowerName.includes('eye') || lowerName.includes('vision') || lowerName.includes('ophthalmology')) {
              hospType = 'Eye Hospital';
            } else if (lowerName.includes('dental') || lowerName.includes('dentist')) {
              hospType = 'Dental Hospital';
            } else if (lowerName.includes('general') || lowerName.includes('multi') || elem.id % 3 === 0) {
              hospType = 'Multi-Speciality';
            }

            return {
              id: `hosp-nearby-${elem.id}`,
              name,
              address: addr,
              distance: parseFloat(dist.toFixed(1)),
              rating,
              busyness,
              patientsWaiting,
              estWaitTime,
              trends,
              specializations: specList,
              lat: elemLat,
              lon: elemLon,
              type: hospType
            };
          })
          .filter(h => h.distance <= 10.0 && h.name !== 'Medical Facility');

        fetchedHospitals.sort((a, b) => a.distance - b.distance);

        if (fetchedHospitals.length === 0) {
          setHospitals([]);
          setGpsStatus('connected');
          return;
        }

        const activeHospitals = fetchedHospitals.slice(0, 10);

        setGpsStatus('routing');
        const coordsStr = `${lon},${lat};` + activeHospitals.map(h => `${h.lon},${h.lat}`).join(';');

        try {
          const [drivingRes, walkingRes] = await Promise.all([
            fetch(`https://router.project-osrm.org/table/v1/driving/${coordsStr}?sources=0&annotations=duration,distance`),
            fetch(`https://router.project-osrm.org/table/v1/foot/${coordsStr}?sources=0&annotations=duration,distance`)
          ]);

          if (drivingRes.ok && walkingRes.ok) {
            const drivingData = await drivingRes.json();
            const walkingData = await walkingRes.json();

            if (drivingData.code === 'Ok' && walkingData.code === 'Ok') {
              activeHospitals.forEach((h, index) => {
                const routeIndex = index + 1;
                if (drivingData.distances && drivingData.distances[0][routeIndex]) {
                  h.distance = parseFloat((drivingData.distances[0][routeIndex] / 1000).toFixed(1));
                }
                if (drivingData.durations && drivingData.durations[0][routeIndex]) {
                  h.drivingTime = Math.round(drivingData.durations[0][routeIndex] / 60);
                }
                if (walkingData.durations && walkingData.durations[0][routeIndex]) {
                  h.walkingTime = Math.round(walkingData.durations[0][routeIndex] / 60);
                }
              });
            }
          }
        } catch (routeErr) {
          console.error('OSRM table routing failed, falling back to estimations:', routeErr);
        }

        activeHospitals.forEach(h => {
          if (h.drivingTime === undefined) {
            h.drivingTime = Math.max(1, Math.round(h.distance / 35 * 60));
          }
          if (h.walkingTime === undefined) {
            h.walkingTime = Math.max(1, Math.round(h.distance / 5 * 60));
          }
        });

        activeHospitals.sort((a, b) => a.distance - b.distance);

        setHospitals(activeHospitals);

        const mappedDoctors = MOCK_DOCTORS.map((doc, idx) => {
          const hosp = activeHospitals[idx % activeHospitals.length];
          return {
            ...doc,
            hospitalId: hosp.id,
          };
        });
        setDoctors(mappedDoctors);

        setGpsStatus('connected');
        addNotification(
          'Location Sync Complete',
          `Found ${activeHospitals.length} medical centers within 10 km. sorted by nearest distance.`,
          'success'
        );
      } catch (err) {
        console.error('Pipeline failed:', err);
        setGpsStatus('error');
        setGpsErrorMessage('Failed to fetch nearby medical centers. Please try again.');
        addNotification('Location Service Error', 'There was a problem querying nearby location servers.', 'warning');
      }
    };

    const onLocationError = (error: GeolocationPositionError) => {
      console.error('watchPosition error:', error);
      setGpsStatus('error');
      setIsGpsConnected(false);

      let msg = 'Location access denied. Please enable GPS permissions.';
      if (error.code === error.POSITION_UNAVAILABLE) {
        msg = 'GPS location unavailable. Please check your system settings.';
      } else if (error.code === error.TIMEOUT) {
        msg = 'Location request timed out. Please try again.';
      }

      setGpsErrorMessage(msg);
      addNotification('GPS Failed', msg, 'warning');
    };

    const watchId = navigator.geolocation.watchPosition(onLocationSuccess, onLocationError, {
      enableHighAccuracy: true,
      maximumAge: 10000,
      timeout: 15000,
    });

    watchIdRef.current = watchId;
  }, [addNotification]);

  // Clean up watcher on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);
  const [currentScreen, setCurrentScreen] = useState<ScreenName>('hospitals');
  const [navParams, setNavParams] = useState<NavigationParams>({});
  const [authTab, setAuthTab] = useState<'signin' | 'register'>('register');
  const [registeredUsers, setRegisteredUsers] = useState<Record<string, { user: User; password?: string }>>({});
  const [aiChatOpen, setAiChatOpen] = useState<boolean>(false);

  const navigateTo = useCallback((screen: ScreenName, params: NavigationParams = {}) => {
    setCurrentScreen(screen);
    setNavParams(prev => ({ ...prev, ...params }));
  }, []);

  const loginUser = useCallback(async (email: string, passwordInput?: string): Promise<{ success: boolean; error?: string }> => {
    const emailLower = email.toLowerCase();
    const password = passwordInput || 'password';

    try {
      let res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailLower, password })
      });

      if (!res.ok) {
        // If demo user doesn't exist yet, auto-signup for seamless onboarding
        if (emailLower === 'alex.mercer@gmail.com' && (res.status === 401 || res.status === 404)) {
          const signupRes = await fetch('/api/auth/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: 'Alex Mercer',
              email: 'alex.mercer@gmail.com',
              password: 'password',
              phone_number: '+1 (555) 019-8822',
              blood_type: 'O-Negative',
              height_cm: '175',
              weight_kg: '70',
              date_of_birth: '1995-10-14',
              allergies: 'Penicillin, Peanuts',
              current_medications: 'Mild Asthma'
            })
          });

          if (signupRes.ok) {
            res = await fetch('/api/auth/login', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email: emailLower, password })
            });
          }
        }
      }

      if (res.ok) {
        const tokenData = await res.json();
        localStorage.setItem('mediq_token', tokenData.access_token);

        // Fetch patient profile
        const profileRes = await fetch('/api/patients/me', {
          headers: {
            'Authorization': `Bearer ${tokenData.access_token}`
          }
        });

        if (profileRes.ok) {
          const profileData = await profileRes.json();
          const mappedUser = mapPatientToUser(profileData);
          setUser(mappedUser);
          addNotification(
            'Signed In Successfully',
            `Welcome back, ${mappedUser.name}! Ready to monitor queues.`,
            'success'
          );
          navigateTo('hospitals');
          return { success: true };
        }
      }

      const errData = await res.json().catch(() => ({ detail: 'Incorrect email or password.' }));
      return { success: false, error: errData.detail || 'Incorrect email or password.' };
    } catch (err) {
      console.error('Login failed:', err);
      return { success: false, error: 'Cannot connect to database. Please check your network connection.' };
    }
  }, [navigateTo, addNotification]);

  const registerUser = useCallback(async (userData: Omit<User, 'id'>, password?: string): Promise<{ success: boolean; error?: string }> => {
    const emailLower = userData.email.toLowerCase();
    const signupData = {
      name: userData.name,
      email: emailLower,
      password: password || 'password',
      phone_number: userData.phone || null,
      blood_type: userData.bloodGroup || null,
      height_cm: userData.height || null,
      weight_kg: userData.weight || null,
      date_of_birth: userData.dob || null,
      allergies: userData.allergies || null,
      current_medications: userData.ongoingMedications || null
    };

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(signupData)
      });

      if (res.ok) {
        // Automatically login the registered user to acquire JWT
        const loginRes = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: emailLower, password: password || 'password' })
        });

        if (loginRes.ok) {
          const tokenData = await loginRes.json();
          localStorage.setItem('mediq_token', tokenData.access_token);

          // Get decrypted profile
          const profileRes = await fetch('/api/patients/me', {
            headers: {
              'Authorization': `Bearer ${tokenData.access_token}`
            }
          });

          if (profileRes.ok) {
            const profileData = await profileRes.json();
            const mappedUser = mapPatientToUser(profileData);
            setUser(mappedUser);
            addNotification(
              'Registration Complete',
              `Welcome, ${mappedUser.name}! Your medical files are now secure under QR Access.`,
              'success'
            );
            navigateTo('hospitals');
            return { success: true };
          }
        }
      }

      const errData = await res.json().catch(() => ({ detail: 'Registration failed.' }));
      return { success: false, error: errData.detail || 'Registration failed.' };
    } catch (err) {
      console.error('Registration failed:', err);
      return { success: false, error: 'Cannot connect to database. Please check your network connection.' };
    }
  }, [navigateTo, addNotification]);

  const updateUser = useCallback(async (userData: Partial<User>) => {
    setUser(prev => {
      if (!prev) return null;
      const updated = { ...prev, ...userData };
      return updated;
    });

    try {
      const token = localStorage.getItem('mediq_token');
      if (token) {
        await fetch('/api/patients/update', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            name: userData.name,
            phone_number: userData.phone,
            blood_type: userData.bloodGroup,
            height_cm: userData.height,
            weight_kg: userData.weight,
            date_of_birth: userData.dob,
            allergies: userData.allergies,
            current_medications: userData.ongoingMedications || userData.conditions
          })
        });
      }
    } catch (err) {
      console.error('Failed to sync profile update with server:', err);
    }

    addNotification(
      'Profile Updated',
      'Your patient medical details have been updated successfully.',
      'success'
    );
  }, [addNotification]);

  const logoutUser = useCallback(() => {
    localStorage.removeItem('mediq_token');
    setUser(null);
    setAppointments([]);
    setAuthTab('register'); // Go straight to registration page!
    navigateTo('login');
    addNotification('Signed Out', 'You have been logged out of your MediQ account.', 'info');
  }, [navigateTo, addNotification]);

  const clearNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  // Complete booking logic using backend API
  const fetchAppointments = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch(`/api/appointments?userId=${user.id}`);
      if (res.ok) {
        const data = await res.json();
        setAppointments(data);
      }
    } catch (err) {
      console.error('Failed to fetch appointments:', err);
    }
  }, [user]);

  // Sync client hospitals and doctors to backend when they change (due to GPS simulation)
  useEffect(() => {
    const syncWithBackend = async () => {
      try {
        await fetch('/api/hospitals/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ hospitals, doctors })
        });
      } catch (err) {
        console.error('Failed to sync client state with backend:', err);
      }
    };
    if (hospitals.length > 0 && hospitals !== MOCK_HOSPITALS) {
      syncWithBackend();
    }
  }, [hospitals, doctors]);

  // Load initial hospitals and doctors from backend
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [hRes, dRes] = await Promise.all([
          fetch('/api/hospitals'),
          fetch('/api/doctors')
        ]);
        if (hRes.ok) {
          const hData = await hRes.json();
          if (hData && hData.length > 0) setHospitals(hData);
        }
        if (dRes.ok) {
          const dData = await dRes.json();
          if (dData && dData.length > 0) setDoctors(dData);
        }
      } catch (err) {
        console.error('Failed to load initial data:', err);
      }
    };
    loadInitialData();
  }, []);

  // Fetch appointments on user sign in
  useEffect(() => {
    if (user) {
      fetchAppointments();
    }
  }, [user, fetchAppointments]);

  const createBooking = useCallback(async (
    hospitalId: string,
    doctorId: string,
    date: string,
    timeSlot: string,
    estWaitTime: number,
    isPriority?: boolean,
    priorityReason?: string
  ) => {
    if (!user) return;

    try {
      const res = await fetch('/api/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hospitalId, doctorId, date, timeSlot, userId: user.id, isPriority, priorityReason })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.appointment) {
          // Update state with newly booked appointment
          setAppointments(prev => [data.appointment, ...prev]);

          // Fetch updated list of user appointments from backend to align queue positions
          await fetchAppointments();

          // Update local doctor & hospital statistics
          setDoctors(prevDocs =>
            prevDocs.map(d =>
              d.id === doctorId
                ? { ...d, queueLength: d.queueLength + 1, estWaitTime: d.estWaitTime + 15 }
                : d
            )
          );

          setHospitals(prevHosps =>
            prevHosps.map(h =>
              h.id === hospitalId
                ? {
                    ...h,
                    patientsWaiting: h.patientsWaiting + 1,
                    busyness: Math.min(100, h.busyness + 2),
                    estWaitTime: h.estWaitTime + 5
                  }
                : h
            )
          );

          // Toast notifications
          if (isPriority) {
            addNotification(
              '🚨 Priority Case Logged',
              `EMERGENCY ALERT: Your priority slot with ${data.appointment.doctorName} is confirmed! Token: ${data.appointment.tokenNumber}. You have been placed NEXT IN LINE.`,
              'warning'
            );
          } else {
            addNotification(
              'Appointment Confirmed',
              `Your slot with ${data.appointment.doctorName} at ${data.appointment.hospitalName} is booked! Token: ${data.appointment.tokenNumber}`,
              'success'
            );
          }

          // Simulate 30-minute pre-appointment reminder instantly
          setTimeout(() => {
            addNotification(
              'Upcoming Appointment Reminder',
              `Reminder: Your appointment with ${data.appointment.doctorName} is scheduled for today at ${timeSlot}. Current wait time: ~${estWaitTime} mins.`,
              'info'
            );
          }, 4000);

          navigateTo('confirmation', { lastAppointmentId: data.appointment.id });
        }
      }
    } catch (err) {
      console.error('Failed to create booking on backend:', err);
    }
  }, [user, addNotification, navigateTo, fetchAppointments]);

  const simulateExternalPriority = useCallback(async (
    doctorId: string,
    date: string,
    reason: string
  ) => {
    try {
      // Track previous queue state of user's active appointment for comparison
      const activeApp = appointments.find(
        a => a.doctorId === doctorId && a.date === date && a.status !== AppointmentStatus.DONE
      );
      const prevPos = activeApp ? activeApp.queuePosition : null;
      const prevWait = activeApp ? activeApp.estWaitTime : null;

      const res = await fetch('/api/simulate-priority', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ doctorId, date, reason })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          // Re-fetch all user appointments to sync positions
          await fetchAppointments();

          // If the user has an active appointment that was affected, notify them of the shift
          if (activeApp) {
            const updatedApp = data.appointments.find((a: any) => a.id === activeApp.id);
            if (updatedApp && prevPos !== null && updatedApp.queuePosition > prevPos) {
              const delayDiff = updatedApp.estWaitTime - (prevWait || 0);
              addNotification(
                'Queue Position Shifted ⚠️',
                `Your position has moved to ${updatedApp.queuePosition}th in line due to an emergency priority case. Updated estimated wait: ${updatedApp.estWaitTime} minutes.`,
                'warning'
              );
            } else {
              addNotification(
                'Priority Case Handled',
                `An emergency priority patient was inserted in Dr. ${activeApp.doctorName}'s queue. Your current slot remains stable.`,
                'info'
              );
            }
          } else {
            addNotification(
              'Emergency Case Admitted 🚨',
              `An emergency priority patient (${reason.toLowerCase()}) was placed at the front of Dr. ${
                doctors.find(d => d.id === doctorId)?.name || 'the physician'
              }'s queue.`,
              'warning'
            );
          }
        }
      }
    } catch (err) {
      console.error('Failed to simulate priority booking on backend:', err);
    }
  }, [appointments, fetchAppointments, addNotification, doctors]);

  const cancelBooking = useCallback(async (appointmentId: string) => {
    const booking = appointments.find(a => a.id === appointmentId);
    if (!booking) return;

    try {
      const res = await fetch('/api/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appointmentId })
      });
      if (res.ok) {
        setAppointments(prev => prev.filter(a => a.id !== appointmentId));

        // Restore doctor's queue statistics
        setDoctors(prevDocs =>
          prevDocs.map(d =>
            d.id === booking.doctorId
              ? { ...d, queueLength: Math.max(0, d.queueLength - 1), estWaitTime: Math.max(0, d.estWaitTime - 15) }
              : d
          )
        );

        // Restore hospital statistics
        setHospitals(prevHosps =>
          prevHosps.map(h =>
            h.id === booking.hospitalId
              ? {
                  ...h,
                  patientsWaiting: Math.max(0, h.patientsWaiting - 1),
                  busyness: Math.max(10, h.busyness - 2),
                  estWaitTime: Math.max(5, h.estWaitTime - 5)
                }
              : h
          )
        );

        addNotification(
          'Booking Cancelled',
          `Your appointment with ${booking.doctorName} was successfully cancelled.`,
          'warning'
        );
      }
    } catch (err) {
      console.error('Failed to cancel booking:', err);
    }
  }, [appointments, addNotification]);

  const rescheduleBooking = useCallback(async (appointmentId: string, date: string, timeSlot: string) => {
    try {
      const res = await fetch('/api/reschedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appointmentId, date, timeSlot })
      });
      if (res.ok) {
        setAppointments(prev =>
          prev.map(a =>
            a.id === appointmentId
              ? { ...a, date, timeSlot }
              : a
          )
        );

        const booking = appointments.find(a => a.id === appointmentId);
        if (booking) {
          addNotification(
            'Appointment Rescheduled',
            `Your slot with ${booking.doctorName} was moved to ${date} at ${timeSlot}.`,
            'success'
          );
        }
      }
    } catch (err) {
      console.error('Failed to reschedule booking:', err);
    }
  }, [appointments, addNotification]);

  // Manually check in to queue (moving from Booked to Checked In)
  const checkInBooking = useCallback((appointmentId: string) => {
    setAppointments(prev =>
      prev.map(a =>
        a.id === appointmentId
          ? { ...a, status: AppointmentStatus.CHECKED_IN }
          : a
      )
    );

    const booking = appointments.find(a => a.id === appointmentId);
    if (booking) {
      addNotification(
        'Self Check-In Successful',
        `Welcome to ${booking.hospitalName}! You are checked in. Keep an eye on your live queue index.`,
        'success'
      );
    }
  }, [appointments, addNotification]);

  // Manually step through progress (useful for demo simulation)
  const simulateQueueStep = useCallback((appointmentId: string) => {
    setAppointments(prev =>
      prev.map(a => {
        if (a.id !== appointmentId) return a;

        let nextStatus = a.status;
        let nextPos = a.queuePosition;

        if (a.status === AppointmentStatus.BOOKED) {
          nextStatus = AppointmentStatus.CHECKED_IN;
          addNotification(
            'Check-In Complete',
            `Successfully checked in at ${a.hospitalName}. Wait time has begun.`,
            'success'
          );
        } else if (a.status === AppointmentStatus.CHECKED_IN) {
          nextStatus = AppointmentStatus.IN_QUEUE;
          addNotification(
            'Queue Position Assigned',
            `You are now in the active queue. ${nextPos} patients ahead of you.`,
            'info'
          );
        } else if (a.status === AppointmentStatus.IN_QUEUE) {
          if (a.queuePosition > 1) {
            nextPos -= 1;
            addNotification(
              'Queue Advanced',
              `Queue moved! There are now ${nextPos} patients ahead of you with ${a.doctorName}.`,
              'info'
            );
          } else {
            nextStatus = AppointmentStatus.WITH_DOCTOR;
            nextPos = 0;
            addNotification(
              'Called to Chamber',
              `Your token ${a.tokenNumber} has been called. Please head to ${a.doctorName}'s consult chamber.`,
              'success'
            );
          }
        } else if (a.status === AppointmentStatus.WITH_DOCTOR) {
          nextStatus = AppointmentStatus.DONE;
          addNotification(
            'Consult Completed',
            `Your session with ${a.doctorName} is complete. Medical prescriptions are updated in your QR file.`,
            'success'
          );
        }

        return {
          ...a,
          status: nextStatus,
          queuePosition: nextPos
        };
      })
    );
  }, [addNotification]);

  const triggerDoctorDelay = useCallback((doctorId: string, delayMinutes: number, reason: string) => {
    if (delayMinutes < 5) return;

    // Update affected appointments
    setAppointments(prev =>
      prev.map(a => {
        if (a.doctorId !== doctorId || a.status === AppointmentStatus.DONE) return a;
        if (a.delayMinutes === delayMinutes) return a; // Avoid duplicates

        const previousWait = (a.queuePosition * 15) + (a.delayMinutes || 0);
        const newWait = (a.queuePosition * 15) + delayMinutes;

        addNotification(
          'Queue Delay Alert ⚠️',
          `Running a bit behind — ${a.doctorName}'s queue is delayed due to ${reason.toLowerCase()}. Your new estimated wait is ${newWait} minutes (was ${previousWait} minutes).`,
          'warning'
        );

        return {
          ...a,
          delayMinutes,
          delayReason: reason
        };
      })
    );

    // Update doctor's wait time in mock doctors list
    setDoctors(prevDocs =>
      prevDocs.map(d =>
        d.id === doctorId
          ? { ...d, estWaitTime: d.estWaitTime + delayMinutes }
          : d
      )
    );
  }, [addNotification]);

  const resolveDoctorDelay = useCallback((doctorId: string) => {
    setAppointments(prev =>
      prev.map(a => {
        if (a.doctorId !== doctorId || a.status === AppointmentStatus.DONE) return a;
        if (!a.delayMinutes) return a;

        addNotification(
          'Queue Back On Track',
          `Good news! ${a.doctorName}'s queue has cleared its delay. Your wait estimate is updated back to standard.`,
          'success'
        );

        return {
          ...a,
          delayMinutes: undefined,
          delayReason: undefined
        };
      })
    );

    // Restore doctor's wait time
    setDoctors(prevDocs =>
      prevDocs.map(d =>
        d.id === doctorId
          ? { ...d, estWaitTime: Math.max(15, d.estWaitTime - 15) }
          : d
      )
    );
  }, [addNotification]);

  // Background simulation of queue ticking and slight fluctuations
  useEffect(() => {
    const timer = setInterval(() => {
      // 1. Tick down live user queues
      setAppointments(prevAppointments => {
        let changed = false;

        // Randomly simulate delay detection (e.g. 10% chance if there is an active non-delayed appointment)
        const activeNonDelayedApps = prevAppointments.filter(a => a.status !== AppointmentStatus.DONE && !a.delayMinutes);
        if (activeNonDelayedApps.length > 0 && Math.random() < 0.10) {
          const appToDelay = activeNonDelayedApps[Math.floor(Math.random() * activeNonDelayedApps.length)];
          const delayMins = 10 + Math.floor(Math.random() * 10);
          const reasons = [
            'a prior complex diagnostic consultation',
            'an emergency case requiring immediate review',
            'temporary clinical room disinfection protocols',
            'the doctor attending an urgent ward round call'
          ];
          const randomReason = reasons[Math.floor(Math.random() * reasons.length)];

          const previousWait = (appToDelay.queuePosition * 15);
          const newWait = previousWait + delayMins;

          addNotification(
            'Queue Delay Alert ⚠️',
            `Running a bit behind — ${appToDelay.doctorName}'s queue is delayed due to ${randomReason}. Your new estimated wait is ${newWait} minutes (was ${previousWait} minutes).`,
            'warning'
          );

          return prevAppointments.map(a => {
            if (a.doctorId === appToDelay.doctorId && a.status !== AppointmentStatus.DONE) {
              return {
                ...a,
                delayMinutes: delayMins,
                delayReason: randomReason
              };
            }
            return a;
          });
        }

        const next = prevAppointments.map(a => {
          if (a.status === AppointmentStatus.DONE) return a;
          
          // Randomly advance status or countdown
          const roll = Math.random();
          if (roll < 0.25) { // 25% chance of progress every tick
            changed = true;
            let nextStatus = a.status;
            let nextPos = a.queuePosition;

            if (a.status === AppointmentStatus.BOOKED) {
              nextStatus = AppointmentStatus.CHECKED_IN;
              addNotification(
                'Live Queue Update',
                `You have checked in at ${a.hospitalName} automatically. Wait time: ~${a.estWaitTime} mins.`,
                'success'
              );
            } else if (a.status === AppointmentStatus.CHECKED_IN) {
              nextStatus = AppointmentStatus.IN_QUEUE;
              addNotification(
                'Live Queue Update',
                `You are now active in the queue for ${a.doctorName}. Position: ${nextPos}.`,
                'info'
              );
            } else if (a.status === AppointmentStatus.IN_QUEUE) {
              if (nextPos > 1) {
                nextPos -= 1;
                addNotification(
                  'Live Queue Update',
                  `The line moves! You are now at position ${nextPos} for ${a.doctorName}.`,
                  'info'
                );
              } else {
                nextStatus = AppointmentStatus.WITH_DOCTOR;
                nextPos = 0;
                addNotification(
                  'Live Queue Update',
                  `Token ${a.tokenNumber}: Please proceed to ${a.doctorName}'s consulting room now!`,
                  'success'
                );
              }
            } else if (a.status === AppointmentStatus.WITH_DOCTOR) {
              nextStatus = AppointmentStatus.DONE;
              addNotification(
                'Live Queue Update',
                `Consultation complete. Thank you for using MediQ! Your QR record is archived.`,
                'success'
              );
            }

            return {
              ...a,
              status: nextStatus,
              queuePosition: nextPos,
              // Auto clear delay when status advances or consult completes
              delayMinutes: nextStatus === AppointmentStatus.DONE ? undefined : a.delayMinutes,
              delayReason: nextStatus === AppointmentStatus.DONE ? undefined : a.delayReason
            };
          }
          return a;
        });

        return changed ? next : prevAppointments;
      });

      // 2. Fluctuating hospital metrics slightly to look alive
      setHospitals(prev =>
        prev.map(h => {
          const deltaPatients = Math.floor(Math.random() * 3) - 1; // -1, 0, or 1
          const nextPatients = Math.max(2, h.patientsWaiting + deltaPatients);
          // Calculate busy %
          const nextBusyness = Math.min(100, Math.max(10, Math.round((nextPatients / 45) * 100)));
          const nextWait = Math.max(5, Math.round(nextPatients * 2.1));
          return {
            ...h,
            patientsWaiting: nextPatients,
            busyness: nextBusyness,
            estWaitTime: nextWait
          };
        })
      );
    }, 25000); // Check every 25s for real-time app simulation feel

    return () => clearInterval(timer);
  }, [addNotification]);

  return (
    <AppContext.Provider
      value={{
        user,
        hospitals,
        doctors,
        appointments,
        notifications,
        currentScreen,
        navParams,
        navigateTo,
        loginUser,
        registerUser,
        updateUser,
        logoutUser,
        createBooking,
        simulateExternalPriority,
        cancelBooking,
        rescheduleBooking,
        checkInBooking,
        addNotification,
        clearNotification,
        markAllNotificationsRead,
        simulateQueueStep,
        triggerDoctorDelay,
        resolveDoctorDelay,
        gpsCoords,
        gpsAddress,
        gpsStatus,
        gpsErrorMessage,
        lastUpdated,
        isGpsConnected,
        startWatchingLocation,
        stopWatchingLocation,
        fetchAppointments,
        authTab,
        setAuthTab,
        darkMode,
        toggleDarkMode,
        aiChatOpen,
        setAiChatOpen
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
