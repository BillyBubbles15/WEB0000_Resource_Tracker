const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
require('dotenv').config();

const verifyToken = require('../../middleware/verifyToken');

// Schema for storing the current maximum ID
const counterSchema = new mongoose.Schema({
    _id: { type: String },
    sequence_value: { type: Number }
});

const CounterVendor = mongoose.model('mc_counter_vendors', counterSchema);

CounterVendor.findById('vendorid').then(doc => {
    if (!doc) {
        new CounterVendor({ _id: 'vendorid', sequence_value: 0 }).save();
    }
});

// Define the schema and model for vendors
const vendorSchema = new mongoose.Schema({
    id: { type: Number, unique: true },
    newVendor: { type: String },
    vendorCode: { type: String },
    documentType: { type: String },
    panGstNumber: { type: String },
    vendorAddress: { type: String },
    vendorState: { type: String },
    vendorStateCode: { type: String }
});

const Vendor = mongoose.model('mc_vendors', vendorSchema);

// Function to get the next sequence value
const getNextSequenceValue = async (sequenceName) => {
    const result = await CounterVendor.findByIdAndUpdate(
        sequenceName,
        { $inc: { sequence_value: 1 } },
        { new: true, upsert: true }
    );

    if (result.sequence_value === 0) {
        const count = await Vendor.countDocuments();
        if (count === 0) {
            return 1;
        }
    }
    
    const maxIdVendor = await Vendor.findOne().sort({ id: -1 });
    const maxId = maxIdVendor ? maxIdVendor.id : 0;
    
    return maxId + 1;
};

// GET endpoint to fetch all vendors
router.get('/vendor', verifyToken, async (req, res) => {
    try {
        const vendors = await Vendor.find();
        res.json(vendors);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch vendors' });
    }
});

// POST endpoint to add a new vendor
router.post('/vendor', verifyToken, async (req, res) => {
    const { newVendor, documentType, panGstNumber, vendorAddress, vendorState, vendorStateCode, vendorCode } = req.body;
    
    if (!newVendor) {
        return res.status(400).json({ error: 'Vendor Name is required' });
    }

    try {
        const nextId = await getNextSequenceValue('vendorid');
        const newVendorObj = new Vendor({
            id: nextId,
            newVendor,
            panGstNumber: panGstNumber || '',
            vendorCode: vendorCode || '',
            vendorAddress: vendorAddress || '',
            vendorState: vendorState || '',
            documentType: documentType || '',
            vendorStateCode: vendorStateCode || ''
        });
        const savedVendor = await newVendorObj.save();
        res.status(201).json(savedVendor);
    } catch (err) {
        res.status(500).json({ error: 'Failed to add vendor' });
    }
});

// PUT endpoint to update a vendor
router.put('/vendor/:id', verifyToken, async (req, res) => {
    const { id } = req.params;
    const { newVendor, panGstNumber, documentType, vendorAddress, vendorState, vendorStateCode, vendorCode } = req.body;

    if (!newVendor) {
        return res.status(400).json({ error: 'Vendor Name is required' });
    }

    try {
        const updatedVendor = await Vendor.findOneAndUpdate(
            { id: parseInt(id) },
            { 
                newVendor,
                panGstNumber: panGstNumber || '',
                vendorCode: vendorCode || '',
                vendorAddress: vendorAddress || '',
                vendorState: vendorState || '',
                documentType: documentType || '',
                vendorStateCode: vendorStateCode || ''
            },
            { new: true }
        );

        if (!updatedVendor) {
            return res.status(404).json({ error: 'Vendor not found' });
        }
        res.json(updatedVendor);
    } catch (err) {
        res.status(500).json({ error: 'Failed to update vendor' });
    }
});

// DELETE endpoint to remove a vendor
router.delete('/vendor/:id', verifyToken, async (req, res) => {
    const { id } = req.params;

    try {
        const deletedVendor = await Vendor.findOneAndDelete({ id: parseInt(id) });

        if (!deletedVendor) {
            return res.status(404).json({ error: 'Vendor not found' });
        }

        // Update IDs of remaining vendors
        await Vendor.updateMany(
            { id: { $gt: deletedVendor.id } },
            { $inc: { id: -1 } }
        );

        res.status(200).send('Vendor deleted successfully');
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete vendor' });
    }
});

module.exports = router; 