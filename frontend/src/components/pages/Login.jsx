import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import { FaUser, FaLock, FaEye, FaEyeSlash } from "react-icons/fa";

import axios from 'axios';

import logo from '../assets/webinn.png';

const Login = () => {
    const [email, setEmail] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [password, setPassword] = useState('');
    const navigate = useNavigate();
    const { enqueueSnackbar } = useSnackbar();
    const apiBaseUrl = process.env.REACT_APP_BASE_URL;

    useEffect(() => {
        const token = localStorage.getItem('token');
        const auth = localStorage.getItem('auth');
        const WEB0000_Resource_Tracker_DashboardUrl = localStorage.getItem('WEB0000_Resource_Tracker_DashboardUrl')
    
        if (token && auth && WEB0000_Resource_Tracker_DashboardUrl) {
            navigate(WEB0000_Resource_Tracker_DashboardUrl);
            enqueueSnackbar('Welcome Back!', { variant: 'success' });
        }
    }, [navigate, enqueueSnackbar]);

    const handleLogin = async () => {
        if (!email || !password) {
            enqueueSnackbar('Please fill all the fields!', { variant: 'error' });
        }
        else {
            try {
                const response = await axios.post(`${apiBaseUrl}/api/login`, { email, password });
                if (response.status >= 200 && response.status < 300) {
                    const { WEB0000_Resource_Tracker_DashboardUrl, name, auth, token, phone } = response.data;
                    localStorage.setItem('email', email);
                    localStorage.setItem('name', name);
                    localStorage.setItem('token', token);
                    localStorage.setItem('auth', auth)
                    localStorage.setItem('phone', phone)
                    localStorage.setItem('WEB0000_Resource_Tracker_DashboardUrl',WEB0000_Resource_Tracker_DashboardUrl)
                    enqueueSnackbar('Logged in successfully!', { variant: 'success' });
                    navigate(WEB0000_Resource_Tracker_DashboardUrl);
                } else {
                    enqueueSnackbar('Incorrect Login Credentials!', { variant: 'error' });
                    setEmail('');
                    setPassword('');
                }
            } catch (error) {
                console.error('Error during login:', error);
                if (error.response && error.response.status === 401) {
                    enqueueSnackbar('Incorrect Login Credentials!', { variant: 'error' });
                } else {
                    enqueueSnackbar('An Error Occurred During Login!', { variant: 'error' });
                }
            }
        }
    };

    const forgotpw = () => {
        navigate('/forgotpw');
    };

    const handleKeyPress = (event) => {
        if (event.key === 'Enter') {
            handleLogin();
        }
    };

    return (
        <div className='flex w-full h-screen'>
            <div className='w-1/2 login'>
                <img className='w-1/4 p-4' src={logo} alt="WebInn Logo" />
            </div>

            <div className='w-1/2 flex flex-col items-center justify-center bg-[#f8f9fb] px-8'>
                <div className="w-full max-w-[420px] mb-8 text-center">
                    <h1 className="text-3xl font-bold text-blue-600 tracking-tight">Login</h1>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-blue-600" aria-hidden />
                </div>

                <div className="w-full max-w-[420px] bg-white border border-gray-200 rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.08)] px-10 py-10">
                    <div className='mb-6'>
                        <label htmlFor="email" className='block text-sm font-medium text-gray-600 mb-2'>
                            Email
                        </label>
                        <div className='relative'>
                            <FaUser
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                                size={16}
                            />
                            <input
                                onKeyDown={handleKeyPress}
                                id="email"
                                className='w-full border border-gray-200 rounded-lg py-3 pl-10 pr-4 text-gray-800 placeholder:text-gray-400 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all'
                                value={email}
                                type="text"
                                placeholder='Enter Email'
                                onChange={(e) => setEmail(e.target.value)}
                                autoComplete="email"
                            />
                        </div>
                    </div>

                    <div className='mb-2'>
                        <label htmlFor="password" className='block text-sm font-medium text-gray-600 mb-2'>
                            Password
                        </label>
                        <div className='relative'>
                            <FaLock
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                                size={16}
                            />
                            <input
                                onKeyDown={handleKeyPress}
                                id="password"
                                className='w-full border border-gray-200 rounded-lg py-3 pl-10 pr-11 text-gray-800 placeholder:text-gray-400 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all'
                                value={password}
                                type={showPassword ? 'text' : 'password'}
                                placeholder='Enter Password'
                                onChange={(e) => setPassword(e.target.value)}
                                autoComplete="current-password"
                            />
                            <button
                                type="button"
                                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                                {showPassword ? <FaEyeSlash size={17} /> : <FaEye size={17} />}
                            </button>
                        </div>
                    </div>

                    <div className='text-right mb-8 mt-3'>
                        <button
                            type="button"
                            onClick={forgotpw}
                            className='text-sm text-blue-600 underline hover:text-blue-800 bg-transparent border-0 p-0 cursor-pointer'
                        >
                            Forgot Password?
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={handleLogin}
                        className='w-full py-3.5 rounded-full text-white text-base font-semibold bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-200/80 transition-colors'
                    >
                        Login
                    </button>
                </div>
            </div>
        </div>
    );
}

export default Login;