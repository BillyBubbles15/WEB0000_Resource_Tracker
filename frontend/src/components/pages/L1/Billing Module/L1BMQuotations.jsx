import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useSnackbar } from 'notistack';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DatePicker from 'react-datepicker';
import Select from 'react-select';
import 'react-datepicker/dist/react-datepicker.css';

import { FiEdit, FiTrash2, FiDownload, FiPlus, FiX, FiSearch, FiFilter } from 'react-icons/fi';
import { IoCaretForwardOutline, IoCaretBack } from "react-icons/io5";
import { LiaFileInvoiceDollarSolid } from "react-icons/lia";

import L1Layout from '../../Navbar/L1/L1Layout';
import {
  normalizeFiscalYear,
  parseQuotationNumber,
} from '../../../../utils/billingNumberUtils';

const L1BMQuotations = () => {
  const { enqueueSnackbar } = useSnackbar();
  const apiBaseUrl = process.env.REACT_APP_BASE_URL;
  const Token = localStorage.getItem('token');
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [sources, setSources] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [selectedBilledFrom, setSelectedBilledFrom] = useState(null);
  const [selectedBilledTo, setSelectedBilledTo] = useState(null);
  const [selectedShippedTo, setSelectedShippedTo] = useState(null);
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editId, setEditId] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);

  const [formData, setFormData] = useState({
    quotationName: '',
    quotationNumber: '',
    fiscalYear: '',
    invoiceDate: '',
    termsAndConditions: '',
    companyLogo: '',
    signatoryImage: '',
    stampImage: '',
    applyTax: 'yes',
    taxType: 'CGST_SGST',
    discount: '',
  });

  // Table rows state
  const [rows, setRows] = useState([
    {
      id: 1,
      description: '',
      itemNumber: '',
      hsnSacCode: '',
      quantity: '',
      unit: '',
      rate: '',
      amount: 0
    }
  ]);

  // Add these new states for filters
  const [dateFilter, setDateFilter] = useState('all');
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [selectedOrganization, setSelectedOrganization] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Loading component
  const LoadingSpinner = () => (
    <div className="flex justify-center items-center py-4">
      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
    </div>
  );

  // Fetch sources (API 1)
  useEffect(() => {
    const fetchSources = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`${apiBaseUrl}/api/source`, {
          headers: {
            Authorization: `Bearer ${Token}`
          }
        });
        if (response.status === 200) {
          setSources(response.data);
        } else {
          enqueueSnackbar('Failed to fetch Organisations', { variant: 'error' });
        }
      } catch (error) {
        console.error('Error fetching Organisations:', error);
        enqueueSnackbar('Connection Error!', { variant: 'error' });
      } finally {
        setLoading(false);
      }
    };
    fetchSources();
  }, [enqueueSnackbar, apiBaseUrl, Token]);

  // Read search param from URL and set search query
  useEffect(() => {
    const searchParam = searchParams.get('search');
    if (searchParam) {
      setSearchQuery(searchParam);
      setCurrentPage(1); // Reset to first page when filtering
      // Clear the search param from URL after setting it
      setSearchParams({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch companies (API 2)
  const fetchCompanies = useCallback(async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${apiBaseUrl}/api/company_details`, {
        headers: {
          Authorization: `Bearer ${Token}`
        }
      });
      setCompanies(response.data);
    } catch (error) {
      enqueueSnackbar('Error fetching companies', { variant: 'error' });
      console.error('Error fetching companies:', error);
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl, Token, enqueueSnackbar]);

  useEffect(() => {
    fetchCompanies();
  }, [fetchCompanies]);

  // Fetch all quotations
  useEffect(() => {
    const fetchQuotations = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`${apiBaseUrl}/api/quotation`, {
          headers: {
            Authorization: `Bearer ${Token}`
          }
        });
        setQuotations(response.data);
      } catch (error) {
        console.error('Error fetching quotations:', error);
        enqueueSnackbar('Failed to fetch quotations', { variant: 'error' });
      } finally {
        setLoading(false);
      }
    };
    fetchQuotations();
  }, [apiBaseUrl, Token, enqueueSnackbar]);

  useEffect(() => {
    if (editMode) return;
    const year = normalizeFiscalYear(formData.fiscalYear);
    if (!year) {
      setFormData((prev) =>
        prev.quotationNumber === '' ? prev : { ...prev, quotationNumber: '' }
      );
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const response = await axios.get(`${apiBaseUrl}/api/quotation/next-number`, {
          params: { fiscalYear: year },
          headers: { Authorization: `Bearer ${Token}` },
        });
        if (!cancelled && response.data?.quotationNumber) {
          setFormData((prev) =>
            prev.quotationNumber === response.data.quotationNumber
              ? prev
              : { ...prev, quotationNumber: response.data.quotationNumber }
          );
        }
      } catch (error) {
        if (!cancelled) {
          console.error('Error fetching next quotation number:', error);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [editMode, formData.fiscalYear, apiBaseUrl, Token]);

  // Handle edit click
  const handleEditClick = (quotation) => {
    setLoading(true);
    try {
      setEditId(quotation._id);
      setEditMode(true);

      // Set form data
      const parsedNumber = parseQuotationNumber(quotation.quotationNumber);
      setFormData({
        quotationName: quotation.quotationName,
        quotationNumber: quotation.quotationNumber,
        fiscalYear: parsedNumber?.fiscalYear || '',
        invoiceDate: quotation.invoiceDate.split('T')[0],
        termsAndConditions: quotation.termsAndConditions || '',
        companyLogo: quotation.billedFrom.companyLogo,
        signatoryImage: quotation.billedFrom.signatoryImage,
        stampImage: quotation.billedFrom.stampImage,
        applyTax: quotation.applyTax || 'yes',
        taxType: quotation.taxType || 'CGST_SGST',
        discount: quotation.discount || '',
      });

      // Set billed from company
      const billedFromCompany = companies.find(c => c.companyName === quotation.billedFrom.companyName);
      setSelectedBilledFrom(billedFromCompany);

      // Set billed to organization
      const billedToOrg = sources.find(s => s.newSource === quotation.billedTo.organizationName);
      setSelectedBilledTo(billedToOrg);

      // Set shipped to organization if exists
      if (quotation.shippedTo) {
        const shippedToOrg = sources.find(s => s.newSource === quotation.shippedTo.organizationName);
        setSelectedShippedTo(shippedToOrg);
      } else {
        setSelectedShippedTo(null);
      }

      // Set rows
      const formattedRows = quotation.items.map((item, index) => ({
        id: index + 1,
        description: item.description,
        itemNumber: item.itemNumber,
        hsnSacCode: item.hsnSacCode,
        quantity: item.quantity.toString(),
        unit: item.unit,
        rate: item.rate.toString(),
        amount: item.amount
      }));
      setRows(formattedRows);
    } catch (error) {
      enqueueSnackbar('Error loading quotation data', { variant: 'error' });
      console.error('Error loading quotation:', error);
    } finally {
      setLoading(false);
    }
  };

  // Handle form field changes
  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Handle table row changes
  const handleRowChange = (id, field, value) => {
    setRows(prevRows =>
      prevRows.map(row => {
        if (row.id === id) {
          const updatedRow = {
            ...row,
            [field]: value
          };

          // Calculate amount if quantity or rate changes
          if (field === 'quantity' || field === 'rate') {
            const quantity = parseFloat(updatedRow.quantity) || 0;
            const rate = parseFloat(updatedRow.rate) || 0;
            updatedRow.amount = quantity * rate;
          }

          return updatedRow;
        }
        return row;
      })
    );
  };

  // Add new row
  const addRow = () => {
    const newId = rows.length > 0 ? Math.max(...rows.map(row => row.id)) + 1 : 1;
    setRows(prev => [
      ...prev,
      {
        id: newId,
        description: '',
        itemNumber: '',
        hsnSacCode: '',
        quantity: '',
        unit: '',
        rate: '',
        amount: 0
      }
    ]);
  };

  // Remove row
  const removeRow = (id) => {
    if (rows.length > 1) {
      if (window.confirm('Are you sure you want to remove this row?')) {
        setRows(prev => prev.filter(row => row.id !== id));
      }
    } else {
      enqueueSnackbar('At least one row is required', { variant: 'warning' });
    }
  };

  // Calculate total amount
  const totalAmount = rows.reduce((sum, row) => sum + (row.amount || 0), 0);
  const discount = parseFloat(formData.discount) || 0;
  const taxableValue = Math.max(0, totalAmount - discount);
  const taxAmount = formData.applyTax === 'yes' ? taxableValue * 0.18 : 0;
  const cgstAmount = formData.taxType === 'CGST_SGST' ? taxAmount / 2 : 0;
  const sgstAmount = formData.taxType === 'CGST_SGST' ? taxAmount / 2 : 0;
  const igstAmount = formData.taxType === 'IGST' ? taxAmount : 0;
  const grandTotal = taxableValue + taxAmount;

  const numberToWords = (num) => {
    const units = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
    const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen',
      'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    const convertBelowThousand = (n) => {
      let str = '';
      if (n >= 100) {
        str += units[Math.floor(n / 100)] + ' Hundred';
        n %= 100;
        if (n > 0) str += ' and ';
      }
      if (n >= 20) {
        str += tens[Math.floor(n / 10)];
        if (n % 10 !== 0) str += ' ' + units[n % 10];
      } else if (n >= 10) {
        str += teens[n - 10];
      } else if (n > 0) {
        str += units[n];
      }
      return str;
    };

    if (isNaN(num)) return 'Invalid number';

    if (num === 0) return 'Zero Only';

    const crore = Math.floor(num / 10000000);
    num %= 10000000;
    const lakh = Math.floor(num / 100000);
    num %= 100000;
    const thousand = Math.floor(num / 1000);
    num %= 1000;
    const hundredPart = num;

    let words = '';
    if (crore > 0) words += convertBelowThousand(crore) + ' Crore ';
    if (lakh > 0) words += convertBelowThousand(lakh) + ' Lakh ';
    if (thousand > 0) words += convertBelowThousand(thousand) + ' Thousand ';
    if (hundredPart > 0) words += convertBelowThousand(hundredPart) + ' ';

    return words.trim() + ' Only';
  };

  const handleBilledFromChange = (e) => {
    if (e.target.value === 'add_company') {
      navigate('/L1_mc_organisation');
      return;
    }
    const company = companies.find(c => c.companyName === e.target.value);
    setSelectedBilledFrom(company);
  };

  const handleBilledToChange = (e) => {
    if (e.target.value === 'add_organisation') {
      navigate('/L1_mc_clientelle');
      return;
    }
    const source = sources.find(s => s.newSource === e.target.value);
    setSelectedBilledTo(source);
  };

  const handleShippedToChange = (e) => {
    if (e.target.value === 'add_organisation') {
      navigate('/L1_mc_clientelle');
      return;
    }
    const source = sources.find(s => s.newSource === e.target.value);
    setSelectedShippedTo(source);
  };

  const postQuotation = async () => {
    try {
      setLoading(true);
      // Validate required fields with specific messages
      if (!selectedBilledFrom) {
        enqueueSnackbar('Please select a company (Billed From)', { variant: 'error' });
        return;
      }

      if (!formData.quotationName) {
        enqueueSnackbar('Quotation Name is required', { variant: 'error' });
        return;
      }

      if (!formData.fiscalYear?.trim()) {
        enqueueSnackbar('Fiscal year is required (e.g. 26/27)', { variant: 'error' });
        return;
      }

      if (!formData.invoiceDate) {
        enqueueSnackbar('Invoice Date is required', { variant: 'error' });
        return;
      }

      if (!selectedBilledTo) {
        enqueueSnackbar('Please select an organization for Billed To', { variant: 'error' });
        return;
      }

      // Validate rows with specific messages
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        if (!row.description) {
          enqueueSnackbar(`Description is required for item ${i + 1}`, { variant: 'error' });
          return;
        }
        if (!row.quantity || parseFloat(row.quantity) <= 0) {
          enqueueSnackbar(`Valid quantity is required for item ${i + 1}`, { variant: 'error' });
          return;
        }
        if (!row.rate || parseFloat(row.rate) <= 0) {
          enqueueSnackbar(`Valid rate is required for item ${i + 1}`, { variant: 'error' });
          return;
        }
      }

      let quotationNumber = formData.quotationNumber;
      const fiscalYear = normalizeFiscalYear(formData.fiscalYear);

      if (!editMode) {
        try {
          const nextRes = await axios.get(`${apiBaseUrl}/api/quotation/next-number`, {
            params: { fiscalYear },
            headers: { Authorization: `Bearer ${Token}` },
          });
          quotationNumber = nextRes.data?.quotationNumber;
        } catch (nextErr) {
          enqueueSnackbar('Could not generate quotation number. Try again.', { variant: 'error' });
          return;
        }
      }

      if (!quotationNumber) {
        enqueueSnackbar('Quotation number could not be generated. Enter fiscal year.', { variant: 'error' });
        return;
      }

      // Prepare data for submission
      const submissionData = {
        // Company Details (Billed From)
        billedFrom: {
          companyName: selectedBilledFrom.companyName,
          companyType: selectedBilledFrom.companyType,
          companyAddress: selectedBilledFrom.companyAddress,
          email: selectedBilledFrom.email,
          contact: selectedBilledFrom.contact,
          registrationType: selectedBilledFrom.registrationType,
          registrationNumber: selectedBilledFrom.registrationNumber,
          msmeUdyamRegNo: selectedBilledFrom.msmeUdyamRegNo,
          bankName: selectedBilledFrom.bankName,
          bankBranch: selectedBilledFrom.bankBranch,
          accountNumber: selectedBilledFrom.accountNumber,
          accountType: selectedBilledFrom.accountType,
          ifscCode: selectedBilledFrom.ifscCode,
          companyLogo: selectedBilledFrom.companyLogo,
          signatoryImage: selectedBilledFrom.signatoryImage,
          stampImage: selectedBilledFrom.stampImage
        },

        // Billed To Details
        billedTo: {
          organizationName: selectedBilledTo.newSource,
          address: selectedBilledTo.vendorAddress,
          state: selectedBilledTo.vendorState,
          stateCode: selectedBilledTo.vendorStateCode,
          gstin: selectedBilledTo.panGstNumber,
          documentType: selectedBilledTo.documentType
        },

        // Shipped To Details (if selected)
        shippedTo: selectedShippedTo ? {
          organizationName: selectedShippedTo.newSource,
          address: selectedShippedTo.vendorAddress,
          state: selectedShippedTo.vendorState,
          stateCode: selectedShippedTo.vendorStateCode,
          gstin: selectedShippedTo.panGstNumber,
          documentType: selectedShippedTo.documentType
        } : null,

        // Quotation Details - Ensure these match formData state keys exactly
        quotationName: formData.quotationName,
        quotationNumber,
        invoiceDate: formData.invoiceDate,
        termsAndConditions: formData.termsAndConditions,

        // Items
        items: rows.map(row => ({
          description: row.description,
          itemNumber: row.itemNumber,
          hsnSacCode: row.hsnSacCode,
          quantity: parseFloat(row.quantity),
          unit: row.unit,
          rate: parseFloat(row.rate),
          amount: parseFloat(row.amount)
        })),

        // Totals
        applyTax: formData.applyTax,
        taxType: formData.taxType,
        totalAmount: totalAmount,
        taxAmount: formData.applyTax === 'yes' ? taxAmount : 0, // Explicitly set to 0 when no tax
        discount: discount,
        grandTotal: grandTotal
      };

      let response;
      if (editMode) {
        // Update existing quotation
        response = await axios.put(`${apiBaseUrl}/api/quotation/${editId}`, submissionData, {
          headers: {
            'Authorization': `Bearer ${Token}`,
            'Content-Type': 'application/json'
          }
        });
      } else {
        // Create new quotation
        response = await axios.post(`${apiBaseUrl}/api/quotation`, submissionData, {
          headers: {
            'Authorization': `Bearer ${Token}`,
            'Content-Type': 'application/json'
          }
        });
      }

      if (response.status === 200 || response.status === 201) {
        enqueueSnackbar(`Quotation ${editMode ? 'updated' : 'created'} successfully!`, { variant: 'success' });

        try {
          setLoading(true);
          const pdfResponse = await axios.get(`${apiBaseUrl}/api/quotation/pdf/${response.data._id}`, {
            headers: {
              'Authorization': `Bearer ${Token}`,
            },
            responseType: 'blob'
          });

          const url = window.URL.createObjectURL(new Blob([pdfResponse.data]));
          const link = document.createElement('a');
          link.href = url;
          link.setAttribute('download', `Quotation_${quotationNumber}_${formData.quotationName}.pdf`);
          document.body.appendChild(link);
          link.click();
          link.parentNode.removeChild(link);

          // Refresh quotations list
          const quotesResponse = await axios.get(`${apiBaseUrl}/api/quotation`, {
            headers: {
              Authorization: `Bearer ${Token}`
            }
          });
          setQuotations(quotesResponse.data);

          // Reset form if not in edit mode
          if (!editMode) {
            resetForm();
          } else {
            setEditMode(false);
            setEditId(null);
          }
        } catch (pdfError) {
          console.error('PDF download error:', pdfError);
          enqueueSnackbar(`Quotation ${editMode ? 'updated' : 'created'} but PDF download failed`, { variant: 'warning' });
        }

      } else {
        enqueueSnackbar(`Failed to ${editMode ? 'update' : 'create'} quotation`, { variant: 'error' });
      }
    } catch (error) {
      console.error('Error submitting quotation:', error);
      if (error.response) {
        if (error.response.status === 400 && error.response.data.message === 'Quotation number must be unique') {
          enqueueSnackbar('This quotation number already exists. Please use a unique number.', { variant: 'error' });
        } else {
          enqueueSnackbar(error.response.data.message || `Error ${editMode ? 'updating' : 'submitting'} quotation`, { variant: 'error' });
        }
      } else {
        enqueueSnackbar('Network error. Please try again.', { variant: 'error' });
      }
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      quotationName: '',
      quotationNumber: '',
      fiscalYear: '',
      invoiceDate: '',
      termsAndConditions: '',
      companyLogo: '',
      signatoryImage: '',
      stampImage: '',
      applyTax: 'yes',
      taxType: 'CGST_SGST',
      discount: '',
    });

    setRows([{
      id: 1,
      description: '',
      itemNumber: '',
      hsnSacCode: '',
      quantity: '',
      unit: '',
      rate: '',
      amount: 0
    }]);

    setSelectedBilledFrom(null);
    setSelectedBilledTo(null);
    setSelectedShippedTo(null);
    setEditMode(false);
    setEditId(null);
  };

  const cancelEdit = () => {
    resetForm();
  };

  // Delete button onClick handler
  const handleDeleteQuotation = async (quotationId) => {
    if (window.confirm('Are you sure you want to delete this quotation?')) {
      try {
        setLoading(true);
        const response = await axios.delete(
          `${apiBaseUrl}/api/quotation/${quotationId}`,
          {
            headers: {
              Authorization: `Bearer ${Token}`,
            },
          }
        );

        if (response.status === 200) {
          enqueueSnackbar('Quotation deleted successfully', {
            variant: 'success',
          });
          // Refresh quotations list
          const quotesResponse = await axios.get(
            `${apiBaseUrl}/api/quotation`,
            {
              headers: {
                Authorization: `Bearer ${Token}`,
              },
            }
          );
          setQuotations(quotesResponse.data);
        }
      } catch (error) {
        console.error('Error deleting quotation:', error);
        enqueueSnackbar('Failed to delete quotation', {
          variant: 'error',
        });
      } finally {
        setLoading(false);
      }
    }
  };

  // Separate download function
  const handleDownloadQuotation = async (quotation) => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${apiBaseUrl}/api/quotation/pdf/${quotation._id}`,
        {
          headers: {
            Authorization: `Bearer ${Token}`,
          },
          responseType: 'blob',
        }
      );

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `Quotation_${quotation.quotationNumber}_${quotation.quotationName}.pdf`
      );
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (error) {
      console.error('Error downloading PDF:', error);
      enqueueSnackbar('Failed to download PDF', {
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  // Filter the quotations based on all filter criteria
  const filteredQuotations = quotations.filter(quotation => {
    // Date filter (unchanged)
    const quotationDate = new Date(quotation.invoiceDate);
    let dateMatch = true;

    if (dateFilter !== 'all') {
      const now = new Date();
      let startDate = new Date();

      switch (dateFilter) {
        case '1month':
          startDate.setMonth(now.getMonth() - 1);
          break;
        case '3months':
          startDate.setMonth(now.getMonth() - 3);
          break;
        case '6months':
          startDate.setMonth(now.getMonth() - 6);
          break;
        case '1year':
          startDate.setFullYear(now.getFullYear() - 1);
          break;
        case 'custom':
          if (startDate && endDate) {
            dateMatch = quotationDate >= startDate && quotationDate <= endDate;
          }
          break;
        default:
          break;
      }

      if (dateFilter !== 'custom') {
        dateMatch = quotationDate >= startDate;
      }
    }

    // Organization filter - updated to use react-select value
    const orgMatch = !selectedOrganization ||
      quotation.billedTo.organizationName === selectedOrganization.value;

    // Search query filter (unchanged)
    const searchMatch = searchQuery === '' ||
      quotation.quotationName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      quotation.quotationNumber.toLowerCase().includes(searchQuery.toLowerCase());

    return dateMatch && orgMatch && searchMatch;
  });

  // Get unique organization names for the dropdown
  const organizationOptions = [...new Set(quotations.map(q => q.billedTo.organizationName))]
    .map(org => ({ value: org, label: org }));

  // Calculate pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredQuotations.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredQuotations.length / itemsPerPage);

  // Change page
  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  useEffect(() => {
    setCurrentPage(1);
  }, [dateFilter, startDate, endDate, selectedOrganization, searchQuery]);


  const CreateInvoice = (quotation) => {
    try {
      // Save the complete quotation data to localStorage
      localStorage.setItem('invoiceFromQuotation', JSON.stringify(quotation));
      enqueueSnackbar('Quotation data saved for invoice creation', { variant: 'success' });
      navigate('/L1_bm_invoices');
    } catch (error) {
      console.error('Error saving quotation for invoice:', error);
      enqueueSnackbar('Failed to prepare invoice from quotation', { variant: 'error' });
    }
  };

  const handleStatusChange = async (quotationId, newStatus) => {
    try {
      setLoading(true);
      const response = await axios.put(
        `${apiBaseUrl}/api/quotation/${quotationId}`,
        { status: newStatus },
        {
          headers: { 'Authorization': `Bearer ${Token}` },
        }
      );
      if (response.status === 200) {
        setQuotations(prev => prev.map(q => q._id === quotationId ? { ...q, status: newStatus } : q));
        enqueueSnackbar('Status updated successfully', { variant: 'success' });
      } else {
        enqueueSnackbar('Failed to update status', { variant: 'error' });
      }
    } catch (error) {
      enqueueSnackbar('Failed to update status', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <L1Layout activePage="L1_BM_Quotations">
      <div className="w-[77%] ml-[20%] relative top-8">
        <div className='p-6 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg shadow-md mb-6'>
          <h1 className='text-3xl font-bold'>Quotation Masters</h1>
          <p className='mt-2 opacity-90'>Create, view, edit, and manage your quotations here</p>
        </div>
        {loading && <LoadingSpinner />}
        <div>
          {/* Form Content */}
          <div className="">
            {/* Section 1: Company & Basic Info */}
            <div className="mb-8 bg-white p-4 rounded-md shadow-md">
              <h2 className="text-lg font-semibold text-gray-800 mb-2 flex items-center"><span className="bg-blue-100 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center mr-2 text-sm">1</span>Company & Quotation Information</h2>
              <hr /><br />
              <div className="grid grid-cols-3 gap-6 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Quotation Name *</label>
                  <input type="text" name="quotationName" value={formData.quotationName} onChange={handleFormChange} className="w-full px-4 py-2 border outline-none border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all" placeholder="e.g. Annual Maintenance Contract" required />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Fiscal Year *</label>
                  <input
                    type="text"
                    name="fiscalYear"
                    value={formData.fiscalYear}
                    onChange={handleFormChange}
                    className="w-full px-4 py-2 border outline-none border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder="e.g. 26/27"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Quotation Number *</label>
                  <input
                    type="text"
                    name="quotationNumber"
                    value={formData.quotationNumber}
                    readOnly
                    className="w-full px-4 py-2 border outline-none border-gray-200 rounded-lg bg-gray-50 text-gray-700"
                    placeholder="Auto-generated (WEBINN-01-26/27)"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
                  <input type="date" name="invoiceDate" value={formData.invoiceDate} onChange={handleFormChange} className="w-full px-4 py-2 border outline-none border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all" required />
                </div>
              </div>
            </div>

            {/* Section 2: Billing Information */}
            <div className="mb-8 bg-white p-4 rounded-md shadow-md">
              <h2 className="text-lg font-semibold text-gray-800 mb-2 flex items-center"><span className="bg-blue-100 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center mr-2 text-sm">2</span>Billing Information</h2>
              <hr /><br />
              <div className="grid grid-cols-3 gap-6">
                {/* Billed From */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Billed From Company *</label>
                  <select className="w-full px-4 py-2 border border-gray-300 outline-none rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all" onChange={handleBilledFromChange} value={selectedBilledFrom?.companyName || ''} disabled={editMode}>
                    <option value="" disabled>Select Company</option>
                    {companies.length > 0 ? (
                      companies.map((company) => (
                        <option key={company._id} value={company.companyName}>
                          {company.companyName}
                        </option>
                      ))
                    ) : (
                      <option value="" disabled>No companies available</option>
                    )}
                    <option value="add_company" className="text-blue-600 font-medium" onClick={() => navigate('/L1_mc_organisation')}>+ Change Company Details</option>
                  </select>
                </div>
                {/* Billed To */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Billed To *</label>
                  <select className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all mb-3" onChange={handleBilledToChange} value={selectedBilledTo?.newSource || ''}>
                    <option value="" disabled>Select Organisation</option>
                    {sources.length > 0 ? (
                      sources.map((source) => (
                        <option key={source._id} value={source.newSource}>
                          {source.newSource}
                        </option>
                      ))
                    ) : (
                      <option value="" disabled>No organisations available</option>
                    )}
                    <option value="add_organisation" className="text-blue-600 font-medium" onClick={() => navigate('/L1_mc_clientelle')}>+ Add New Organisation</option>
                  </select>
                </div>

                {/* Shipped To */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Shipped To *</label>
                  <select className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all mb-3" onChange={handleShippedToChange} value={selectedShippedTo?.newSource || ''}>
                    <option value="" disabled>Select Organisation</option>
                    {sources.length > 0 ? (
                      sources.map((source) => (
                        <option key={source._id} value={source.newSource}>
                          {source.newSource}
                        </option>
                      ))
                    ) : (
                      <option value="" disabled>No organisations available</option>
                    )}
                    <option value="add_organisation" className="text-blue-600 font-medium" onClick={() => navigate('/L1_mc_clientelle')}>+ Add New Organisation</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Show details of selected dropdowns */}
            <div className="grid grid-cols-3 gap-6 mt-6">
              {/* Billed From Details */}
              {selectedBilledFrom && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h3 className="font-semibold text-blue-800 mb-2">Billed From Details</h3>
                  <p><strong>Name:</strong> {selectedBilledFrom.companyName}</p>
                  <p><strong>Type:</strong> {selectedBilledFrom.companyType}</p>
                  <p><strong>Address:</strong> {selectedBilledFrom.companyAddress}</p>
                  <p><strong>Email:</strong> {selectedBilledFrom.email}</p>
                  <p><strong>Contact:</strong> {selectedBilledFrom.contact}</p>
                  <p><strong>Registration Type:</strong> {selectedBilledFrom.registrationType}</p>
                  <p><strong>Registration Number:</strong> {selectedBilledFrom.registrationNumber}</p>
                  <p><strong>MSME/Udyam Reg No:</strong> {selectedBilledFrom.msmeUdyamRegNo}</p>
                  <p><strong>Bank Name:</strong> {selectedBilledFrom.bankName}</p>
                  <p><strong>Bank Branch:</strong> {selectedBilledFrom.bankBranch}</p>
                  <p><strong>Account Number:</strong> {selectedBilledFrom.accountNumber}</p>
                  <p><strong>Account Type:</strong> {selectedBilledFrom.accountType}</p>
                  <p><strong>IFSC Code:</strong> {selectedBilledFrom.ifscCode}</p>
                </div>
              )}

              {/* Billed To Details */}
              {selectedBilledTo && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <h3 className="font-semibold text-green-800 mb-2">Billed To Details</h3>
                  <p><strong>Name:</strong> {selectedBilledTo.newSource}</p>
                  <p><strong>Address:</strong> {selectedBilledTo.vendorAddress}</p>
                  <p><strong>State:</strong> {selectedBilledTo.vendorState}</p>
                  <p><strong>State Code:</strong> {selectedBilledTo.vendorStateCode}</p>
                  <p><strong>GSTIN:</strong> {selectedBilledTo.panGstNumber}</p>
                  <p><strong>Document Type:</strong> {selectedBilledTo.documentType}</p>
                </div>
              )}

              {/* Shipped To Details */}
              {selectedShippedTo && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <h3 className="font-semibold text-yellow-800 mb-2">Shipped To Details</h3>
                  <p><strong>Name:</strong> {selectedShippedTo.newSource}</p>
                  <p><strong>Address:</strong> {selectedShippedTo.vendorAddress}</p>
                  <p><strong>State:</strong> {selectedShippedTo.vendorState}</p>
                  <p><strong>State Code:</strong> {selectedShippedTo.vendorStateCode}</p>
                  <p><strong>GSTIN:</strong> {selectedShippedTo.panGstNumber}</p>
                  <p><strong>Document Type:</strong> {selectedShippedTo.documentType}</p>
                </div>
              )}
            </div>
            <br />
            {/* Section 3: Items */}
            <div className="mb-8 p-4 bg-white shadow-md rounded-md">
              <h2 className="text-lg font-semibold text-gray-800 mb-2 flex items-center"><span className="bg-blue-100 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center mr-2 text-sm">3</span>Items & Services</h2>
              <hr /><br />
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-950">
                    <tr>
                      <th className="px-4 py-2 text-center border border-gray-400 text-xs font-medium text-gray-100 uppercase tracking-wider w-12">#</th>
                      <th className="px-4 py-2 text-center border border-gray-400 text-xs font-medium text-gray-100 uppercase tracking-wider min-w-[200px]">Description</th>
                      <th className="px-4 py-2 text-center border border-gray-400 text-xs font-medium text-gray-100 uppercase tracking-wider w-24">Item No.</th>
                      <th className="px-4 py-2 text-center border border-gray-400 text-xs font-medium text-gray-100 uppercase tracking-wider w-24">HSN/SAC</th>
                      <th className="px-4 py-2 text-center border border-gray-400 text-xs font-medium text-gray-100 uppercase tracking-wider w-20">Qty</th>
                      <th className="px-4 py-2 text-center border border-gray-400 text-xs font-medium text-gray-100 uppercase tracking-wider w-20">Unit</th>
                      <th className="px-4 py-2 text-center border border-gray-400 text-xs font-medium text-gray-100 uppercase tracking-wider w-24">Rate</th>
                      <th className="px-4 py-2 text-center border border-gray-400 text-xs font-medium text-gray-100 uppercase tracking-wider w-24">Amount</th>
                      <th className="px-4 py-2 text-center border border-gray-400 text-xs font-medium text-gray-100 uppercase tracking-wider w-12"><FiX size={18} /></th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {rows.map((row, index) => (
                      <tr key={row.id} className="hover:bg-gray-50">
                        <td className="px-1 py-1 whitespace-nowrap text-sm text-gray-500 text-center">{index + 1}</td>
                        <td className="px-1 py-1"><textarea value={row.description} onChange={(e) => handleRowChange(row.id, 'description', e.target.value)} className="w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent text-sm" rows={1} placeholder="Item description" required /></td>
                        <td className="px-1 py-1"><input type="text" value={row.itemNumber} onChange={(e) => handleRowChange(row.id, 'itemNumber', e.target.value)} className="w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent text-sm" placeholder="Item #" /></td>
                        <td className="px-1 py-1"><input type="text" value={row.hsnSacCode} onChange={(e) => handleRowChange(row.id, 'hsnSacCode', e.target.value)} className="w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent text-sm" placeholder="Code" /></td>
                        <td className="px-1 py-1"><input type="number" value={row.quantity} onChange={(e) => handleRowChange(row.id, 'quantity', e.target.value)} className="w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent text-sm" min="0" placeholder='Qty' step="0.01" required /></td>
                        <td className="px-1 py-1"><input type="text" value={row.unit} onChange={(e) => handleRowChange(row.id, 'unit', e.target.value)} className="w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent text-sm" placeholder="Unit" /></td>
                        <td className="px-1 py-1"><input type="number" value={row.rate} onChange={(e) => handleRowChange(row.id, 'rate', e.target.value)} className="w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent text-sm" min="0" placeholder='Rate' step="0.01" required /></td>
                        <td className="px-1 py-1 whitespace-nowrap text-sm text-gray-500 text-right">₹{row.amount.toFixed(2)}</td>
                        <td className="px-1 py-1 whitespace-nowrap text-center text-sm font-medium"><button onClick={() => removeRow(row.id)} disabled={rows.length <= 1} className="text-red-500 hover:text-red-700 disabled:opacity-30" title="Remove row"><FiX size={18} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-3">
                <button onClick={addRow} className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"><FiPlus className="mr-1" /> Add Item</button>
              </div>
            </div>

            {/* Section 4: Summary */}
            <div className="mb-8 bg-white shadow-md p-4 rounded-md">
              <h2 className="text-lg font-semibold text-gray-800 mb-2 flex items-center"><span className="bg-blue-100 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center mr-2 text-sm">4</span>Summary & Terms</h2>
              <hr /><br />
              <div className="grid grid-cols-3 gap-6">
                {/* Terms & Conditions */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Terms & Conditions</label>
                  <textarea name="termsAndConditions" value={formData.termsAndConditions} onChange={handleFormChange} className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent h-32" placeholder="Payment terms, delivery terms, etc." />

                  {/* Amount in Words */}
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <p className="text-sm font-medium text-gray-700 mb-1">Amount in Words</p>
                    <p className="text-sm text-gray-600">{numberToWords(Math.round(grandTotal))}</p>
                  </div>
                </div>

                {/* Totals */}
                <div>
                  <div className='mb-4 flex gap-4'>
                    <div className="flex-1">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Apply Tax</label>
                      <select name="applyTax" value={formData.applyTax} onChange={handleFormChange} className="w-full px-4 py-2 border outline-none border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all">
                        <option value="yes">Yes</option>
                        <option value="no">No</option>
                      </select>
                    </div>
                    {formData.applyTax === 'yes' && (
                      <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Tax Type</label>
                        <select name="taxType" value={formData.taxType} onChange={handleFormChange} className="w-full px-4 py-2 border outline-none border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all">
                          <option value="CGST_SGST">9% CGST + 9% SGST</option>
                          <option value="IGST">Direct 18% IGST</option>
                        </select>
                      </div>
                    )}
                  </div>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Discount (₹)</label>
                    <input
                      type="number"
                      name="discount"
                      value={formData.discount}
                      onChange={handleFormChange}
                      className="w-full px-4 py-2 border outline-none border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                      placeholder="Enter discount amount"
                      min="0"
                      step="0.01"
                    />
                  </div>
                  <div className="bg-gray-50 rounded-lg mb-2 border border-gray-200 overflow-hidden">
                    <div className="px-4 py-3 bg-gray-100 border-b border-gray-200">
                      <h3 className="text-sm font-medium text-gray-700">Summary</h3>
                    </div>
                    <div className="p-4">
                      <div className="flex justify-between py-2 border-b border-gray-200">
                        <span className="text-sm text-gray-600">Subtotal</span>
                        <span className="text-sm font-medium">₹{totalAmount.toFixed(2)}</span>
                      </div>
                      {discount > 0 && (
                        <>
                          <div className="flex justify-between py-2 border-b border-gray-200 text-red-600">
                            <span className="text-sm font-medium">Discount</span>
                            <span className="text-sm font-medium">- ₹{discount.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between py-2 border-b border-gray-200 text-gray-700 font-medium bg-gray-50 px-1">
                            <span className="text-sm">Taxable Value</span>
                            <span className="text-sm">₹{taxableValue.toFixed(2)}</span>
                          </div>
                        </>
                      )}
                      {formData.applyTax === 'yes' && (
                        <>
                          {formData.taxType === 'CGST_SGST' ? (
                            <>
                              <div className="flex justify-between py-2 border-b border-gray-200">
                                <span className="text-sm text-gray-600">CGST (9%)</span>
                                <span className="text-sm font-medium">₹{cgstAmount.toFixed(2)}</span>
                              </div>
                              <div className="flex justify-between py-2 border-b border-gray-200">
                                <span className="text-sm text-gray-600">SGST (9%)</span>
                                <span className="text-sm font-medium">₹{sgstAmount.toFixed(2)}</span>
                              </div>
                            </>
                          ) : (
                            <div className="flex justify-between py-2 border-b border-gray-200">
                              <span className="text-sm text-gray-600">IGST (18%)</span>
                              <span className="text-sm font-medium">₹{igstAmount.toFixed(2)}</span>
                            </div>
                          )}
                        </>
                      )}
                      <div className="flex justify-between py-3">
                        <span className="text-base font-semibold">Total</span>
                        <span className="text-base font-semibold">₹{grandTotal.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Bank Details */}
                  {selectedBilledFrom && (
                    <div className="mt-4 bg-gray-50 rounded-lg border border-gray-200 p-4">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Bank Details</h4>
                      <div className="text-xs text-gray-600 space-y-1">
                        <p><span className="font-medium">Bank:</span> {selectedBilledFrom.bankName}</p>
                        <p><span className="font-medium">A/C No:</span> {selectedBilledFrom.accountNumber}</p>
                        <p><span className="font-medium">IFSC:</span> {selectedBilledFrom.ifscCode}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                <button onClick={editMode ? cancelEdit : resetForm} className="px-4 py-2 border border-transparent rounded-sm shadow-sm text-sm font-medium text-white bg-pink-600 hover:bg-pink-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-pink-500" > Reset </button>
                <button onClick={postQuotation} className="px-4 py-2 border border-transparent rounded-sm shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500" > {editMode ? 'Update Quotation' : 'Create Quotation'} </button>
              </div>
            </div>
          </div>
        </div>

        <br />
        {/* Quotations List */}
        <div className="">
          <div className="bg-white shadow overflow-hidden p-4 rounded-md">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-semibold">Your Quotations</h2>

              <div className="flex items-center space-x-4">
                <button onClick={() => setShowFilters(!showFilters)} className="flex items-center px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500" ><FiFilter className="mr-2" /> Filters</button>
                {filteredQuotations.length > itemsPerPage && (
                  <div className="flex items-center space-x-2">
                    <button onClick={() => paginate(Math.max(1, currentPage - 1))} disabled={currentPage === 1} className={`px-3 py-2 rounded-sm ${currentPage === 1 ? 'bg-blue-200 text-gray-500 cursor-not-allowed' : 'bg-blue-600 text-gray-100 hover:bg-blue-800'}`}><IoCaretBack /></button>
                    <span className="px-3 py-1 bg-gray-300 text-gray-950 rounded-sm shadow-sm">{currentPage} / {totalPages}</span>

                    <button onClick={() => paginate(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages} className={`px-3 py-2 rounded-sm ${currentPage === totalPages ? 'bg-blue-200 text-gray-500 cursor-not-allowed' : 'bg-blue-600 text-gray-100 hover:bg-blue-800'}`} > <IoCaretForwardOutline /> </button>
                  </div>
                )}
              </div>
            </div>

            {/* Filters Section */}
            {showFilters && (
              <div className="mb-6 p-4 bg-gray-50 rounded-md border border-gray-200">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Date Filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Date Range</label>
                    <select value={dateFilter} onChange={(e) => {
                      setDateFilter(e.target.value);
                      if (e.target.value !== 'custom') {
                        setStartDate(null);
                        setEndDate(null);
                      }
                    }} className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm">
                      <option value="1month">Last 1 Month</option>
                      <option value="3months">Last 3 Months</option>
                      <option value="6months">Last 6 Months</option>
                      <option value="1year">Last 1 Year</option>
                      <option value="custom">Custom Range</option>
                    </select>

                    {dateFilter === 'custom' && (
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">From</label>
                          <DatePicker selected={startDate} onChange={date => setStartDate(date)} selectsStart startDate={startDate} endDate={endDate} className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" placeholderText="Start Date" />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">To</label>
                          <DatePicker selected={endDate} onChange={date => setEndDate(date)} selectsEnd startDate={startDate} endDate={endDate} minDate={startDate} className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" placeholderText="End Date" />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Organization Filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Billed To Organization</label>
                    <Select options={organizationOptions} value={selectedOrganization} onChange={setSelectedOrganization} isClearable placeholder="Select organization..." className="basic-single" classNamePrefix="select" />
                  </div>

                  {/* Search Filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <FiSearch className="h-5 w-5 text-gray-400" />
                      </div>
                      <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" placeholder="Search by name or number" />
                    </div>
                  </div>
                </div>
              </div>
            )}

            <hr /><br />
            {loading ? (
              <LoadingSpinner />
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-950">
                    <tr>
                      <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Number</th>
                      <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Billed From</th>
                      <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Quotation details</th>
                      <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Date</th>
                      <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Amount</th>
                      <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Status</th>
                      <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {currentItems.length > 0 ? (
                      currentItems.map((quotation) => (
                        <tr key={quotation._id} className="hover:bg-blue-100 even:bg-gray-100">
                          <td className="px-6 py-2 border border-gray-400 whitespace-nowrap text-sm text-gray-500">{quotation.quotationNumber}</td>
                          <td className="px-6 py-2 border border-gray-400 whitespace-nowrap">
                            <h1 className="text-sm text-gray-900">{quotation.billedFrom.companyName}</h1>
                            <h1 className="text-sm text-gray-500">{quotation.billedFrom.companyType}</h1>
                          </td>
                          <td className="px-6 py-2 border border-gray-400 whitespace-nowrap">
                            <h1 className="text-sm font-medium text-gray-900">{quotation.quotationName}</h1>
                            <h1 className="text-sm text-gray-500">{quotation.billedTo.organizationName}</h1>
                          </td>
                          <td className="px-6 py-2 border border-gray-400 whitespace-nowrap text-sm text-gray-500">{new Date(quotation.invoiceDate).toLocaleDateString()}</td>
                          <td className="px-6 py-2 border border-gray-400 whitespace-nowrap text-sm text-gray-500"> ₹{quotation.grandTotal.toFixed(2)} </td>
                          <td className="px-6 py-2 border border-gray-400 whitespace-nowrap text-sm text-gray-500 text-center">
                            <select
                              value={quotation.status || 'draft'}
                              onChange={e => handleStatusChange(quotation._id, e.target.value)}
                              className="px-2 py-1 border border-gray-300 rounded text-xs focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                              disabled={loading}
                            >
                              <option value="draft">Draft</option>
                              <option value="submitted">Submitted</option>
                              <option value="accepted">Accepted</option>
                            </select>
                          </td>
                          <td className="px-6 py-2 border border-gray-400 whitespace-nowrap text-sm font-medium">
                            <div className="flex space-x-3">
                              <button onClick={() => handleEditClick(quotation)} className="text-blue-600 hover:text-blue-900" title="Edit"><FiEdit size={18} /></button>
                              <button onClick={() => handleDeleteQuotation(quotation._id)} className="text-red-600 hover:text-red-900" title="Delete"><FiTrash2 size={18} /></button>
                              <button onClick={() => handleDownloadQuotation(quotation)} className="text-green-600 hover:text-green-900" title="Download PDF"><FiDownload size={18} /></button>
                              <button onClick={() => CreateInvoice(quotation)} className="text-purple-600 hover:text-purple-900" title="Create Invoice"><LiaFileInvoiceDollarSolid size={18} /></button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="px-6 py-4 text-center text-sm text-gray-500">No quotations match your filters. Try adjusting your search criteria.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

      </div>
      <br /><br /><br />
    </L1Layout>
  );
};

export default L1BMQuotations;