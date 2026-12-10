const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

const verifyToken = require('../../middleware/verifyToken');
const { generateInvoicePDF } = require('../../utils/InvoicePDFGenerator');
const {
  buildInvoiceNumber,
  getNextPerformaInvoiceSequence,
  getNextTaxInvoiceSequence,
  normalizeFiscalYear,
} = require('../../utils/billingNumberUtils');

// Invoice Schema
const invoiceSchema = new mongoose.Schema({
  // Company Details (Billed From)
  billedFrom: {
    companyName: { type: String, required: true },
    companyType: String,
    companyAddress: String,
    email: String,
    contact: String,
    registrationType: String,
    registrationNumber: String,
    msmeUdyamRegNo: String,
    bankName: String,
    bankBranch: String,
    accountNumber: String,
    accountType: String,
    ifscCode: String,
    companyLogo: String, // Base64 encoded image
    signatoryImage: String, // Base64 encoded image
    stampImage: String // Base64 encoded image
  },
  
  // Billed To Details
  billedTo: {
    organizationName: String,
    address: String,
    state: String,
    stateCode: String,
    gstin: String,
    documentType: String
  },
  
  // Shipped To Details
  shippedTo: {
    organizationName: String,
    address: String,
    state: String,
    stateCode: String,
    gstin: String,
    documentType: String
  },
  
  // Invoice Details
  invoiceName: { type: String, required: true },
  invoiceNumber: { type: String, required: true, unique: true },
  invoiceType: {
    type: String,
    enum: ['TAX INVOICE', 'PERFORMA INVOICE'],
    default: 'TAX INVOICE',
  },
  fiscalYear: String,
  invoiceDate: { type: Date, required: true },
  poDate: Date,
  poNumber: String,
  vendorCode: String,
  termsAndConditions: String,
  paymentInstructions: String,
  referenceNumber: String,
  
  // Shipping Details
  challanNo: String,
  challanDate: Date,
  vehicleNumber: String,
  transporterName: String,
  ewayBillNo: String,
  
  // Items
  items: [{
    description: { type: String, required: true },
    itemNumber: String,
    hsnSacCode: String,
    quantity: { type: Number, required: true },
    unit: String,
    rate: { type: Number, required: true },
    amount: { type: Number, required: true }
  }],
  
  // Totals
  applyTax: String,
  taxType: { type: String, enum: ['CGST_SGST', 'IGST'], default: 'CGST_SGST' },
  totalAmount: { type: Number, required: true },
  taxAmount: { type: Number, required: true },
  discount: { type: Number, default: 0 },
  grandTotal: { type: Number, required: true },
  
  // Metadata
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  status: { type: String, enum: ['draft', 'submitted', 'cleared'], default: 'draft' }
});

// Pre-save hook to ensure updatedAt is current
invoiceSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  
  // Calculate totals if not provided
    if (!this.totalAmount || !this.taxAmount || !this.grandTotal) {
      const totalAmount = this.items.reduce((sum, item) => sum + (item.amount || 0), 0);
      const discount = this.discount || 0;
      const taxableValue = totalAmount - discount;
      let taxAmount = 0;

      if (this.applyTax === 'yes') {
        taxAmount = taxableValue * 0.18;
      }

      const grandTotal = taxableValue + taxAmount;

      this.totalAmount = totalAmount;
      this.taxAmount = taxAmount;
      this.grandTotal = grandTotal;
    }
  
  next();
});

// Model
const Invoice = mongoose.model('bs_Invoice', invoiceSchema);

// CRUD Routes

// Create a new invoice
router.post('/invoice', verifyToken, async (req, res) => {
  try {
    // Validate required fields
    if (!req.body.invoiceName || !req.body.invoiceNumber || !req.body.invoiceDate) {
      return res.status(400).json({ message: 'Invoice name, number and date are required' });
    }

    if (!req.body.items || req.body.items.length === 0) {
      return res.status(400).json({ message: 'At least one item is required' });
    }

    // Create new invoice
    const invoice = new Invoice({
      ...req.body,
      createdBy: req.userId // Assuming you have user authentication middleware
    });

    await invoice.save();
    res.status(201).json(invoice);
  } catch (error) {
    if (error.code === 11000) {
      res.status(400).json({ message: 'Invoice number must be unique' });
    } else {
      console.error('Error creating invoice:', error);
      res.status(500).json({ message: 'Server error' });
    }
  }
});

// Next invoice number for fiscal year and type
router.get('/invoice/next-number', verifyToken, async (req, res) => {
  try {
    const fiscalYear = normalizeFiscalYear(req.query.fiscalYear);
    const invoiceType = req.query.invoiceType === 'PERFORMA INVOICE' ? 'PERFORMA INVOICE' : 'TAX INVOICE';
    if (!fiscalYear) {
      return res.status(400).json({ message: 'fiscalYear query parameter is required (e.g. 26/27)' });
    }
    const invoices = await Invoice.find({}, 'invoiceNumber invoiceType').lean();
    const sequence =
      invoiceType === 'PERFORMA INVOICE'
        ? getNextPerformaInvoiceSequence(invoices, fiscalYear)
        : getNextTaxInvoiceSequence(invoices, fiscalYear);
    res.json({
      fiscalYear,
      invoiceType,
      sequence,
      invoiceNumber: buildInvoiceNumber(invoiceType, sequence, fiscalYear),
    });
  } catch (error) {
    console.error('Error generating next invoice number:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all invoices
router.get('/invoice', verifyToken, async (req, res) => {
  try {
    const { page = 1, limit: limitParam, all } = req.query;
    const fetchAll = all === 'true' || all === '1';
    const limit = fetchAll ? 0 : (parseInt(limitParam, 10) || 20);
    const pageNum = parseInt(page, 10) || 1;

    let query = Invoice.find()
      .sort({ createdAt: -1 })
      .populate('createdBy', 'name email');

    if (!fetchAll && limit > 0) {
      query = query.limit(limit).skip((pageNum - 1) * limit);
    }

    const invoices = await query;
    const count = await Invoice.countDocuments();

    res.json({
      invoices,
      totalPages: fetchAll ? 1 : Math.ceil(count / limit),
      currentPage: fetchAll ? 1 : pageNum,
      totalCount: count,
    });
  } catch (error) {
    console.error('Error fetching invoices:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get a single invoice by ID
router.get('/invoice/:id', verifyToken, async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate('createdBy', 'name email');
    
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }
    
    res.json(invoice);
  } catch (error) {
    console.error('Error fetching invoice:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Generate PDF for an invoice
router.get('/invoice/pdf/:id', verifyToken, async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    // Generate PDF (you'll need to implement this)
    const pdfBuffer = await generateInvoicePDF(invoice);
    
    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=Invoice_${invoice.invoiceNumber}_${invoice.invoiceName}.pdf`);
    
    // Send the PDF
    res.send(pdfBuffer);
  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ message: 'Error generating PDF' });
  }
});

// Update an invoice
router.put('/invoice/:id', verifyToken, async (req, res) => {
  try {
    if (req.body.items) {
      const totalAmount = req.body.items.reduce((sum, item) => sum + (item.amount || 0), 0);
      const discount = parseFloat(req.body.discount) || 0;
      const taxableValue = Math.max(0, totalAmount - discount);
      let taxAmount = 0;
      if (req.body.applyTax === 'yes') {
        taxAmount = taxableValue * 0.18;
      }
      const grandTotal = taxableValue + taxAmount;
      req.body.totalAmount = totalAmount;
      req.body.taxAmount = taxAmount;
      req.body.grandTotal = grandTotal;
    }

    const updatedInvoice = await Invoice.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );

    if (!updatedInvoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    res.json(updatedInvoice);
  } catch (error) {
    if (error.code === 11000) {
      res.status(400).json({ message: 'Invoice number must be unique' });
    } else {
      console.error('Error updating invoice:', error);
      res.status(500).json({ message: 'Server error' });
    }
  }
});

// Delete an invoice
router.delete('/invoice/:id', verifyToken, async (req, res) => {
  try {
    const deletedInvoice = await Invoice.findByIdAndDelete(req.params.id);
    
    if (!deletedInvoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }
    
    res.json({ message: 'Invoice deleted successfully' });
  } catch (error) {
    console.error('Error deleting invoice:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;