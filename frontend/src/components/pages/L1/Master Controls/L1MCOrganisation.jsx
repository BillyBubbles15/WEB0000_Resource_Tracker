import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useSnackbar } from 'notistack';

import L1Layout from '../../Navbar/L1/L1Layout';

const L1MCOrganisation = () => {
  const { enqueueSnackbar } = useSnackbar();
  const apiBaseUrl = process.env.REACT_APP_BASE_URL;
  const Token = localStorage.getItem('token');

  const [company, setCompany] = useState({
    companyName: '',
    companyType: '',
    companyAddress: '',
    email: '',
    contact: '',
    registrationType: '',
    registrationNumber: '',
    msmeUdyamRegNo: '',
    bankName: '',
    bankBranch: '',
    accountNumber: '',
    accountType: '',
    ifscCode: '',
    companyLogo: '',
    signatoryImage: '',
    stampImage: ''
  });

  const [loading, setLoading] = useState(true);

  const fetchCompany = useCallback(async () => {
    try {
      const response = await axios.get(`${apiBaseUrl}/api/company_details`, {
        headers: {
          Authorization: `Bearer ${Token}`
        }
      });
      if (response.data.length > 0) {
        setCompany(response.data[0]); // Use the first company if exists
      }
      setLoading(false);
    } catch (error) {
      enqueueSnackbar('Error fetching company details', { variant: 'error' });
      console.error('Error fetching company:', error);
      setLoading(false);
    }
  }, [apiBaseUrl, Token, enqueueSnackbar]);

  useEffect(() => {
    fetchCompany();
  }, [fetchCompany]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setCompany(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImageUpload = async (e, fieldName) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) { // 2MB limit
      enqueueSnackbar('Image size should be less than 2MB', { variant: 'error' });
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result.split(',')[1];
      setCompany(prev => ({
        ...prev,
        [fieldName]: base64String
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (company._id) {
        // Update existing company
        await axios.put(`${apiBaseUrl}/api/company_details/${company._id}`, company, {
          headers: {
            Authorization: `Bearer ${Token}`
          }
        });
        enqueueSnackbar('Company details updated successfully', { variant: 'success' });
      } else {
        // Create new company (only if none exists)
        await axios.post(`${apiBaseUrl}/api/company_details`, company, {
          headers: {
            Authorization: `Bearer ${Token}`
          }
        });
        enqueueSnackbar('Company details saved successfully', { variant: 'success' });
      }
      fetchCompany(); // Refresh data
    } catch (error) {
      enqueueSnackbar('Error saving company details', { variant: 'error' });
      console.error('Error saving company:', error);
    }
  };

  // Add this function for resetting the form
  const handleReset = () => {
    setCompany({
      companyName: '',
      companyType: '',
      companyAddress: '',
      email: '',
      contact: '',
      registrationType: '',
      registrationNumber: '',
      msmeUdyamRegNo: '',
      bankName: '',
      bankBranch: '',
      accountNumber: '',
      accountType: '',
      ifscCode: '',
      companyLogo: '',
      signatoryImage: '',
      stampImage: ''
    });
  };

  if (loading) {
    return (
      <L1Layout activePage="L1_MC_Organisation">
        <div className="w-[77%] ml-[20%] relative top-8">
          <div className="bg-white rounded-md shadow-md p-6 border border-gray-100 text-center">
            Loading company details...
          </div>
        </div>
      </L1Layout>
    );
  }

  return (
    <L1Layout activePage="L1_MC_Organisation">
      <div className="w-[77%] ml-[20%] relative top-8">
        <div className='p-6 bg-gradient-to-r from-pink-600 to-pink-800 text-white rounded-lg shadow-md mb-6'>
          <h1 className='text-3xl font-bold'>Company Details</h1>
          <p className='mt-2 opacity-90'>{company._id ? 'Find your company details, bank details & edit them' : 'Enter your company details & bank details'}</p>
        </div>
        
        {/* Form Section */}
        <div className="bg-white rounded-md shadow-md p-6 border border-gray-100">
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Company Information */}
              <div className="space-y-4 bg-blue-50 p-4 rounded-md shadow-sm">
                <h2 className="text-lg font-semibold text-gray-700 mb-4 pb-2 border-b border-gray-300">Company Information</h2>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="companyName">Company Name <span className="text-red-500">*</span></label>
                  <input className="w-full px-3 py-2 rounded-md shadow-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent" id="companyName" name="companyName" type="text" value={company.companyName} onChange={handleChange} placeholder="Enter company name" required />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="companyType">Nature of Business <span className="text-red-500">*</span></label>
                  <input className="w-full px-3 py-2 rounded-md shadow-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent" id="companyType" name="companyType" type="text" value={company.companyType} onChange={handleChange} placeholder="e.g. Software Development, Manufacturing" required />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="companyAddress">Company Address <span className="text-red-500">*</span></label>
                  <textarea className="w-full px-3 py-2 rounded-md shadow-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent" id="companyAddress" name="companyAddress" rows="3" value={company.companyAddress} onChange={handleChange} placeholder="Enter full address" required />
                </div>

                {/* Company Logo Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="companyLogo">Company Logo</label>
                  <input type="file" id="companyLogo" accept="image/*" onChange={(e) => handleImageUpload(e, 'companyLogo')} className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"/>
                  {company.companyLogo && (
                    <div className="mt-2">
                      <img src={`data:image/png;base64,${company.companyLogo}`} alt="Company Logo Preview" className="h-20 w-20 object-contain border border-gray-300 rounded"/>
                    </div>
                  )}
                </div>
              </div>

              {/* Contact Information */}
              <div className="space-y-4 bg-blue-50 p-4 rounded-md shadow-sm">
                <h2 className="text-lg font-semibold text-gray-700 mb-4 pb-2 border-b border-gray-300">Contact Information</h2>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="email">Email <span className="text-red-500">*</span></label>
                  <input className="w-full px-3 py-2 rounded-md shadow-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent" id="email" name="email" type="email" value={company.email} onChange={handleChange} placeholder="Enter email address" required />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="contact">Contact Number <span className="text-red-500">*</span></label>
                  <input className="w-full px-3 py-2 rounded-md shadow-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent" id="contact" name="contact" type="tel" value={company.contact} onChange={handleChange} placeholder="Enter contact number" required />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="registrationType">Registration Type <span className="text-red-500">*</span></label>
                  <select className="w-full px-3 py-2 rounded-md shadow-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent" id="registrationType" name="registrationType" value={company.registrationType === 'Other' ? 'Other' : company.registrationType.startsWith('Other - ') ? 'Other' : company.registrationType} onChange={(e) => {
                      const selectedValue = e.target.value;
                      if (selectedValue !== 'Other') {setCompany(prev => ({...prev,registrationType: selectedValue}));
                      } else {
                        setCompany(prev => ({...prev,registrationType: 'Other - '}));
                      }
                    }} required>
                    <option value="">Select Registration Type</option>
                    <option value="GST">GST</option>
                    <option value="PAN">PAN</option>
                    <option value="Other">Other</option>
                  </select>
                  
                  {company.registrationType.startsWith('Other') && (
                    <div className="mt-2">
                      <input className="w-full px-3 py-2 rounded-md shadow-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent" type="text" value={company.registrationType.replace('Other - ', '')} onChange={(e) => {setCompany(prev => ({...prev,registrationType: e.target.value ? `Other - ${e.target.value}` : 'Other'}));}}placeholder="Specify document type (e.g. Trade License)"required/>
                    </div>
                  )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="registrationNumber">
                      {company.registrationType.startsWith('Other - ') ? 
                        `${company.registrationType.replace('Other - ', '')} Number` : 
                        company.registrationType ? `${company.registrationType} Number` : "Registration Number"} 
                      <span className="text-red-500">*</span>
                    </label>
                    <input 
                      className="w-full px-3 py-2 rounded-md shadow-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent" 
                      id="registrationNumber" 
                      name="registrationNumber" 
                      type="text" 
                      value={company.registrationNumber} 
                      onChange={handleChange} 
                      placeholder="Enter registration/document number" 
                      required 
                    />
                  </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="msmeUdyamRegNo">MSME / UDYAM REG. NO</label>
                  <input className="w-full px-3 py-2 rounded-md shadow-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent" id="msmeUdyamRegNo" name="msmeUdyamRegNo" type="text" value={company.msmeUdyamRegNo} onChange={handleChange} placeholder="Enter MSME/Udyam number" />
                </div>
              </div>

              {/* Bank Information */}
              <div className="md:col-span-2 space-y-4 bg-blue-50 p-4 rounded-md shadow-sm">
                <h2 className="text-lg font-semibold text-gray-700 mb-4 pb-2 border-b border-gray-300">Bank Information</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="bankName">Bank Name <span className="text-red-500">*</span></label>
                    <input className="w-full px-3 py-2 rounded-md shadow-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent" id="bankName" name="bankName" type="text" value={company.bankName} onChange={handleChange} placeholder="Enter bank name" required />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="bankBranch">Bank Branch <span className="text-red-500">*</span></label>
                    <input className="w-full px-3 py-2 rounded-md shadow-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent" id="bankBranch" name="bankBranch" type="text" value={company.bankBranch} onChange={handleChange} placeholder="Enter branch name" required />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="accountNumber">Account Number <span className="text-red-500">*</span></label>
                    <input className="w-full px-3 py-2 rounded-md shadow-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent" id="accountNumber" name="accountNumber" type="text" value={company.accountNumber} onChange={handleChange} placeholder="Enter account number" required />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="accountType">Account Type <span className="text-red-500">*</span></label>
                    <select className="w-full px-3 py-2 rounded-md shadow-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent" id="accountType" name="accountType" value={company.accountType} onChange={handleChange} required>
                        <option value="">Select Account Type</option>
                        <option value="Savings Account">Savings Account</option>
                        <option value="Current Account">Current Account</option>
                        <option value="Salary Account">Salary Account</option>
                        <option value="NRE">NRE (Non-Resident External)</option>
                        <option value="NRO">NRO (Non-Resident Ordinary)</option>
                        <option value="FCNR">FCNR (Foreign Currency Non-Resident)</option>
                        <option value="Fixed Deposit">Fixed Deposit</option>
                        <option value="Recurring Deposit">Recurring Deposit</option>
                        <option value="Cash Credit">Cash Credit</option>
                        <option value="Overdraft">Overdraft</option>
                        <option value="Loan Account">Loan Account</option>
                        <option value="Joint Account">Joint Account</option>
                        <option value="Minor Account">Minor Account</option>
                        <option value="Trust Account">Trust Account</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="ifscCode">IFSC Code <span className="text-red-500">*</span></label>
                    <input className="w-full px-3 py-2 rounded-md shadow-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent" id="ifscCode" name="ifscCode" type="text" value={company.ifscCode} onChange={handleChange} placeholder="Enter IFSC code" required />
                  </div>
                </div>
              </div>

              {/* Image Uploads Section */}
              <div className="md:col-span-2 space-y-4 bg-blue-50 p-4 rounded-md shadow-sm">
                <h2 className="text-lg font-semibold text-gray-700 mb-4 pb-2 border-b border-gray-300">Images</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Signatory Image */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="signatoryImage">
                      Designated Signatory Image
                    </label>
                    <input type="file" id="signatoryImage" accept="image/*" onChange={(e) => handleImageUpload(e, 'signatoryImage')} className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"/>
                    {company.signatoryImage && (
                      <div className="mt-2">
                        <img src={`data:image/png;base64,${company.signatoryImage}`} alt="Signatory Preview" className="h-20 w-20 object-contain border border-gray-300 rounded"/>
                      </div>
                    )}
                  </div>

                  {/* Stamp Image */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="stampImage">
                      Company Stamp Image
                    </label>
                    <input type="file" id="stampImage" accept="image/*" onChange={(e) => handleImageUpload(e, 'stampImage')} className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"/>
                    {company.stampImage && (
                      <div className="mt-2">
                        <img src={`data:image/png;base64,${company.stampImage}`} alt="Stamp Preview" className="h-20 w-20 object-contain border border-gray-300 rounded"/>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-center space-x-4 mt-8 pt-4 border-t border-gray-300">
              <button type="submit" className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-sm shadow-md hover:bg-blue-800">{company._id ? 'Update' : 'Submit'}</button>
              <button type="button" className="flex items-center px-4 py-2 bg-pink-600 text-white rounded-sm shadow-md hover:bg-pink-800" onClick={handleReset}>Reset</button>
            </div>
          </form>
        </div>
      </div>
      <br /><br /><br />
    </L1Layout>
  );
}

export default L1MCOrganisation;