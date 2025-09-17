const mongoose = require('mongoose');
const express = require('express');
const router = express.Router();

const verifyToken = require('../../middleware/verifyToken');

// Active Projects Schema
const activeProjectSchema = new mongoose.Schema({
    projectName: { 
        type: String, 
        required: true,
        unique: true,
        trim: true
    },
    isActive: { 
        type: Number, 
        default: 1,
        enum: [0, 1]
    },
    createdAt: { 
        type: Date, 
        default: Date.now 
    },
    updatedAt: { 
        type: Date, 
        default: Date.now 
    }
}, {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
    versionKey: false
});

// Middleware to update updatedAt before saving
activeProjectSchema.pre('save', function(next) {
    this.updatedAt = Date.now();
    next();
});

const ActiveProject = mongoose.model('pt_active_projects', activeProjectSchema);

// GET all active projects
router.get('/active-projects', verifyToken, async (req, res) => {
    try {
        const projects = await ActiveProject.find().sort({ createdAt: -1 });
        res.json(projects);
    } catch (error) {
        console.error('Error fetching active projects:', error);
        res.status(500).json({ error: 'Failed to fetch active projects' });
    }
});

// POST create new active project
router.post('/active-projects', verifyToken, async (req, res) => {
    try {
        const { projectName } = req.body;
        
        if (!projectName || projectName.trim() === '') {
            return res.status(400).json({ error: 'Project name is required' });
        }

        // Check if project already exists
        const existingProject = await ActiveProject.findOne({ 
            projectName: projectName.trim() 
        });
        
        if (existingProject) {
            return res.status(400).json({ error: 'Project with this name already exists' });
        }

        const newProject = new ActiveProject({
            projectName: projectName.trim(),
            isActive: 1
        });

        await newProject.save();
        res.status(201).json(newProject);
    } catch (error) {
        console.error('Error creating active project:', error);
        res.status(500).json({ error: 'Failed to create active project' });
    }
});

// PUT update project status (toggle active/inactive)
router.put('/active-projects/:id', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { isActive } = req.body;

        if (isActive !== 0 && isActive !== 1) {
            return res.status(400).json({ error: 'isActive must be 0 or 1' });
        }

        const project = await ActiveProject.findByIdAndUpdate(
            id,
            { isActive, updatedAt: Date.now() },
            { new: true }
        );

        if (!project) {
            return res.status(404).json({ error: 'Project not found' });
        }

        res.json(project);
    } catch (error) {
        console.error('Error updating project status:', error);
        res.status(500).json({ error: 'Failed to update project status' });
    }
});

// DELETE project
router.delete('/active-projects/:id', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;
        
        const project = await ActiveProject.findByIdAndDelete(id);
        
        if (!project) {
            return res.status(404).json({ error: 'Project not found' });
        }

        res.json({ message: 'Project deleted successfully' });
    } catch (error) {
        console.error('Error deleting project:', error);
        res.status(500).json({ error: 'Failed to delete project' });
    }
});

module.exports = router;
