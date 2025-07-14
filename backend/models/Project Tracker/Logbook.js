const mongoose = require('mongoose');
const express = require('express');
const router = express.Router();

const LogbookSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true
    },
    heading: {
        type: String,
        required: true
    },
    content: {
        type: String,
        required: true
    },
    pinned: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });

const Logbook = mongoose.model('pt_Logbook', LogbookSchema);

// CREATE log
router.post('/logbook', async (req, res) => {
    try {
        const { userId, heading, content } = req.body;
        if (!userId || !heading || !content) return res.status(400).json({ error: 'Missing fields' });
        const log = await Logbook.create({ userId, heading, content });
        res.status(201).json(log);
    } catch (err) {
        res.status(500).json({ error: 'Failed to create log' });
    }
});

// READ all logs for a user (with search and pinned sort)
router.get('/logbook', async (req, res) => {
    try {
        const { userId, search } = req.query;
        if (!userId) return res.status(400).json({ error: 'Missing userId' });
        const query = { userId };
        if (search) {
            query.$or = [
                { heading: { $regex: search, $options: 'i' } },
                { content: { $regex: search, $options: 'i' } }
            ];
        }
        const logs = await Logbook.find(query).sort({ pinned: -1, updatedAt: -1 });
        res.json(logs);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch logs' });
    }
});

// UPDATE a log
router.put('/logbook/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { heading, content } = req.body;
        if (!heading || !content) return res.status(400).json({ error: 'Missing fields' });
        const updated = await Logbook.findByIdAndUpdate(id, { heading, content }, { new: true });
        if (!updated) return res.status(404).json({ error: 'Log not found' });
        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: 'Failed to update log' });
    }
});

// DELETE a log
router.delete('/logbook/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const deleted = await Logbook.findByIdAndDelete(id);
        if (!deleted) return res.status(404).json({ error: 'Log not found' });
        res.json({ message: 'Log deleted' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete log' });
    }
});

// PATCH endpoint to pin/unpin a log
router.patch('/logbook/:id/pin', async (req, res) => {
    try {
        const { id } = req.params;
        const { pinned } = req.body;
        const updated = await Logbook.findByIdAndUpdate(id, { pinned }, { new: true });
        if (!updated) return res.status(404).json({ error: 'Log not found' });
        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: 'Failed to update pin status' });
    }
});

module.exports = { Logbook, logbookRouter: router }; 