import React, { useState, useEffect } from 'react';
import { useSnackbar } from 'notistack';
import axios from 'axios';
import Select from 'react-select';

import { FaTrash } from "react-icons/fa";
import { MdEditSquare, MdSearch } from "react-icons/md";
import { IoCaretForwardOutline, IoCaretBack } from "react-icons/io5";

import L1Layout from '../../Navbar/L1/L1Layout';

const L1MCEmployees = () => {
    const { enqueueSnackbar } = useSnackbar();
    const apiBaseUrl = process.env.REACT_APP_BASE_URL;
    const Token = localStorage.getItem('token');
    
    const [isLoading, setIsLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 20;

    const [EmpFirstName, setEmpFirstName] = useState('');
    const [EmpLastName, setEmpLastName] = useState('');
    const [EmpPhone, setEmpPhone] = useState('');
    const [EmpEmail, setEmpEmail] = useState('');
    const [EmpAuthLevel, setEmpAuthLevel] = useState('');
    const [EmpGroups, setEmpGroups] = useState('');
    const [selectedApprover, setSelectedApprover] = useState('');
    const [approverPhone, setApproverPhone] = useState('');
    const [editingEmployee, setEditingEmployee] = useState(null);
    const [employees, setEmployees] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [filteredEmployees, setFilteredEmployees] = useState([]);

    const isActionDisabled = (employee) => {
        // Disable if auth level is L2
        const isL2 = employee.EmpAuthLevel === 'L2';
        return isL2;
    };

    useEffect(() => {
        const fetchEmployees = async () => {
            setIsLoading(true);
            try {
                const response = await axios.get(`${apiBaseUrl}/api/visitees`, {
                    headers: {
                      Authorization: `Bearer ${Token}`
                    }
                  });
                setEmployees(response.data);
                setFilteredEmployees(response.data);
            } catch (error) {
                console.error('Error:', error);
                enqueueSnackbar('Failed to fetch employees!', { variant: 'error' });
            } finally {
                setIsLoading(false);
            }
        };
        fetchEmployees();
    }, [enqueueSnackbar, apiBaseUrl, Token]);

    const approverOptions = [
        { value: 'Unauthorized', label: 'Unauthorized', phone: '' },
        ...filteredEmployees.map(employee => ({
            value: `${employee.EmpFirstName} ${employee.EmpLastName}`,
            label: `${employee.EmpFirstName} ${employee.EmpLastName}`,
            phone: employee.EmpPhone,
        }))
    ];

    const handleApproverChange = (selectedOption) => {
        setSelectedApprover(selectedOption?.value || '');
        setApproverPhone(selectedOption?.value === 'Unauthorized' ? '' : selectedOption?.phone || '');
    };

    const resetForm = () => {
        setEmpFirstName('');
        setEmpLastName('');
        setEmpPhone('');
        setEmpEmail('');
        setEmpAuthLevel('');
        setEmpGroups('');
        setSelectedApprover('');
        setApproverPhone('');
        setEditingEmployee(null);
    };

    useEffect(() => {
        if (editingEmployee) {
            setEmpFirstName(editingEmployee.EmpFirstName);
            setEmpLastName(editingEmployee.EmpLastName);
            setEmpPhone(editingEmployee.EmpPhone);
            setEmpEmail(editingEmployee.EmpEmail);
            setEmpAuthLevel(editingEmployee.EmpAuthLevel);
            setEmpGroups(editingEmployee.EmpGroups);
            setSelectedApprover(editingEmployee.ApproverName || '');
            setApproverPhone(editingEmployee.ApproverPhone || '');
        }
    }, [editingEmployee]);

    useEffect(() => {
        const filtered = employees.filter(employee =>
            employee.EmpAuthLevel !== 'Admin' && (
                employee.EmpFirstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                employee.EmpLastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                employee.EmpPhone.includes(searchQuery) ||
                employee.EmpEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
                employee.EmpAuthLevel.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (employee.EmpGroups && employee.EmpGroups.includes(searchQuery))
            )
        );
        // Sort by AuthLevel: L1 > L2 > L3 > Reception > Security
        const authLevelOrder = { 'L1': 1, 'L2': 2};
        filtered.sort((a, b) => authLevelOrder[a.EmpAuthLevel] - authLevelOrder[b.EmpAuthLevel]);
        setFilteredEmployees(filtered);
        setCurrentPage(1);
    }, [searchQuery, employees]);

    const editEmployee = (id) => {
        const employeeToEdit = employees.find(employee => employee.id === id);
        setEditingEmployee(employeeToEdit);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!EmpFirstName || !EmpLastName || !EmpPhone || !EmpEmail || !EmpAuthLevel) {
            enqueueSnackbar('Please fill all the fields!', { variant: 'error' });
            return;
        }

        setIsLoading(true);
        try {
            const employeeData = {
                EmpFirstName, 
                EmpLastName,
                EmpPhone,
                EmpEmail,
                EmpAuthLevel,
                EmpGroups,
                ApproverName: selectedApprover,
                ApproverPhone: selectedApprover === 'Unauthorized' ? '' : approverPhone
            };

            let response;
            if (editingEmployee) {
                response = await axios.put(`${apiBaseUrl}/api/visitees/${editingEmployee.id}`, employeeData, {
                    headers: {
                        Authorization: `Bearer ${Token}`
                    }
                });
                setEmployees(employees.map(emp => 
                    emp.id === editingEmployee.id ? response.data : emp
                ));
                enqueueSnackbar('Employee Details Updated Successfully! Notification email sent.', { variant: 'success' });
            } else {
                response = await axios.post(`${apiBaseUrl}/api/visitees`, employeeData, {
                    headers: {
                        Authorization: `Bearer ${Token}`
                    }
                });
                setEmployees([...employees, response.data]);
                enqueueSnackbar('Employee Added Successfully!', { variant: 'success' });
                window.location.reload();
            }
            resetForm();
        } catch (error) {
            console.error('Error:', error);
            if (error.response && error.response.status === 400) {
                enqueueSnackbar('Employee with this email already exists!', { variant: 'error' });
            } else {
                enqueueSnackbar(error.response?.data?.message || 'Connection Error!', { variant: 'error' });
            }
        } finally {
            setIsLoading(false);
        }
    };


    // Modify the deleteEmployee function
    const deleteEmployee = async (id) => {
        if (!window.confirm('Are you sure you want to delete this employee? A notification email will be sent to them.')) return;
        
        if (isNaN(id) || id <= 0) {
            enqueueSnackbar('Invalid employee ID', { variant: 'error' });
            return;
        }
        
        setIsLoading(true);
        try {
            await axios.delete(`${apiBaseUrl}/api/visitees/${id}`, {
                headers: {
                    Authorization: `Bearer ${Token}`
                }
            });
            setEmployees(employees.filter(emp => emp.id !== id));
            enqueueSnackbar('Employee deleted successfully! Notification email sent.', { 
                variant: 'success',
                autoHideDuration: 3000 
            });
        } catch (error) {
            console.error('Error:', error);
            enqueueSnackbar(error.response?.data?.error || 'Failed to delete employee!', { variant: 'error' });
        } finally {
            setIsLoading(false);
        }
    };

    const handleCancel = (e) => {
        e.preventDefault();
        resetForm();
    };

    const handleSearchInputChange = (e) => {
        setSearchQuery(e.target.value);
    };

    // Pagination logic
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredEmployees.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredEmployees.length / itemsPerPage);

    const paginate = (pageNumber) => setCurrentPage(pageNumber);

    // Function to get row background color based on auth level
    const getRowColor = (authLevel) => {
        switch(authLevel) {
            case 'L1': return 'bg-sky-100';
            case 'L2': return 'bg-green-100';
            default: return 'bg-white';
        }
    };

    return (
        <L1Layout activePage="L1_MC_Employees">

            <div className='p-6 ml-[20%] w-[77%] relative top-8 bg-gradient-to-r from-blue-600 to-blue-800 text-white rounded-lg shadow-md mb-6'>
              <h1 className='text-3xl font-bold'>Company Employees</h1>
              <p className='mt-2 opacity-90'>View, add & edit employee details based on organisational structure</p>
            </div>

            <form className='ml-[20%] p-4 bg-white border border-gray-200 relative rounded-md overflow-hidden shadow-lg w-[77%] justify-center top-8'>
                <h1 className='text-2xl mb-1 font-semibold'>{editingEmployee ? 'Edit Employee Details' : 'Add Employees'}</h1>
                <hr /><hr /><br />
                
                <div className='flex justify-start w-full'>
                    <div className='mx-4 w-1/3'>
                        <label className='block' htmlFor="Name">First Name:</label>
                        <input className='border w-full border-gray-400 rounded-md p-2 overflow-hidden shadow-md outline-none' type="text" placeholder='Enter First Name' value={EmpFirstName} onChange={(e) => setEmpFirstName(e.target.value)}disabled={editingEmployee && isActionDisabled(editingEmployee)}/>
                    </div>
                    <div className='mx-4 w-1/3'>
                        <label className='block' htmlFor="Name">Last Name:</label>
                        <input className='border w-full border-gray-400 rounded-md p-2 overflow-hidden shadow-md outline-none' type="text" placeholder='Enter Last Name' value={EmpLastName} onChange={(e) => setEmpLastName(e.target.value)}disabled={editingEmployee && isActionDisabled(editingEmployee)}/>
                    </div>
                    <div className='mx-4 w-1/3'>
                        <label className='block' htmlFor="Name">Mobile Number:</label>
                        <input minLength={10} maxLength={10} type="number" pattern="[0-9]*" placeholder="Enter Phone Number" value={EmpPhone} onChange={(e) => {if (e.target.value.length <= 10 && /^\d*$/.test(e.target.value)) {setEmpPhone(e.target.value);}}} className="border w-full border-gray-400 rounded-md p-2 overflow-hidden shadow-md outline-none" disabled={editingEmployee && isActionDisabled(editingEmployee)}/>
                    </div>
                </div>

                <br />
                
                <div className='flex justify-start w-full'>
                    <div className='mx-4 w-1/3'>
                        <label className='block' htmlFor="email">Email ID:</label>
                        <input className='border w-full border-gray-400 rounded-md p-2 overflow-hidden shadow-md outline-none' type="text" placeholder='Enter Email ID' value={EmpEmail} onChange={(e) => setEmpEmail(e.target.value)}disabled={editingEmployee && isActionDisabled(editingEmployee)}/>
                    </div>
                    <div className='mx-4 w-1/3'>
                        <label className='block' htmlFor="Name">Authorization Level:</label>
                        <select className='border w-full border-gray-400 rounded-md p-2 overflow-hidden shadow-md outline-none' value={EmpAuthLevel} onChange={(e) => setEmpAuthLevel(e.target.value)} name="auth" id="auth"disabled={editingEmployee && isActionDisabled(editingEmployee)}>
                            <option value="" disabled>Select Authorization Level</option>
                            <option value="L1">L1 Employee</option>
                            <option value="L2">L2 Employee</option>
                            <option value="L3">L3 Employee</option>
                            <option value="Reception">Reception</option>
                            <option value="Security">Security</option>
                        </select>
                    </div>
                    <div className='mx-4 w-1/3'>
                        <label className='block' htmlFor="Name">Premise Leave Approver:</label>
                        <Select className='outline-none shadow-md border w-full border-gray-400 rounded-md' key={`select-${selectedApprover}`} options={approverOptions} value={approverOptions.find(option => option.value === selectedApprover)} onChange={handleApproverChange} placeholder="Select Person" isClearable menuPortalTarget={document.body} styles={{ menuPortal: base => ({ ...base, zIndex: 9999 })}}isDisabled={editingEmployee && isActionDisabled(editingEmployee)}/>
                    </div>
                </div>
                
                <div className='flex mt-14 justify-center'>
                    <button onClick={handleSubmit} disabled={isLoading || (editingEmployee && isActionDisabled(editingEmployee))}className={`mx-2 py-2 px-5 ${isLoading || (editingEmployee && isActionDisabled(editingEmployee)) ? 'bg-gray-500 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-900'} overflow-hidden shadow-md text-white rounded-sm`}>{isLoading ? 'Processing...' : (editingEmployee ? 'Update' : 'Submit')}</button>
                    <button onClick={handleCancel} disabled={isLoading}className={`mx-2 py-2 px-5 ${    isLoading ? 'bg-gray-300' : 'bg-pink-600 hover:bg-pink-800'} overflow-hidden shadow-md text-white rounded-sm`}>Cancel</button>
                </div>
                <br />
            </form>

            <br /><br /><br />
            <div className='ml-[20%] p-4 bg-white rounded-md border border-gray-200 relative overflow-hidden shadow-lg w-[77%] justify-center'>
                <div className='flex'>
                    <h1 className='text-2xl w-4/5 mt-[1.25%] font-semibold'>Employee List</h1>
                    <div className='flex w-1/4'> 
                        <MdSearch size={40}/>
                        <input type="text" value={searchQuery} onChange={handleSearchInputChange} className='border w-full border-gray-300 rounded-md mb-2 p-2 overflow-hidden shadow-md outline-none' placeholder='Search' />
                    </div>
                </div>  
                <hr /><hr /><br />
                
                {isLoading ? (
                    <div className="flex justify-center items-center h-64">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
                    </div>
                ) : (
                    <>
                        <div className="max-h-[500px] overflow-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-black sticky top-0">
                                    <tr className='text-white'>
                                        <th className="px-6 py-3 text-center border text-sm whitespace-nowrap font-medium uppercase tracking-wider">#</th>
                                        <th className="px-6 py-3 text-center border text-sm whitespace-nowrap font-medium uppercase tracking-wider">First Name</th>
                                        <th className="px-6 py-3 text-center border text-sm whitespace-nowrap font-medium uppercase tracking-wider">Last Name</th>
                                        <th className="px-6 py-3 text-center border text-sm whitespace-nowrap font-medium uppercase tracking-wider">Phone</th>
                                        <th className="px-6 py-3 text-center border text-sm whitespace-nowrap font-medium uppercase tracking-wider">Email</th>
                                        <th className="px-6 py-3 text-center border text-sm whitespace-nowrap font-medium uppercase tracking-wider">Auth Level</th>
                                        <th className="px-6 py-3 text-center border text-sm whitespace-nowrap font-medium uppercase tracking-wider">Leave Approver</th>
                                        <th className="px-4 py-3 text-center border text-sm whitespace-nowrap font-medium uppercase tracking-wider">Edit</th>
                                        <th className="px-4 py-3 text-center border text-sm whitespace-nowrap font-medium uppercase tracking-wider"><FaTrash size={18}/></th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white">
                                    {currentItems.length > 0 ? (
                                        currentItems.map(employee => (
                                            <tr className={`border border-gray-300 cursor-pointer hover:bg-blue-300 ${getRowColor(employee.EmpAuthLevel)}`} key={employee.id}>
                                                <td className="px-6 border text-center border-gray-300 whitespace-nowrap py-1">#{employee.id}</td>
                                                <td className="px-6 border border-gray-300 whitespace-nowrap py-1">{employee.EmpFirstName}</td>
                                                <td className="px-6 border border-gray-300 whitespace-nowrap py-1">{employee.EmpLastName}</td>
                                                <td className="px-6 border border-gray-300 whitespace-nowrap py-1">{employee.EmpPhone}</td>
                                                <td className="px-6 border border-gray-300 whitespace-nowrap py-1">{employee.EmpEmail}</td>
                                                <td className="px-6 border border-gray-300 whitespace-nowrap py-1">{employee.EmpAuthLevel}</td>
                                                <td className="px-6 border border-gray-300 whitespace-nowrap py-1">{employee.ApproverName || 'Unauthorized'}</td>
                                                <td onClick={() => !isLoading && !isActionDisabled(employee) && editEmployee(employee.id)} className={`px-6 border border-gray-300 py-1 ${isLoading || isActionDisabled(employee) ? 'cursor-not-allowed text-gray-400' : 'cursor-pointer hover:bg-blue-600 hover:text-white'}`}><MdEditSquare size={18}/></td>
                                                <td className='hover:bg-pink-600 hover:text-gray-100 border border-gray-300 px-6  py-1' onClick={() => !isLoading && deleteEmployee(employee.id)}><FaTrash size={16}/></td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr><td colSpan="8" className="text-center py-4">No employees found</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex justify-center items-center mt-4">
                            <button onClick={() => paginate(currentPage - 1)} disabled={currentPage === 1 || isLoading}className={`mx-1 p-2 rounded ${currentPage === 1 || isLoading ? 'bg-gray-300 text-white cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-800'}`}><IoCaretBack size={20}/></button>
                            <span className="mx-4 px-3 py-2 bg-gray-100 rounded">{currentPage} / {totalPages}</span>
                            <button onClick={() => paginate(currentPage + 1)} disabled={currentPage === totalPages || isLoading}className={`mx-1 p-2 rounded ${currentPage === totalPages || isLoading ? 'bg-gray-300 text-white cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-800'}`}><IoCaretForwardOutline size={20}/></button>
                        </div>
                    </>
                )}
            </div> 
            <br /><br />
        </L1Layout>
    );
};

export default L1MCEmployees;