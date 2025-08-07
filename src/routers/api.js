const express = require('express');
const { TechNode } = require('../db');

const router = express.Router();

router.get("/technodes", async (req, res) => {
    try {
        const techNodes = await TechNode.find().sort({ name: 1 });
        res.json(techNodes);
    } catch (error) {
        console.error("Error fetching tech nodes:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

router.post("/technodes", async (req, res) => {
    if (!req.isAuthenticated()) {
        return res.status(401).json({ error: "Unauthorized" });
    }

    // Only allow authenticated users to create tech nodes
    if (!req.user || !req.user._id) {
        return res.status(403).json({ error: "Forbidden" });
    }

    try {
        const { name } = req.body;
        if (!name) {
            return res.status(400).json({ error: "Name is required" });
        }

        // Check if the tech node already exists
        const existingNode = await TechNode.findOne({ name });
        if (existingNode) {
            return res.status(400).json({ error: "Tech node already exists" });
        }

        const newTechNode = new TechNode({
            name,
            addedBy: req.user._id
        });

        await newTechNode.save();
        res.status(201).json(newTechNode);
    } catch (error) {
        console.error("Error creating tech node:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

module.exports = router;