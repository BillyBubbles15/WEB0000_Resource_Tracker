const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

const verifyToken = require('../../middleware/verifyToken');
const { generateQuotationPDF } = require('../../utils/QuotationPDFGenerator');
const {
  formatQuotationNumber,
  getNextQuotationSequence,
  normalizeFiscalYear,
} = require('../../utils/billingNumberUtils');

// Quotation Schema
const quotationSchema = new mongoose.Schema({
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
    documentType: String // Add this
  },
  
  // Shipped To Details
  shippedTo: {
    organizationName: String,
    address: String,
    state: String,
    stateCode: String,
    gstin: String,
    documentType: String // Add this
  },
  
  // Quotation Details
  quotationName: { type: String, required: true },
  quotationNumber: { type: String, required: true, unique: true },
  invoiceDate: { type: Date, required: true },
  termsAndConditions: String,
  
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
  status: { type: String, enum: ['draft', 'submitted', 'accepted'], default: 'draft' }
});

// Pre-save hook to ensure updatedAt is current
quotationSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Model
const Quotation = mongoose.model('bs_Quotation', quotationSchema);

// CRUD Routes

// Create a new quotation
router.post('/quotation', verifyToken, async (req, res) => {
  try {
    // Validate required fields
    if (!req.body.quotationNumber || !req.body.invoiceDate || !req.body.items || req.body.items.length === 0) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // Calculate totals if not provided
    if (!req.body.totalAmount || !req.body.taxAmount || !req.body.grandTotal) {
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

    // Create new quotation
    const quotation = new Quotation({
      ...req.body,
      createdBy: req.userId // Assuming you have user authentication middleware
    });

    await quotation.save();
    res.status(201).json(quotation);
  } catch (error) {
    if (error.code === 11000) {
      res.status(400).json({ message: 'Quotation number must be unique' });
    } else {
      console.error('Error creating quotation:', error);
      res.status(500).json({ message: 'Server error' });
    }
  }
});

// Next quotation number for a fiscal year
router.get('/quotation/next-number', verifyToken, async (req, res) => {
  try {
    const fiscalYear = normalizeFiscalYear(req.query.fiscalYear);
    if (!fiscalYear) {
      return res.status(400).json({ message: 'fiscalYear query parameter is required (e.g. 26/27)' });
    }
    const quotations = await Quotation.find({}, 'quotationNumber').lean();
    const sequence = getNextQuotationSequence(quotations, fiscalYear);
    res.json({
      fiscalYear,
      sequence,
      quotationNumber: formatQuotationNumber(sequence, fiscalYear),
    });
  } catch (error) {
    console.error('Error generating next quotation number:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all quotations
router.get('/quotation', verifyToken, async (req, res) => {
  try {
    const quotations = await Quotation.find()
      .sort({ createdAt: -1 })
      .populate('createdBy', 'name email');
    res.json(quotations);
  } catch (error) {
    console.error('Error fetching quotations:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get a single quotation by ID
router.get('/quotation/:id', verifyToken, async (req, res) => {
  try {
    const quotation = await Quotation.findById(req.params.id)
      .populate('createdBy', 'name email');
    
    if (!quotation) {
      return res.status(404).json({ message: 'Quotation not found' });
    }
    
    res.json(quotation);
  } catch (error) {
    console.error('Error fetching quotation:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add this to your backend routes (e.g., in the same file as your other quotation routes)
router.get('/quotation/pdf/:id', verifyToken, async (req, res) => {
    try {
      const quotation = await Quotation.findById(req.params.id);
      
      if (!quotation) {
        return res.status(404).json({ message: 'Quotation not found' });
      }
  
      // Generate PDF (you'll need to implement this)
      const pdfBuffer = await generateQuotationPDF(quotation);
      
      // Set response headers
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=Quotation_${quotation.quotationName}.pdf`);
      
      // Send the PDF
      res.send(pdfBuffer);
    } catch (error) {
      console.error('Error generating PDF:', error);
      res.status(500).json({ message: 'Error generating PDF' });
    }
  });
  
// Update a quotation
router.put('/quotation/:id', verifyToken, async (req, res) => {
  try {
    // Recalculate totals if items were updated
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

    const updatedQuotation = await Quotation.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );

    if (!updatedQuotation) {
      return res.status(404).json({ message: 'Quotation not found' });
    }

    res.json(updatedQuotation);
  } catch (error) {
    if (error.code === 11000) {
      res.status(400).json({ message: 'Quotation number must be unique' });
    } else {
      console.error('Error updating quotation:', error);
      res.status(500).json({ message: 'Server error' });
    }
  }
});

// Delete a quotation
router.delete('/quotation/:id', verifyToken, async (req, res) => {
  try {
    const deletedQuotation = await Quotation.findByIdAndDelete(req.params.id);
    
    if (!deletedQuotation) {
      return res.status(404).json({ message: 'Quotation not found' });
    }
    
    res.json({ message: 'Quotation deleted successfully' });
  } catch (error) {
    console.error('Error deleting quotation:', error);
    res.status(500).json({ message: 'Server error' });
  }
});



module.exports = router;