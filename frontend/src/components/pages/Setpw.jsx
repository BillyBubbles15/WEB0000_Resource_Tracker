import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import { FaLock, FaEye, FaEyeSlash } from "react-icons/fa";
import axios from 'axios';

import logo from '../assets/webinn.png';


const Setpw = () => {
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showPassword1, setShowPassword1] = useState(false);
    const [newPassword, setNewPassword] = useState('');
    const [newPasswordAgain, setNewPasswordAgain] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [name, setName] = useState('');
    const [authlevel, setAuthlevel] = useState('');
    const apiBaseUrl = process.env.REACT_APP_BASE_URL;
    
    const navigate = useNavigate();
    const { enqueueSnackbar } = useSnackbar();
    const location = useLocation();

    useEffect(() => {
        const queryParams = new URLSearchParams(location.search);
        const emailFromURL = queryParams.get('EmpEmail');
        const PhoneFromURL = queryParams.get('EmpPhone');
        const nameFromURL = queryParams.get('EmpFirstName');
        const authlevelFromURL = queryParams.get('EmpAuthLevel');
        
        setEmail(emailFromURL);
        setPhone(PhoneFromURL);
        setName(nameFromURL);
        setAuthlevel(authlevelFromURL);
        
    }, [location.search, navigate, enqueueSnackbar]);

    const validatePassword = (password) => {
        const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
        return passwordRegex.test(password);
    };

    const handleConfirm = async (e) => {
        e.preventDefault();

        if (newPassword !== newPasswordAgain) {
            enqueueSnackbar('Passwords do not match', { variant: 'error' });
            return;
        }
        
        if (newPassword.length <= 7){
            enqueueSnackbar('Password should be atleast 8 characters', { variant: 'error' });
        }

        if (!validatePassword(newPassword)) {
            enqueueSnackbar('Password must contain at least one capital letter, one number, and one special character', { variant: 'error' });
            return;
        }

        try {
            setLoading(true);
            const response = await axios.post(`${apiBaseUrl}/api/reset-password`, {
                email,
                name,
                authlevel,
                newPassword,
                phone,
            });

            if (response.status === 200) {
                enqueueSnackbar('Password set successfully!', { variant: 'success' });
                navigate('/');
            } else {
                enqueueSnackbar('Failed to Reset Password and Register User', { variant: 'error' });
            }
        } catch (error) {
            console.error('Error during password reset and user registration:', error);
            enqueueSnackbar('An Error Occurred! Please Try Again', { variant: 'error' });
        }
        finally{
            setLoading(false);
        }
    };

    const handleKeyPress = (event) => {
        if (event.key === 'Enter') {
            handleConfirm(event);
        }
    };


    return (
        <div className='flex w-full h-screen'>
        <div className='w-1/2 login'>
            <img className='w-1/4 p-4' src={logo} alt="WebInn Logo" />
        </div>

        <div className='w-1/2 flex flex-col'>
            <div className="w-full">
                <h1 className='bg-blue-600 text-center text-white py-2 m-2 rounded-md shadow-md shadow-gray-400 text-2xl font-semibold'>Reset Password</h1>
            </div>
                        
            <div className='flex flex-1 items-center justify-center'>
                <div className='w-1/2 max-w-md'>
                    <div className='mb-4'>
                        <label htmlFor="email" className='block text-md font-semibold text-gray-700 mb-1 ml-[8%]'>New Password:</label>
                        <div className='flex items-center relative'>
                            <FaLock size={26} />
                            <input onKeyDown={handleKeyPress} id="email" className='ml-2 w-full border border-gray-300 rounded-md p-3 shadow-md outline-none' value={newPassword} type={showPassword ? 'text' : 'password'} placeholder='Enter Password' onChange={(e) => setNewPassword(e.target.value)} />
                            <button type="button" className="absolute right-3" onClick={() => setShowPassword(prev => !prev)} > {showPassword ? <FaEyeSlash /> : <FaEye />} </button>
                        </div>
                    </div>

                    <div className='mb-4'>
                        <label htmlFor="password" className='block text-md font-semibold text-gray-700 mb-1 ml-[8%]'>Confirm Password:</label>
                        <div className='flex items-center relative'>
                            <FaLock size={26} />
                            <input onKeyDown={handleKeyPress} id="text" className='ml-2 w-full border border-gray-300 rounded-md p-3 shadow-md outline-none' value={newPasswordAgain} type={showPassword1 ? 'text' : 'password'} placeholder='Re-Enter Password' onChange={(e) => setNewPasswordAgain(e.target.value)} />
                            <button type="button" className="absolute right-3" onClick={() => setShowPassword1(prev => !prev)} > {showPassword1 ? <FaEyeSlash /> : <FaEye />} </button>
                        </div> 
                    </div>

                    <br />
                    <div className="flex justify-center">
                        <button onClick={handleConfirm} disabled={loading} className={`px-8 py-2 rounded-sm text-white shadow-md ${ loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-900' }`} > {loading ? 'Processing...' : 'Confirm'} </button>
                    </div>
                </div>
            </div>
        </div>
    </div>

    );
};

export default Setpw;