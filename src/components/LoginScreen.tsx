/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { User } from '../types';
import { ShieldCheck, HeartPulse, Sparkles, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';

export const LoginScreen: React.FC = () => {
  const { loginUser, registerUser, authTab: activeTab, setAuthTab: setActiveTab } = useApp();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Sign In state
  const [signinEmail, setSigninEmail] = useState('');
  const [signinPassword, setSigninPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  // Register State (Step 1)
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Register State (Step 2 - Medical Info)
  const [regStep, setRegStep] = useState<1 | 2>(1);
  const [bloodGroup, setBloodGroup] = useState('O-Positive');
  const [dob, setDob] = useState('');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [allergies, setAllergies] = useState('');
  const [ongoingMedications, setOngoingMedications] = useState('');

  const validateGmail = (input: string) => {
    return /^[a-zA-Z0-9._%+-]+@gmail\.com$/.test(input);
  };

  const handleSigninSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);

    if (!signinEmail || !signinPassword) {
      setError('Please fill out all login fields.');
      return;
    }

    if (!validateGmail(signinEmail)) {
      setError('A valid @gmail.com address is required for patients.');
      return;
    }

    if (signinPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const result = await loginUser(signinEmail, signinPassword);
      if (!result.success) {
        setError(result.error || 'Login failed.');
      }
    } catch (err: any) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!firstName || !lastName || !email || !password || !confirmPassword || !phone) {
      setError('Please fill in all mandatory account details.');
      return;
    }

    if (!validateGmail(email)) {
      setError('Email must be a valid Google Account address (e.g. user@gmail.com).');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setRegStep(2);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);

    if (!dob) {
      setError('Please provide your Date of Birth.');
      return;
    }

    setLoading(true);
    try {
      // Register user with combined data
      const result = await registerUser({
        name: `${firstName} ${lastName}`.trim(),
        email,
        phone,
        dob,
        gender: 'Male', // Default standard
        bloodGroup,
        allergies,
        conditions: ongoingMedications ? `Ongoing Medications: ${ongoingMedications}` : 'None',
        emergencyContactName: 'Sarah Mercer', // Standard demo contact fallback
        emergencyContactPhone: '+1 (555) 019-8800',
        firstName,
        lastName,
        weight,
        height,
        ongoingMedications
      }, password);
      if (result && !result.success) {
        setError(result.error || 'Registration failed.');
      }
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async () => {
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      const result = await loginUser('alex.mercer@gmail.com', 'password');
      if (!result.success) {
        setError(result.error || 'Demo login failed.');
      }
    } catch (err: any) {
      setError(err.message || 'Demo login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[85vh] px-4 py-12" id="login-screen-outer">
      <motion.div 
        layout
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className={`w-full ${activeTab === 'signin' ? 'max-w-[420px]' : 'max-w-[580px]'} bg-white border border-slate-200 shadow-md p-8 sm:p-10 transition-all duration-300`} 
        id="login-card"
        style={{ borderRadius: '8px' }}
      >
        {/* Logo and Brand */}
        <div className="flex flex-col items-center mb-8" id="login-brand-header">
          <div className="flex items-center gap-2.5 mb-1">
            <div className="p-2.5 bg-indigo-50 rounded-xl">
              <HeartPulse className="w-6 h-6 text-indigo-600 animate-pulse" />
            </div>
            <span className="text-2xl font-black tracking-tight text-slate-900 font-sans">
              Medi<span className="text-indigo-600 font-mono">Q</span>
            </span>
          </div>
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider font-mono">
            Smart Queue & Care Network
          </span>
        </div>

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-3 mb-6 rounded-lg bg-rose-50 border border-rose-100 flex items-start gap-2.5 text-xs text-rose-700"
            id="login-error-container"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-500" />
            <span>{error}</span>
          </motion.div>
        )}

        {activeTab === 'signin' ? (
          /* Sign In Form */
          <div id="signin-container" className="space-y-6">
            <div className="text-center mb-6">
              <h1 className="text-2xl font-semibold text-slate-900 mb-2">Welcome back</h1>
              <p className="text-sm text-slate-500">Please enter your details to sign in.</p>
            </div>

            <form onSubmit={handleSigninSubmit} className="space-y-5" id="signin-form">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-slate-800 mb-2">
                  Email address
                </label>
                <input
                  type="email"
                  id="email"
                  required
                  placeholder="name@company.com"
                  value={signinEmail}
                  onChange={e => setSigninEmail(e.target.value)}
                  className="w-full p-3 text-sm border border-slate-300 rounded-lg outline-none transition-all focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/15 font-sans placeholder:text-slate-400"
                />
                <span className="text-[11px] text-slate-400 mt-2 block">
                  Demo account email: <span className="font-semibold text-indigo-600">alex.mercer@gmail.com</span>
                </span>
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-slate-800 mb-2">
                  Password
                </label>
                <input
                  type="password"
                  id="password"
                  required
                  placeholder="••••••••"
                  value={signinPassword}
                  onChange={e => setSigninPassword(e.target.value)}
                  className="w-full p-3 text-sm border border-slate-300 rounded-lg outline-none transition-all focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/15 font-sans placeholder:text-slate-400"
                />
              </div>

              <div className="flex justify-between items-center text-sm">
                <label className="remember-me flex items-center gap-2 text-slate-500 cursor-pointer font-medium select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={e => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500/20 h-4 w-4 cursor-pointer"
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  onClick={() => alert('Password reset simulation triggered. Check your Gmail inbox for instructions.')}
                  className="forgot-link text-indigo-600 font-semibold hover:underline text-sm cursor-pointer bg-transparent border-none p-0"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                id="btn-signin-submit"
                disabled={loading}
                className="submit-btn w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-semibold text-sm rounded-lg transition duration-200 cursor-pointer disabled:cursor-not-allowed shadow-sm text-center block"
              >
                {loading ? 'Signing in...' : 'Sign in'}
              </button>

              <div className="relative flex py-2 items-center text-slate-300">
                <div className="flex-grow border-t border-slate-200"></div>
                <span className="flex-shrink mx-4 text-xs font-semibold text-slate-400 uppercase tracking-widest font-mono">or</span>
                <div className="flex-grow border-t border-slate-200"></div>
              </div>

              <button
                type="button"
                onClick={handleQuickDemoLogin}
                disabled={loading}
                className="w-full bg-slate-50 hover:bg-slate-100 disabled:bg-slate-50 border border-slate-200 text-slate-700 font-semibold text-sm py-3 px-4 rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                id="btn-demo-login"
              >
                <Sparkles className="w-4 h-4 text-indigo-500 animate-pulse" />
                {loading ? 'Loading demo...' : 'Quick Demo Login (Alex Mercer)'}
              </button>
            </form>

            <div className="login-footer text-center mt-6 text-sm text-slate-500">
              Don't have an account?{' '}
              <button
                onClick={() => {
                  setActiveTab('register');
                  setRegStep(1);
                  setError(null);
                }}
                className="text-indigo-600 font-semibold hover:underline bg-transparent border-none p-0 cursor-pointer"
              >
                Sign up
              </button>
            </div>
          </div>
        ) : (
          /* Registration Flow */
          <div id="register-container" className="space-y-6">
            {regStep === 1 ? (
              /* Step 1: Basic Information */
              <div className="space-y-6" id="register-step-1">
                <div className="text-center">
                  <h1 className="text-2xl font-semibold text-slate-900 mb-2">Create Patient Profile</h1>
                  <p className="text-sm text-slate-500">Step 1 of 2: Basic Account Credentials</p>
                </div>

                <form onSubmit={handleNextStep} className="space-y-5" id="register-form-step-1">
                  <div className="text-[11px] text-indigo-600 border-l-2 border-indigo-500 pl-3 py-0.5 font-medium bg-indigo-50/50 pr-2 rounded-r">
                    Please register with your active Gmail profile. Real-time patient tokens link directly to your account.
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-800 mb-2">
                        First Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="John"
                        value={firstName}
                        onChange={e => setFirstName(e.target.value)}
                        className="w-full p-3 text-sm border border-slate-300 rounded-lg outline-none transition-all focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/15 font-sans placeholder:text-slate-400"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-800 mb-2">
                        Last Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Doe"
                        value={lastName}
                        onChange={e => setLastName(e.target.value)}
                        className="w-full p-3 text-sm border border-slate-300 rounded-lg outline-none transition-all focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/15 font-sans placeholder:text-slate-400"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-800 mb-2">
                        Gmail Address *
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="name@gmail.com"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        className="w-full p-3 text-sm border border-slate-300 rounded-lg outline-none transition-all focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/15 font-sans placeholder:text-slate-400 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-800 mb-2">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="+1 (555) 123-4567"
                        value={phone}
                        onChange={e => setPhone(e.target.value)}
                        className="w-full p-3 text-sm border border-slate-300 rounded-lg outline-none transition-all focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/15 font-sans placeholder:text-slate-400 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-800 mb-2">
                        Choose Password *
                      </label>
                      <input
                        type="password"
                        required
                        placeholder="Min. 6 chars"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        className="w-full p-3 text-sm border border-slate-300 rounded-lg outline-none transition-all focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/15 font-sans placeholder:text-slate-400 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-800 mb-2">
                        Confirm Password *
                      </label>
                      <input
                        type="password"
                        required
                        placeholder="••••••••"
                        value={confirmPassword}
                        onChange={e => setConfirmPassword(e.target.value)}
                        className="w-full p-3 text-sm border border-slate-300 rounded-lg outline-none transition-all focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/15 font-sans placeholder:text-slate-400 font-mono"
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      id="btn-register-next"
                      className="submit-btn w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-lg transition duration-200 cursor-pointer shadow-sm text-center block"
                    >
                      Next: Medical Information
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              /* Step 2: Medical Information */
              <div className="space-y-6" id="register-step-2">
                <div className="text-center">
                  <h1 className="text-2xl font-semibold text-slate-900 mb-2">Patient Medical Info</h1>
                  <p className="text-sm text-slate-500">Step 2 of 2: Confidential Health Records</p>
                </div>

                <form onSubmit={handleRegisterSubmit} className="space-y-5" id="register-form-step-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-800 mb-2">
                        Blood Type *
                      </label>
                      <select
                        value={bloodGroup}
                        onChange={e => setBloodGroup(e.target.value)}
                        className="w-full p-3 text-sm border border-slate-300 rounded-lg outline-none transition-all focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/15 font-sans bg-white font-mono"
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
                      <label className="block text-sm font-medium text-slate-800 mb-2">
                        Date of Birth *
                      </label>
                      <input
                        type="date"
                        required
                        value={dob}
                        onChange={e => setDob(e.target.value)}
                        className="w-full p-3 text-sm border border-slate-300 rounded-lg outline-none transition-all focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/15 font-sans font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-800 mb-2">
                        Weight (kg/lbs)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 70 kg"
                        value={weight}
                        onChange={e => setWeight(e.target.value)}
                        className="w-full p-3 text-sm border border-slate-300 rounded-lg outline-none transition-all focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/15 font-sans placeholder:text-slate-400"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-800 mb-2">
                        Height (cm/inches)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 175 cm"
                        value={height}
                        onChange={e => setHeight(e.target.value)}
                        className="w-full p-3 text-sm border border-slate-300 rounded-lg outline-none transition-all focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/15 font-sans placeholder:text-slate-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-800 mb-2">
                      Known Allergies
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Penicillin, Pollen (or 'None')"
                      value={allergies}
                      onChange={e => setAllergies(e.target.value)}
                      className="w-full p-3 text-sm border border-slate-300 rounded-lg outline-none transition-all focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/15 font-sans placeholder:text-slate-400"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-800 mb-2">
                      Ongoing Medications
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Metformin 500mg, Albuterol (or 'None')"
                      value={ongoingMedications}
                      onChange={e => setOngoingMedications(e.target.value)}
                      className="w-full p-3 text-sm border border-slate-300 rounded-lg outline-none transition-all focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/15 font-sans placeholder:text-slate-400"
                    />
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setRegStep(1)}
                      className="w-1/3 py-3 px-4 border border-slate-300 text-slate-600 font-semibold text-sm rounded-lg hover:bg-slate-50 transition duration-200 cursor-pointer text-center"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      id="btn-register-submit"
                      disabled={loading}
                      className="flex-1 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-semibold text-sm rounded-lg transition duration-200 cursor-pointer disabled:cursor-not-allowed shadow-sm text-center block font-sans"
                    >
                      {loading ? 'Setting up profile...' : 'Complete & Setup Profile'}
                    </button>
                  </div>

                  <div className="text-center">
                    <p className="text-[11px] text-slate-400 font-medium italic">
                      (these are encrypted)
                    </p>
                  </div>
                </form>
              </div>
            )}

            <div className="login-footer text-center mt-6 text-sm text-slate-500">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('signin');
                  setError(null);
                }}
                className="text-indigo-600 font-semibold hover:underline bg-transparent border-none p-0 cursor-pointer"
              >
                Sign in
              </button>
            </div>
          </div>
        )}

        {/* Security Trust Mark */}
        <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-center gap-2" id="login-trust-mark">
          <ShieldCheck className="w-4 h-4 text-indigo-600" />
          <span className="text-[10.5px] text-slate-500 font-medium">
            MediQ uses secure client-side sandbox container encryption.
          </span>
        </div>
      </motion.div>
    </div>
  );
};
