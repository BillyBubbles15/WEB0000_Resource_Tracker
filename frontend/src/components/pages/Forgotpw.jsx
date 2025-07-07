import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import { FaUser, FaLock } from "react-icons/fa";
import { IoArrowBackCircle } from "react-icons/io5";
import axios from 'axios';

import logo from '../assets/webinn.png';

const Forgotpw = () => {
    const [loading, setLoading] = useState(false);
    const [email, setemail] = useState('');
    const [randomCharacters, setRandomCharacters] = useState('');
    const [userInput, setUserInput] = useState('');
    const apiBaseUrl = process.env.REACT_APP_BASE_URL;

    const navigate = useNavigate();
    const { enqueueSnackbar } = useSnackbar();

    useEffect(() => {
        generateRandomCharacters();
    }, []);

    const generateRandomCharacters = () => {
        const characters = 'ABCDEFGHJKMNOPQRSTUVWXYZ0123456789abcdefghijkmnopqrstuvwxyz0123456789';
        let result = '';
        for (let i = 0; i < 15; i++) {
            result += characters.charAt(Math.floor(Math.random() * characters.length));
        }
        setRandomCharacters(result);
    };

    const handleConfirm = async (e) => {
        e.preventDefault();
        if (!email || !userInput) {
            enqueueSnackbar('Please fill both the fields!', { variant: 'error' });
            return;
        }
    
        if (userInput !== randomCharacters) {
            enqueueSnackbar('Incorrect Captcha!', { variant: 'error' });
            setUserInput('');
            return;
        }
    
        try {
            setLoading(true);
            const response = await axios.post(`${apiBaseUrl}/api/forgot-password`, { email });
            if (response.status >= 200 && response.status < 300) {
                enqueueSnackbar('Kindly check your email! We have sent you a link to reset your password.', { variant: 'success' });
                navigate('/');
            } else {
                enqueueSnackbar('Incorrect Email Entered!', { variant: 'error' });
                setemail('');
                setUserInput('');
            }
        } catch (error) {
            console.error('Error during forgot password process:', error);
            enqueueSnackbar('Incorrect Email Entered!', { variant: 'error' });
        } finally {
            setLoading(false);
        }
    };
    

    const navBack = (e) => {
        e.preventDefault();
        navigate('/')
    }   

    const handleKeyPress = (event) => {
        if (event.key === 'Enter') {
            handleConfirm(event); // pass the event object
        }
    };
    
    return (

                <div className='flex w-full h-screen'>
                    <div className='w-1/2 login'>
                        <img className='w-1/4 p-4' src={logo} alt="WebInn Logo" />
                    </div>
        
                    <div className='w-1/2 flex flex-col'>
                        <div className="w-full">
                            <h1 className='bg-blue-600 text-center text-white py-2 m-2 rounded-md shadow-md shadow-gray-400 text-2xl font-semibold'>Forgot Password</h1>
                        </div>
                            
                        <h1 onClick={navBack} className='flex w-fit p-2 hover:text-pink-600 hover:underline cursor-pointer'><IoArrowBackCircle size={24}/><span>Back</span></h1>
                                    
                        <div className='flex flex-1 items-center justify-center'>

                            <div className='w-1/2 max-w-md'>
                                <div className='mb-20'>
                                    <label htmlFor="captcha" className='block text-md font-semibold text-gray-700 mb-1'>Captcha:</label>
                                    <p className='text-center w-full bg-pink-600 text-white p-2 rounded-md text-2xl overflow-hidden shadow-md outline-0'><strong>{randomCharacters}</strong></p>
                                </div>
                                <div className='mb-4'>
                                    <label htmlFor="email" className='block text-md font-semibold text-gray-700 mb-1 ml-[8%]'>Email:</label>
                                    <div className='flex items-center'>
                                        <FaUser size={26} />
                                        <input onKeyDown={handleKeyPress} id="email" className='ml-2 w-full border border-gray-300 rounded-md p-3 shadow-md outline-none' value={email} type="text" placeholder='Enter Email' onChange={(e) => setemail(e.target.value)} />
                                    </div>
                                </div>
        
                                <div className='mb-4'>
                                    <label htmlFor="password" className='block text-md font-semibold text-gray-700 mb-1 ml-[8%]'>Captcha:</label>
                                    <div className='flex items-center'>
                                        <FaLock size={26} />
                                        <input onKeyDown={handleKeyPress} id="text" className='ml-2 w-full border border-gray-300 rounded-md p-3 shadow-md outline-none' value={userInput} type="text" placeholder='Enter Captcha' onChange={(e) => setUserInput(e.target.value)} />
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

export default Forgotpw;