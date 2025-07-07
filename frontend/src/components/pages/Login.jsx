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

            <div className='w-1/2 flex flex-col'>
                <div className="w-full">
                    <h1 className='bg-blue-600 text-center text-white py-2 m-2 rounded-md shadow-md shadow-gray-400 text-2xl font-semibold'>Login</h1>
                </div>

                <div className='flex flex-1 items-center justify-center'>
                    <div className='w-1/2 max-w-md'>
                        <div className='mb-4'>
                            <label htmlFor="email" className='block text-md font-semibold text-gray-700 mb-1 ml-[8%]'>Email:</label>
                            <div className='flex items-center'>
                                <FaUser size={26} />
                                <input onKeyDown={handleKeyPress} id="email" className='ml-2 w-full border border-gray-300 rounded-md p-3 shadow-md outline-none' value={email} type="text" placeholder='Enter Email' onChange={(e) => setEmail(e.target.value)} />
                            </div>
                        </div>

                        <div className='mb-2'>
                            <label htmlFor="password" className='block text-md font-semibold text-gray-700 mb-1 ml-[8%]'>Password:</label>
                            <div className='flex items-center relative'>
                                <FaLock size={26} />
                                <input onKeyDown={handleKeyPress} id="password" className='ml-2 w-full border border-gray-300 rounded-md p-3 shadow-md outline-none pr-10' value={password} type={showPassword ? 'text' : 'password'} placeholder='Enter Password' onChange={(e) => setPassword(e.target.value)} />
                                <button type="button" className="absolute right-3" onClick={() => setShowPassword(prev => !prev)} > {showPassword ? <FaEyeSlash /> : <FaEye />} </button>
                            </div>
                        </div>

                        <div className='text-right mb-6'>
                            <span onClick={forgotpw} className='text-sm underline text-blue-600 hover:text-pink-600 cursor-pointer'> Forgot Password? </span>
                        </div>
        
                        <div className="flex justify-center">
                            <button onClick={handleLogin} className='px-8 py-2 rounded-sm text-white bg-blue-600 hover:bg-blue-900 shadow-md'>Login</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Login;