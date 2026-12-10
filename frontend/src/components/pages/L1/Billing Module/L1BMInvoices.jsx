import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useSnackbar } from 'notistack';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import Select from 'react-select';

import { FiPlus, FiX, FiEdit, FiTrash2, FiDownload } from 'react-icons/fi';

import L1Layout from '../../Navbar/L1/L1Layout';
import {
    normalizeFiscalYear,
    parseInvoiceNumber,
    parseQuotationNumber,
} from '../../../../utils/billingNumberUtils';

const L1BMInvoices = () => {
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
    const [applyTax, setApplyTax] = useState(() => {
        const savedQuotation = localStorage.getItem('invoiceFromQuotation');
        if (savedQuotation) {
            const quotation = JSON.parse(savedQuotation);
            return quotation.applyTax === 'yes';
        }
        return true; // Default to true
    });
    const [taxType, setTaxType] = useState(() => {
        const savedQuotation = localStorage.getItem('invoiceFromQuotation');
        if (savedQuotation) {
            const quotation = JSON.parse(savedQuotation);
            return quotation.taxType || 'CGST_SGST';
        }
        return 'CGST_SGST';
    });

    const [invoices, setInvoices] = useState([]);
    const [loadingInvoices, setLoadingInvoices] = useState(true);
    const [dateFilter, setDateFilter] = useState('all');
    const [startDate, setStartDate] = useState(null);
    const [endDate, setEndDate] = useState(null);
    const [selectedOrganization, setSelectedOrganization] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(20);
    const [editInvoiceId, setEditInvoiceId] = useState(null);

    // Fetch invoices function (moved to top level and wrapped in useCallback)
    const fetchInvoices = useCallback(async () => {
        try {
            setLoadingInvoices(true);
            const response = await axios.get(`${apiBaseUrl}/api/invoice`, {
                params: { all: true },
                headers: { Authorization: `Bearer ${Token}` }
            });
            if (Array.isArray(response.data.invoices)) {
                setInvoices(response.data.invoices);
            } else {
                setInvoices([]);
            }
        } catch (error) {
            enqueueSnackbar('Failed to fetch invoices', { variant: 'error' });
            setInvoices([]);
        } finally {
            setLoadingInvoices(false);
        }
    }, [apiBaseUrl, Token, enqueueSnackbar]);

    useEffect(() => {
        fetchInvoices();
    }, [fetchInvoices]);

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

        const fetchCompanies = async () => {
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
        };

        // Always fetch if we don't have data from localStorage
        fetchSources();
        fetchCompanies();
    }, [apiBaseUrl, Token, enqueueSnackbar]);

    // After companies and sources are loaded, set selected billing info from localStorage quotation
    useEffect(() => {
        const savedQuotation = localStorage.getItem('invoiceFromQuotation');
        if (savedQuotation && companies.length > 0 && sources.length > 0) {
            const quotation = JSON.parse(savedQuotation);

            // Set selected billed from company
            if (quotation.billedFrom) {
                const billedFromCompany = companies.find(
                    c => c.companyName === quotation.billedFrom.companyName
                );
                setSelectedBilledFrom(billedFromCompany || null);
                setBilledFrom(billedFromCompany || null);
            }

            // Set selected billed to organization
            if (quotation.billedTo) {
                const billedToOrg = sources.find(
                    s => s.newSource === quotation.billedTo.organizationName
                );
                setSelectedBilledTo(billedToOrg || null);
                setBilledTo(quotation.billedTo);
            }

            // Set selected shipped to organization
            if (quotation.shippedTo) {
                const shippedToOrg = sources.find(
                    s => s.newSource === quotation.shippedTo.organizationName
                );
                setSelectedShippedTo(shippedToOrg || null);
                setShippedTo(quotation.shippedTo);
            }
        }
    }, [companies, sources]);

    const handleBilledFromChange = (e) => {
        if (e.target.value === 'add_company') {
            navigate('/L1_bs_company_details');
            return;
        }
        const company = companies.find(c => c.companyName === e.target.value);
        setSelectedBilledFrom(company);
        setBilledFrom(company);
    };

    const handleBilledToChange = (e) => {
        if (e.target.value === 'add_organisation') {
            navigate('/L1_mc_organisations');
            return;
        }
        const source = sources.find(s => s.newSource === e.target.value);
        setSelectedBilledTo(source);
        setBilledTo({
            organizationName: source.newSource,
            address: source.vendorAddress,
            state: source.vendorState,
            stateCode: source.vendorStateCode,
            gstin: source.panGstNumber,
            documentType: source.documentType
        });
    };

    const handleShippedToChange = (e) => {
        if (e.target.value === 'add_organisation') {
            navigate('/L1_mc_organisations');
            return;
        }
        const source = sources.find(s => s.newSource === e.target.value);
        setSelectedShippedTo(source);
        setShippedTo({
            organizationName: source.newSource,
            address: source.vendorAddress,
            state: source.vendorState,
            stateCode: source.vendorStateCode,
            gstin: source.panGstNumber,
            documentType: source.documentType
        });
    };

    const [loading, setLoading] = useState(false);
    const [editMode, setEditMode] = useState(false);

    // Initialize form data from localStorage or empty state
    const [formData, setFormData] = useState(() => {
        const savedQuotation = localStorage.getItem('invoiceFromQuotation');
        if (savedQuotation) {
            const quotation = JSON.parse(savedQuotation);
            const parsedQuote = parseQuotationNumber(quotation.quotationNumber || '');
            return {
                invoiceName: quotation.quotationName || '',
                invoiceNumber: '',
                invoiceType: 'TAX INVOICE',
                fiscalYear: parsedQuote?.fiscalYear || '',
                invoiceDate: '',
                poDate: '',
                poNumber: '',
                vendorCode: '',
                termsAndConditions: quotation.termsAndConditions || '',
                paymentInstructions: '',
                referenceNumber: quotation.quotationNumber || '',
                // Shipping details
                challanNo: '',
                challanDate: '',
                vehicleNumber: '',
                transporterName: '',
                ewayBillNo: '',
                status: 'draft',
                discount: quotation.discount || '',
            };
        }
        return {
            invoiceName: '',
            invoiceNumber: '',
            invoiceType: 'TAX INVOICE',
            fiscalYear: '',
            invoiceDate: '',
            poDate: '',
            poNumber: '',
            vendorCode: '',
            termsAndConditions: '',
            paymentInstructions: '',
            referenceNumber: '',
            // Shipping details
            challanNo: '',
            challanDate: '',
            vehicleNumber: '',
            transporterName: '',
            ewayBillNo: '',
            status: 'draft',
            discount: '',
        };
    });

    // Initialize rows from localStorage or empty state
    const [rows, setRows] = useState(() => {
        const savedQuotation = localStorage.getItem('invoiceFromQuotation');
        if (savedQuotation) {
            const quotation = JSON.parse(savedQuotation);
            return quotation.items.map((item, index) => ({
                id: index + 1,
                description: item.description || '',
                itemNumber: item.itemNumber || '',
                hsnSacCode: item.hsnSacCode || '',
                quantity: item.quantity?.toString() || '',
                unit: item.unit || '',
                rate: item.rate?.toString() || '',
                amount: item.amount || 0
            }));
        }
        return [{
            id: 1,
            description: '',
            itemNumber: '',
            hsnSacCode: '',
            quantity: '',
            unit: '',
            rate: '',
            amount: 0
        }];
    });

    // Initialize company/organization data from localStorage
    const [billedFrom, setBilledFrom] = useState(() => {
        const savedQuotation = localStorage.getItem('invoiceFromQuotation');
        return savedQuotation ? JSON.parse(savedQuotation).billedFrom : null;
    });

    const [billedTo, setBilledTo] = useState(() => {
        const savedQuotation = localStorage.getItem('invoiceFromQuotation');
        return savedQuotation ? JSON.parse(savedQuotation).billedTo : null;
    });

    const [shippedTo, setShippedTo] = useState(() => {
        const savedQuotation = localStorage.getItem('invoiceFromQuotation');
        return savedQuotation ? JSON.parse(savedQuotation).shippedTo : null;
    });

    useEffect(() => {
        if (editMode) return;
        const year = normalizeFiscalYear(formData.fiscalYear);
        if (!year) {
            setFormData((prev) =>
                prev.invoiceNumber === '' ? prev : { ...prev, invoiceNumber: '' }
            );
            return;
        }
        const invoiceType = formData.invoiceType || 'TAX INVOICE';
        let cancelled = false;
        (async () => {
            try {
                const response = await axios.get(`${apiBaseUrl}/api/invoice/next-number`, {
                    params: { fiscalYear: year, invoiceType },
                    headers: { Authorization: `Bearer ${Token}` },
                });
                if (!cancelled && response.data?.invoiceNumber) {
                    setFormData((prev) =>
                        prev.invoiceNumber === response.data.invoiceNumber
                            ? prev
                            : { ...prev, invoiceNumber: response.data.invoiceNumber }
                    );
                }
            } catch (error) {
                if (!cancelled) {
                    console.error('Error fetching next invoice number:', error);
                }
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [editMode, formData.fiscalYear, formData.invoiceType, apiBaseUrl, Token]);

    // Calculate totals
    const totalAmount = rows.reduce((sum, row) => sum + (row.amount || 0), 0);
    const discount = parseFloat(formData.discount) || 0;
    const taxableValue = Math.max(0, totalAmount - discount);
    const taxAmount = applyTax ? taxableValue * 0.18 : 0;
    const cgstAmount = taxType === 'CGST_SGST' ? taxAmount / 2 : 0;
    const sgstAmount = taxType === 'CGST_SGST' ? taxAmount / 2 : 0;
    const igstAmount = taxType === 'IGST' ? taxAmount : 0;
    const grandTotal = taxableValue + taxAmount;

    // Loading component
    const LoadingSpinner = () => (
        <div className="flex justify-center items-center py-4">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
        </div>
    );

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

    // Number to words function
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

    // Submit invoice
    const submitInvoice = async () => {
        try {
            setLoading(true);

            // Validate required fields
            if (!formData.invoiceName) {
                enqueueSnackbar('Invoice Name is required', { variant: 'error' });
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

            if (!billedFrom) {
                enqueueSnackbar('Billed From information is missing', { variant: 'error' });
                return;
            }

            if (!billedTo) {
                enqueueSnackbar('Billed To information is missing', { variant: 'error' });
                return;
            }

            // Validate rows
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

            let invoiceNumber = formData.invoiceNumber;
            const fiscalYear = normalizeFiscalYear(formData.fiscalYear);
            const invoiceType = formData.invoiceType || 'TAX INVOICE';

            if (!editMode) {
                try {
                    const nextRes = await axios.get(`${apiBaseUrl}/api/invoice/next-number`, {
                        params: { fiscalYear, invoiceType },
                        headers: { Authorization: `Bearer ${Token}` },
                    });
                    invoiceNumber = nextRes.data?.invoiceNumber;
                } catch (nextErr) {
                    enqueueSnackbar('Could not generate invoice number. Try again.', { variant: 'error' });
                    return;
                }
            }

            if (!invoiceNumber) {
                enqueueSnackbar('Invoice number could not be generated. Enter fiscal year.', { variant: 'error' });
                return;
            }

            // Prepare data for submission
            const submissionData = {
                // Company Details (Billed From)
                billedFrom: {
                    companyName: billedFrom.companyName,
                    companyType: billedFrom.companyType,
                    companyAddress: billedFrom.companyAddress,
                    email: billedFrom.email,
                    contact: billedFrom.contact,
                    registrationType: billedFrom.registrationType,
                    registrationNumber: billedFrom.registrationNumber,
                    msmeUdyamRegNo: billedFrom.msmeUdyamRegNo,
                    bankName: billedFrom.bankName,
                    bankBranch: billedFrom.bankBranch,
                    accountNumber: billedFrom.accountNumber,
                    accountType: billedFrom.accountType,
                    ifscCode: billedFrom.ifscCode,
                    companyLogo: billedFrom.companyLogo,
                    signatoryImage: billedFrom.signatoryImage,
                    stampImage: billedFrom.stampImage
                },

                // Billed To Details
                billedTo: {
                    organizationName: billedTo.organizationName,
                    address: billedTo.address,
                    state: billedTo.state,
                    stateCode: billedTo.stateCode,
                    gstin: billedTo.gstin,
                    documentType: billedTo.documentType
                },

                // Shipped To Details (if exists)
                shippedTo: shippedTo ? {
                    organizationName: shippedTo.organizationName,
                    address: shippedTo.address,
                    state: shippedTo.state,
                    stateCode: shippedTo.stateCode,
                    gstin: shippedTo.gstin,
                    documentType: shippedTo.documentType
                } : null,

                // Invoice Details
                invoiceName: formData.invoiceName,
                invoiceNumber,
                invoiceDate: formData.invoiceDate,
                poDate: formData.poDate,
                poNumber: formData.poNumber,
                vendorCode: formData.vendorCode,
                invoiceType,
                fiscalYear,
                termsAndConditions: formData.termsAndConditions,
                paymentInstructions: formData.paymentInstructions,
                referenceNumber: formData.referenceNumber,

                // Shipping Details
                challanNo: formData.challanNo,
                challanDate: formData.challanDate,
                vehicleNumber: formData.vehicleNumber,
                transporterName: formData.transporterName,
                ewayBillNo: formData.ewayBillNo,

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
                applyTax: applyTax ? 'yes' : 'no',
                taxType: taxType,
                totalAmount: totalAmount,
                taxAmount: taxAmount,
                discount: discount,
                grandTotal: grandTotal,
                // Status
                status: formData.status || 'draft',
            };

            let response;
            if (editMode && editInvoiceId) {
                // Update existing invoice
                response = await axios.put(`${apiBaseUrl}/api/invoice/${editInvoiceId}`, submissionData, {
                    headers: {
                        'Authorization': `Bearer ${Token}`,
                        'Content-Type': 'application/json'
                    }
                });
            } else {
                // Create new invoice
                response = await axios.post(`${apiBaseUrl}/api/invoice`, submissionData, {
                    headers: {
                        'Authorization': `Bearer ${Token}`,
                        'Content-Type': 'application/json'
                    }
                });
            }

            if (response.status === 201 || response.status === 200) {
                enqueueSnackbar(`Invoice ${editMode ? 'updated' : 'created'} successfully!`, { variant: 'success' });

                // Refresh invoices list and reset to page 1
                await fetchInvoices();
                setCurrentPage(1);

                // Generate and download PDF
                try {
                    const pdfResponse = await axios.get(`${apiBaseUrl}/api/invoice/pdf/${response.data._id}`, {
                        headers: {
                            'Authorization': `Bearer ${Token}`,
                        },
                        responseType: 'blob'
                    });

                    const url = window.URL.createObjectURL(new Blob([pdfResponse.data]));
                    const link = document.createElement('a');
                    link.href = url;
                    link.setAttribute('download', `Invoice_${invoiceNumber}_${formData.invoiceName}.pdf`);
                    document.body.appendChild(link);
                    link.click();
                    link.parentNode.removeChild(link);

                    // Clear localStorage after successful submission
                    localStorage.removeItem('invoiceFromQuotation');

                    // Reset form
                    resetForm();
                } catch (pdfError) {
                    console.error('PDF download error:', pdfError);
                    enqueueSnackbar(`Invoice ${editMode ? 'updated' : 'created'} but PDF download failed`, { variant: 'warning' });
                }
            } else {
                enqueueSnackbar(`Failed to ${editMode ? 'update' : 'create'} invoice`, { variant: 'error' });
            }
        } catch (error) {
            console.error('Error submitting invoice:', error);
            if (error.response) {
                if (error.response.status === 400 && error.response.data.message === 'Invoice number must be unique') {
                    enqueueSnackbar('This invoice number already exists. Please use a unique number.', { variant: 'error' });
                } else {
                    enqueueSnackbar(error.response.data.message || 'Error submitting invoice', { variant: 'error' });
                }
            } else {
                enqueueSnackbar('Network error. Please try again.', { variant: 'error' });
            }
        } finally {
            setLoading(false);
        }
    };

    // Reset form
    const resetForm = () => {
        setFormData({
            invoiceName: '',
            invoiceNumber: '',
            invoiceDate: '',
            poDate: '',
            poNumber: '',
            vendorCode: '',
            invoiceType: 'TAX INVOICE',
            fiscalYear: '',
            invoiceDate: '',
            poDate: '',
            poNumber: '',
            vendorCode: '',
            termsAndConditions: '',
            paymentInstructions: '',
            referenceNumber: '',
            challanNo: '',
            challanDate: '',
            vehicleNumber: '',
            transporterName: '',
            ewayBillNo: '',
            status: 'draft',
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

        setBilledFrom(null);
        setBilledTo(null);
        setShippedTo(null);
        setSelectedBilledFrom(null);
        setSelectedBilledTo(null);
        setSelectedShippedTo(null);
        setTaxType('CGST_SGST');
        setEditMode(false);
        setEditInvoiceId(null);
        localStorage.removeItem('invoiceFromQuotation');
    };

    const cancelEdit = () => {
        resetForm();
    };

    // Filter logic
    const filteredInvoices = (Array.isArray(invoices) ? invoices : []).filter(invoice => {
        // Date filter
        const invoiceDate = new Date(invoice.invoiceDate);
        let dateMatch = true;
        if (dateFilter !== 'all') {
            const now = new Date();
            let filterStartDate = new Date();
            switch (dateFilter) {
                case '1month':
                    filterStartDate.setMonth(now.getMonth() - 1);
                    break;
                case '3months':
                    filterStartDate.setMonth(now.getMonth() - 3);
                    break;
                case '6months':
                    filterStartDate.setMonth(now.getMonth() - 6);
                    break;
                case '1year':
                    filterStartDate.setFullYear(now.getFullYear() - 1);
                    break;
                case 'custom':
                    if (startDate && endDate) {
                        dateMatch = invoiceDate >= startDate && invoiceDate <= endDate;
                    }
                    break;
                default:
                    break;
            }
            if (dateFilter !== 'custom') {
                dateMatch = invoiceDate >= filterStartDate;
            }
        }
        // Organization filter
        const orgMatch = !selectedOrganization ||
            invoice.billedTo.organizationName === selectedOrganization.value;
        // Search filter
        const searchMatch = searchQuery === '' ||
            (invoice.invoiceName && invoice.invoiceName.toLowerCase().includes(searchQuery.toLowerCase())) ||
            (invoice.invoiceNumber && invoice.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()));
        return dateMatch && orgMatch && searchMatch;
    });

    // Pagination
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredInvoices.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredInvoices.length / itemsPerPage);
    const paginate = (pageNumber) => setCurrentPage(pageNumber);
    useEffect(() => {
        setCurrentPage(1);
    }, [dateFilter, startDate, endDate, selectedOrganization, searchQuery]);

    // Organization options for filter
    const organizationOptions = Array.isArray(invoices)
        ? [...new Set(invoices.map(inv => inv.billedTo.organizationName))].map(org => ({ value: org, label: org }))
        : [];

    // Download PDF handler
    const handleDownloadInvoice = async (invoice) => {
        try {
            setLoadingInvoices(true);
            const response = await axios.get(
                `${apiBaseUrl}/api/invoice/pdf/${invoice._id}`,
                {
                    headers: { Authorization: `Bearer ${Token}` },
                    responseType: 'blob',
                }
            );
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `Invoice_${invoice.invoiceNumber}_${invoice.invoiceName}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
        } catch (error) {
            enqueueSnackbar('Failed to download PDF', { variant: 'error' });
        } finally {
            setLoadingInvoices(false);
        }
    };

    const handleDeleteInvoice = async (invoiceId) => {
        if (window.confirm('Are you sure you want to delete this invoice?')) {
            try {
                setLoadingInvoices(true);
                const response = await axios.delete(
                    `${apiBaseUrl}/api/invoice/${invoiceId}`,
                    {
                        headers: { Authorization: `Bearer ${Token}` },
                    }
                );
                if (response.status === 200) {
                    enqueueSnackbar('Invoice deleted successfully', { variant: 'success' });
                    // Refresh invoices list
                    await fetchInvoices();
                }
            } catch (error) {
                enqueueSnackbar('Failed to delete invoice', { variant: 'error' });
            } finally {
                setLoadingInvoices(false);
            }
        }
    };

    const handleConvertToTaxInvoice = async (performaInvoice) => {
        const invoiceType = performaInvoice.invoiceType || 'TAX INVOICE';
        if (invoiceType !== 'PERFORMA INVOICE') {
            enqueueSnackbar('Only performa invoices can be converted to tax invoices', { variant: 'warning' });
            return;
        }
        if (performaInvoice.convertedToTaxInvoiceId) {
            enqueueSnackbar('This performa invoice was already converted to a tax invoice', { variant: 'info' });
            return;
        }

        const fiscalYear =
            performaInvoice.fiscalYear ||
            parseInvoiceNumber(performaInvoice.invoiceNumber, invoiceType)?.fiscalYear;
        if (!fiscalYear?.trim()) {
            enqueueSnackbar('Could not determine fiscal year from the performa invoice', { variant: 'error' });
            return;
        }

        if (!window.confirm('Create a new tax invoice from this performa? The performa will be kept and linked to the new tax invoice.')) {
            return;
        }

        const year = normalizeFiscalYear(fiscalYear);
        let newInvoiceNumber;
        try {
            const nextRes = await axios.get(`${apiBaseUrl}/api/invoice/next-number`, {
                params: { fiscalYear: year, invoiceType: 'TAX INVOICE' },
                headers: { Authorization: `Bearer ${Token}` },
            });
            newInvoiceNumber = nextRes.data?.invoiceNumber;
        } catch (nextErr) {
            enqueueSnackbar('Could not generate tax invoice number', { variant: 'error' });
            return;
        }
        if (!newInvoiceNumber) {
            enqueueSnackbar('Could not generate tax invoice number', { variant: 'error' });
            return;
        }
        const today = new Date().toISOString().split('T')[0];

        const submissionData = {
            billedFrom: performaInvoice.billedFrom,
            billedTo: performaInvoice.billedTo,
            shippedTo: performaInvoice.shippedTo || null,
            invoiceName: performaInvoice.invoiceName,
            invoiceNumber: newInvoiceNumber,
            invoiceType: 'TAX INVOICE',
            fiscalYear: year,
            invoiceDate: today,
            poDate: performaInvoice.poDate,
            poNumber: performaInvoice.poNumber,
            vendorCode: performaInvoice.vendorCode,
            termsAndConditions: performaInvoice.termsAndConditions,
            paymentInstructions: performaInvoice.paymentInstructions,
            referenceNumber: performaInvoice.invoiceNumber,
            challanNo: performaInvoice.challanNo,
            challanDate: performaInvoice.challanDate,
            vehicleNumber: performaInvoice.vehicleNumber,
            transporterName: performaInvoice.transporterName,
            ewayBillNo: performaInvoice.ewayBillNo,
            items: performaInvoice.items,
            applyTax: performaInvoice.applyTax,
            taxType: performaInvoice.taxType || 'CGST_SGST',
            totalAmount: performaInvoice.totalAmount,
            taxAmount: performaInvoice.taxAmount,
            discount: performaInvoice.discount || 0,
            grandTotal: performaInvoice.grandTotal,
            status: 'draft',
            sourcePerformaInvoiceId: performaInvoice._id,
        };

        try {
            setLoadingInvoices(true);
            const createResponse = await axios.post(`${apiBaseUrl}/api/invoice`, submissionData, {
                headers: {
                    Authorization: `Bearer ${Token}`,
                    'Content-Type': 'application/json',
                },
            });

            await axios.put(
                `${apiBaseUrl}/api/invoice/${performaInvoice._id}`,
                { convertedToTaxInvoiceId: createResponse.data._id },
                { headers: { Authorization: `Bearer ${Token}` } }
            );

            enqueueSnackbar(`Tax invoice ${newInvoiceNumber} created from performa`, { variant: 'success' });
            await fetchInvoices();
        } catch (error) {
            console.error('Convert to tax invoice error:', error);
            enqueueSnackbar(
                error.response?.data?.message || 'Failed to convert performa to tax invoice',
                { variant: 'error' }
            );
        } finally {
            setLoadingInvoices(false);
        }
    };

    const handleEditInvoice = (invoice) => {
        setEditMode(true);
        const parsed = parseInvoiceNumber(
            invoice.invoiceNumber,
            invoice.invoiceType || 'TAX INVOICE'
        );
        setFormData({
            invoiceName: invoice.invoiceName,
            invoiceNumber: invoice.invoiceNumber,
            invoiceType: invoice.invoiceType || 'TAX INVOICE',
            fiscalYear: invoice.fiscalYear || parsed?.fiscalYear || '',
            invoiceDate: invoice.invoiceDate ? invoice.invoiceDate.split('T')[0] : '',
            poDate: invoice.poDate ? invoice.poDate.split('T')[0] : '',
            poNumber: invoice.poNumber || '',
            vendorCode: invoice.vendorCode || '',
            termsAndConditions: invoice.termsAndConditions || '',
            paymentInstructions: invoice.paymentInstructions || '',
            referenceNumber: invoice.referenceNumber || '',
            challanNo: invoice.challanNo || '',
            challanDate: invoice.challanDate ? invoice.challanDate.split('T')[0] : '',
            vehicleNumber: invoice.vehicleNumber || '',
            transporterName: invoice.transporterName || '',
            ewayBillNo: invoice.ewayBillNo || '',
            status: invoice.status || 'draft',
            discount: invoice.discount || '',
        });
        setRows(invoice.items.map((item, idx) => ({
            id: idx + 1,
            description: item.description,
            itemNumber: item.itemNumber,
            hsnSacCode: item.hsnSacCode,
            quantity: item.quantity.toString(),
            unit: item.unit,
            rate: item.rate.toString(),
            amount: item.amount
        })));

        // Set billing information for editing
        setBilledFrom(invoice.billedFrom);
        setBilledTo(invoice.billedTo);
        setShippedTo(invoice.shippedTo);
        setTaxType(invoice.taxType || 'CGST_SGST');

        // Find and set the selected companies/organizations for dropdowns
        const billedFromCompany = companies.find(c => c.companyName === invoice.billedFrom.companyName);
        setSelectedBilledFrom(billedFromCompany);

        const billedToOrg = sources.find(s => s.newSource === invoice.billedTo.organizationName);
        setSelectedBilledTo(billedToOrg);

        if (invoice.shippedTo) {
            const shippedToOrg = sources.find(s => s.newSource === invoice.shippedTo.organizationName);
            setSelectedShippedTo(shippedToOrg);
        } else {
            setSelectedShippedTo(null);
        }

        setApplyTax(invoice.applyTax === 'yes');
        setEditInvoiceId(invoice._id);
    };

    // Handle status change in table
    const handleStatusChange = async (invoiceId, newStatus) => {
        try {
            setLoadingInvoices(true);
            const response = await axios.put(
                `${apiBaseUrl}/api/invoice/${invoiceId}`,
                { status: newStatus },
                {
                    headers: { 'Authorization': `Bearer ${Token}` },
                }
            );
            if (response.status === 200) {
                setInvoices(prev => prev.map(inv => inv._id === invoiceId ? { ...inv, status: newStatus } : inv));
                enqueueSnackbar('Status updated successfully', { variant: 'success' });
            } else {
                enqueueSnackbar('Failed to update status', { variant: 'error' });
            }
        } catch (error) {
            enqueueSnackbar('Failed to update status', { variant: 'error' });
        } finally {
            setLoadingInvoices(false);
        }
    };

    return (
        <L1Layout activePage="L1_BM_Invoices">
            <div className="w-[77%] ml-[20%] relative top-8">
                <div className='p-6 bg-gradient-to-r from-cyan-600 to-cyan-800 text-white rounded-lg shadow-md mb-6'>
                    <h1 className='text-3xl font-bold'>Invoice Masters</h1>
                    <p className='mt-2 opacity-90'>Create, view, edit, and manage your invoices here</p>
                </div>
                {loading && <LoadingSpinner />}

                {/* Main Form Container */}
                <div>
                    {/* Form Content */}
                    <div className="">
                        {/* Section 1: Basic Info */}
                        <div className="mb-8 bg-white p-4 rounded-md shadow-md">
                            <h2 className="text-lg font-semibold text-gray-800 mb-2 flex items-center">
                                <span className="bg-blue-100 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center mr-2 text-sm">1</span>
                                Invoice Information
                            </h2>
                            <hr /><br />
                            <div className="grid grid-cols-3 gap-6 mb-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Invoice Name *</label>
                                    <input
                                        type="text"
                                        name="invoiceName"
                                        value={formData.invoiceName}
                                        onChange={handleFormChange}
                                        className="w-full px-4 py-2 border outline-none border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                        placeholder="e.g. Annual Maintenance Contract"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Invoice Type *</label>
                                    <select
                                        name="invoiceType"
                                        value={formData.invoiceType || 'TAX INVOICE'}
                                        onChange={handleFormChange}
                                        className="w-full px-4 py-2 border outline-none border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white"
                                    >
                                        <option value="TAX INVOICE">TAX INVOICE</option>
                                        <option value="PERFORMA INVOICE">PERFORMA INVOICE</option>
                                    </select>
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
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Invoice Number *</label>
                                    <input
                                        type="text"
                                        name="invoiceNumber"
                                        value={formData.invoiceNumber}
                                        readOnly
                                        className="w-full px-4 py-2 border outline-none border-gray-200 rounded-lg bg-gray-50 text-gray-700"
                                        placeholder="Auto-generated"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Invoice Date *</label>
                                    <input
                                        type="date"
                                        name="invoiceDate"
                                        value={formData.invoiceDate}
                                        onChange={handleFormChange}
                                        className="w-full px-4 py-2 border outline-none border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">P.O. Date</label>
                                    <input
                                        type="date"
                                        name="poDate"
                                        value={formData.poDate}
                                        onChange={handleFormChange}
                                        className="w-full px-4 py-2 border outline-none border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">P.O. Number</label>
                                    <input
                                        type="text"
                                        name="poNumber"
                                        value={formData.poNumber}
                                        onChange={handleFormChange}
                                        className="w-full px-4 py-2 border outline-none border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                        placeholder="Purchase order number"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Vendor Code</label>
                                    <input
                                        type="text"
                                        name="vendorCode"
                                        value={formData.vendorCode}
                                        onChange={handleFormChange}
                                        className="w-full px-4 py-2 border outline-none border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                        placeholder="Vendor code"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Reference Number</label>
                                    <input
                                        type="text"
                                        name="referenceNumber"
                                        value={formData.referenceNumber}
                                        onChange={handleFormChange}
                                        className="w-full px-4 py-2 border outline-none border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                        placeholder="Reference number (if any)"
                                    />
                                </div>
                                {/* Status Dropdown (only in edit mode) */}
                                {editMode && (
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                                        <select
                                            name="status"
                                            value={formData.status}
                                            onChange={handleFormChange}
                                            className="w-full px-4 py-2 border outline-none border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                        >
                                            <option value="draft">Draft</option>
                                            <option value="submitted">Submitted</option>
                                            <option value="cleared">Cleared</option>
                                        </select>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Section 1.1: Shipping Details */}
                        <div className="mb-8 bg-white p-4 rounded-md shadow-md">
                            <h2 className="text-lg font-semibold text-gray-800 mb-2 flex items-center">
                                <span className="bg-blue-100 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center mr-2 text-sm">1.1</span>
                                Shipping Details
                            </h2>
                            <hr /><br />
                            <div className="grid grid-cols-3 gap-6 mb-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Challan No</label>
                                    <input type="text" name="challanNo" value={formData.challanNo} onChange={handleFormChange} className="w-full px-4 py-2 border outline-none border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all" placeholder="Challan number" />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Challan Date</label>
                                    <input type="date" name="challanDate" value={formData.challanDate} onChange={handleFormChange} className="w-full px-4 py-2 border outline-none border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all" />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Vehicle Number</label>
                                    <input
                                        type="text"
                                        name="vehicleNumber"
                                        value={formData.vehicleNumber}
                                        onChange={handleFormChange}
                                        className="w-full px-4 py-2 border outline-none border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                        placeholder="Vehicle registration number"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Transporter Name</label>
                                    <input
                                        type="text"
                                        name="transporterName"
                                        value={formData.transporterName}
                                        onChange={handleFormChange}
                                        className="w-full px-4 py-2 border outline-none border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                        placeholder="Transporter company name"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">E-Way Bill No</label>
                                    <input
                                        type="text"
                                        name="ewayBillNo"
                                        value={formData.ewayBillNo}
                                        onChange={handleFormChange}
                                        className="w-full px-4 py-2 border outline-none border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                        placeholder="E-way bill number"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Section 2: Billing Information */}
                        <div className="mb-8 bg-white p-4 rounded-md shadow-md">
                            <h2 className="text-lg font-semibold text-gray-800 mb-2 flex items-center"><span className="bg-blue-100 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center mr-2 text-sm">2</span>Billing Information</h2>
                            <hr /><br />

                            <div className="flex flex-col lg:flex-row gap-6">
                                {/* Billed From */}
                                <div className="flex-1">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Billed From Company *</label>
                                        <select className="w-full px-4 py-2 border border-gray-300 outline-none rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                            onChange={handleBilledFromChange}
                                            value={selectedBilledFrom?.companyName || ''}>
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
                                            <option value="add_company" className="text-blue-600 font-medium">+ Change Company Details</option>
                                        </select>
                                    </div>
                                </div>

                                {/* Billed To */}
                                <div className="flex-1">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Billed To *</label>
                                        <select className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all mb-3"
                                            onChange={handleBilledToChange}
                                            value={selectedBilledTo?.newSource || ''}>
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
                                            <option value="add_organisation" className="text-blue-600 font-medium">+ Add New Organisation</option>
                                        </select>
                                    </div>
                                </div>

                                {/* Shipped To */}
                                <div className="flex-1">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Shipped To</label>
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
                                            <option value="add_organisation" className="text-blue-600 font-medium">+ Add New Organisation</option>
                                        </select>
                                    </div>
                                </div>
                            </div>

                            {/* Show details of selected dropdowns */}
                            {(selectedBilledFrom || selectedBilledTo || selectedShippedTo) && (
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
                            )}
                        </div>

                        {/* Section 3: Items */}
                        <div className="mb-8 p-4 bg-white shadow-md rounded-md">
                            <h2 className="text-lg font-semibold text-gray-800 mb-2 flex items-center">
                                <span className="bg-blue-100 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center mr-2 text-sm">3</span>
                                Items & Services
                            </h2>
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
                                                <td className="px-1 py-1"><input type="number" value={row.quantity} onChange={(e) => handleRowChange(row.id, 'quantity', e.target.value)} className="w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent text-sm" min="0" placeholder='Qty' step="0.01" required /></td><td className="px-1 py-1"><input type="text" value={row.unit} onChange={(e) => handleRowChange(row.id, 'unit', e.target.value)} className="w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent text-sm" placeholder="Unit" /></td>
                                                <td className="px-1 py-1"><input type="number" value={row.rate} onChange={(e) => handleRowChange(row.id, 'rate', e.target.value)} className="w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent text-sm" min="0" placeholder='Rate' step="0.01" required /></td>
                                                <td className="px-1 py-1 whitespace-nowrap text-sm text-gray-500 text-right">₹{row.amount.toFixed(2)}</td>
                                                <td className="px-1 py-1 whitespace-nowrap text-center text-sm font-medium">
                                                    <button onClick={() => removeRow(row.id)} disabled={rows.length <= 1} className="text-red-500 hover:text-red-700 disabled:opacity-30" title="Remove row"><FiX size={18} /></button>
                                                </td>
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
                        <div className="bg-white shadow-md p-4 rounded-md">
                            <h2 className="text-lg font-semibold text-gray-800 mb-2 flex items-center">
                                <span className="bg-blue-100 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center mr-2 text-sm">4</span>Summary & Terms</h2>
                            <hr /><br />
                            <div className="grid grid-cols-3 gap-6">
                                {/* Terms & Conditions */}
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Terms & Conditions</label>
                                    <textarea name="termsAndConditions" value={formData.termsAndConditions} onChange={handleFormChange} className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent h-32" placeholder="Payment terms, delivery terms, etc." />

                                    <div className="mt-4">
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Payment Instructions</label>
                                        <textarea name="paymentInstructions" value={formData.paymentInstructions} onChange={handleFormChange} className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent h-20" placeholder="Bank transfer details, payment methods, etc." />
                                    </div>

                                    {/* Amount in Words */}
                                    <div className="mt-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
                                        <p className="text-sm font-medium text-gray-700 mb-1">Amount in Words</p>
                                        <p className="text-sm text-gray-600">{numberToWords(Math.round(grandTotal))}</p>
                                    </div>
                                </div>

                                {/* Totals */}
                                <div className='mb-4'>
                                    <div className="mb-4">
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Apply Tax (18%)</label>
                                        <select value={applyTax ? 'yes' : 'no'} onChange={(e) => setApplyTax(e.target.value === 'yes')} className="block w-full text-sm border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white" >
                                            <option value="yes">Yes</option>
                                            <option value="no">No</option>
                                        </select>
                                    </div>
                                    {applyTax && (
                                        <div className="mb-4">
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Tax Type</label>
                                            <select value={taxType} onChange={(e) => setTaxType(e.target.value)} className="block w-full text-sm border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white" >
                                                <option value="CGST_SGST">9% CGST + 9% SGST</option>
                                                <option value="IGST">Direct 18% IGST</option>
                                            </select>
                                        </div>
                                    )}
                                    <div className="mb-4">
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Discount (₹)</label>
                                        <input
                                            type="number"
                                            name="discount"
                                            value={formData.discount}
                                            onChange={handleFormChange}
                                            className="block w-full text-sm border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                                            placeholder="Enter discount amount"
                                            min="0"
                                            step="0.01"
                                        />
                                    </div>
                                    <div className="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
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
                                            {applyTax && (
                                                <>
                                                    {taxType === 'CGST_SGST' ? (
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
                                    {billedFrom && (
                                        <div className="mt-4 bg-gray-50 rounded-lg border border-gray-200 p-4">
                                            <h4 className="text-sm font-medium text-gray-700 mb-2">Bank Details</h4>
                                            <div className="text-xs text-gray-600 space-y-1">
                                                <p><span className="font-medium">Bank:</span> {billedFrom.bankName}</p>
                                                <p><span className="font-medium">Branch:</span> {billedFrom.bankBranch}</p>
                                                <p><span className="font-medium">A/C No:</span> {billedFrom.accountNumber} ({billedFrom.accountType})</p>
                                                <p><span className="font-medium">IFSC:</span> {billedFrom.ifscCode}</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Form Actions */}
                            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                                <button onClick={editMode ? cancelEdit : resetForm} className="px-4 py-2 border border-transparent rounded-sm shadow-sm text-sm font-medium text-white bg-pink-600 hover:bg-pink-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-pink-500">{editMode ? 'Cancel Edit' : 'Reset'}</button>
                                <button onClick={submitInvoice} className="px-4 py-2 border border-transparent rounded-sm shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">{editMode ? 'Update Invoice' : 'Create Invoice'}</button>
                            </div>
                        </div>
                    </div>
                </div>
                <br /><br />

                {/* Place this after the invoice creation form, before the end of the main container */}
                <div className="bg-white shadow overflow-hidden p-4 rounded-md mt-8">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-2xl font-semibold">Your Invoices</h2>
                        <div className="flex items-center space-x-4">
                            <button onClick={() => setShowFilters(!showFilters)} className="flex items-center px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500" >Filters</button>
                            {filteredInvoices.length > itemsPerPage && (
                                <div className="flex items-center space-x-2">
                                    <button onClick={() => paginate(Math.max(1, currentPage - 1))} disabled={currentPage === 1} className={`px-3 py-2 rounded-sm ${currentPage === 1 ? 'bg-blue-200 text-gray-500 cursor-not-allowed' : 'bg-blue-600 text-gray-100 hover:bg-blue-800'}`}>Prev</button>
                                    <span className="px-3 py-1 bg-gray-300 text-gray-950 rounded-sm shadow-sm">{currentPage} / {totalPages}</span>
                                    <button onClick={() => paginate(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages} className={`px-3 py-2 rounded-sm ${currentPage === totalPages ? 'bg-blue-200 text-gray-500 cursor-not-allowed' : 'bg-blue-600 text-gray-100 hover:bg-blue-800'}`} >Next</button>
                                </div>
                            )}
                        </div>
                    </div>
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
                                    <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="block w-full pl-3 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" placeholder="Search by name or number" />
                                </div>
                            </div>
                        </div>
                    )}
                    <hr /><br />
                    {loadingInvoices ? (
                        <LoadingSpinner />
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-950">
                                    <tr>
                                        <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Number</th>
                                        <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Type</th>
                                        <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Billed From</th>
                                        <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Invoice details</th>
                                        <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Date</th>
                                        <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Amount</th>
                                        <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Status</th>
                                        <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {currentItems.length > 0 ? (
                                        currentItems.map((invoice) => (
                                            <tr key={invoice._id} className="hover:bg-blue-100 even:bg-gray-100">
                                                <td className="px-6 py-2 border border-gray-400 whitespace-nowrap text-sm text-gray-500">{invoice.invoiceNumber}</td>
                                                <td className="px-6 py-2 border border-gray-400 whitespace-nowrap text-xs text-gray-600">
                                                    {invoice.invoiceType || 'TAX INVOICE'}
                                                </td>
                                                <td className="px-6 py-2 border border-gray-400 whitespace-nowrap">
                                                    <h1 className="text-sm text-gray-900">{invoice.billedFrom.companyName}</h1>
                                                    <h1 className="text-sm text-gray-500">{invoice.billedFrom.companyType}</h1>
                                                </td>
                                                <td className="px-6 py-2 border border-gray-400 whitespace-nowrap">
                                                    <h1 className="text-sm font-medium text-gray-900">{invoice.invoiceName}</h1>
                                                    <h1 className="text-sm text-gray-500">{invoice.billedTo.organizationName}</h1>
                                                </td>
                                                <td className="px-6 py-2 border border-gray-400 whitespace-nowrap text-sm text-gray-500">{new Date(invoice.invoiceDate).toLocaleDateString()}</td>
                                                <td className="px-6 py-2 border border-gray-400 whitespace-nowrap text-sm text-gray-500"> ₹{invoice.grandTotal?.toFixed(2)} </td>
                                                <td className="px-6 py-2 border border-gray-400 whitespace-nowrap text-sm text-gray-500 text-center">
                                                    <select
                                                        value={invoice.status || 'draft'}
                                                        onChange={e => handleStatusChange(invoice._id, e.target.value)}
                                                        className="px-2 py-1 border border-gray-300 rounded text-xs focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                                                        disabled={loadingInvoices}
                                                    >
                                                        <option value="draft">Draft</option>
                                                        <option value="submitted">Submitted</option>
                                                        <option value="cleared">Cleared</option>
                                                    </select>
                                                </td>
                                                <td className="px-6 py-2 border border-gray-400 whitespace-nowrap text-sm font-medium">
                                                    <div className="flex space-x-3 items-center">
                                                        <button onClick={() => handleEditInvoice(invoice)} className="text-blue-600 hover:text-blue-900" title="Edit"><FiEdit size={18} /></button>
                                                        <button onClick={() => handleDownloadInvoice(invoice)} className="text-green-600 hover:text-green-900" title="Download PDF"><FiDownload size={18} /></button>
                                                        {(invoice.invoiceType || 'TAX INVOICE') === 'PERFORMA INVOICE' && !invoice.convertedToTaxInvoiceId && (
                                                            <button
                                                                onClick={() => handleConvertToTaxInvoice(invoice)}
                                                                className="text-amber-600 hover:text-amber-900 text-xs font-semibold px-1"
                                                                title="Convert to Tax Invoice"
                                                            >
                                                                → Tax
                                                            </button>
                                                        )}
                                                        <button onClick={() => handleDeleteInvoice(invoice._id)} className="text-red-600 hover:text-red-900" title="Delete"><FiTrash2 size={18} /></button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="8" className="px-6 py-4 text-center text-sm text-gray-500">No invoices match your filters. Try adjusting your search criteria.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
            <br /><br /><br />
        </L1Layout>
    );
};

export default L1BMInvoices;